import { costumeSize, LIBRARY_SIZES, type Size } from "./costume-size";
import { OWN_ART } from "./own-art";

/** md5 → flat colour, for the SolveX costumes a colour sensor may see. */
const SOLID = new Map<string, [number, number, number]>(
  Object.values(OWN_ART).flatMap((a) => ("solid" in a && a.solid ? [[a.md5, a.solid as [number, number, number]]] : [])),
);

/** scratch-render's own tolerance: 5 bits of red and green, 4 of blue. */
const sameColour = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  (a[0] & 0xf8) === (b[0] & 0xf8) && (a[1] & 0xf8) === (b[1] & 0xf8) && (a[2] & 0xf0) === (b[2] & 0xf0);

/**
 * A renderer that draws nothing and answers geometry questions.
 *
 * The Scratch VM delegates three things a grader cares about to its renderer:
 *
 * 1. **Frame pacing.** Motion calls `requestRedraw()` only when a renderer is
 *    attached, and a non-turbo loop yields once per redraw. Without one, a
 *    `repeat 10 · move 10` runs in a single frame and a held arrow key moves a
 *    sprite thousands of steps — so this exists even where nothing is touched.
 * 2. **Fencing.** The real renderer keeps a sprite at least partly on stage.
 *    `getFencedPositionOfDrawable` below is a transcription of scratch-render's.
 * 3. **Collision.** `touching sprite?`, `touching edge?`, `bounce on edge` and
 *    mouse picking.
 *
 * ## What is approximated, and how it can mislead
 *
 * Collision is the rotated bounding box of the current costume, not its
 * pixels. Two sprites whose boxes overlap but whose drawn shapes do not are
 * reported as touching. Tasks must therefore be designed with clear margins,
 * and every task's reference solution is graded by this renderer in CI, which
 * is what keeps a task from depending on pixel-exact contact.
 *
 * `touching color?` is answered only for SolveX's flat colour patches
 * (`art/line-*.svg`, `art/pad-*.svg`, registered with `data-solid`): a sprite
 * touches the colour when its box overlaps a visible patch of that colour.
 * Every other costume has no known colour and is never "touched". The robot
 * lessons are built on those patches, and their references run here in CI.
 */

/** The subset of a VM target this renderer reads. */
interface TargetLike {
  drawableID?: number;
  x: number;
  y: number;
  direction: number;
  size: number;
  rotationStyle: string;
  visible: boolean;
  isStage: boolean;
  currentCostume: number;
  getCostumes(): CostumeLike[];
}

interface CostumeLike {
  assetId?: string;
  /** [width, height] in stage pixels, set by the VM from `getSkinSize`. */
  size?: [number, number];
  dataFormat: string;
  bitmapResolution?: number;
  rotationCenterX: number;
  rotationCenterY: number;
  asset?: { data: Uint8Array };
  /**
   * Set by the VM when the costume's asset could not be loaded: it then wears
   * the grey "?" default, and the original's id and centre are kept here.
   */
  broken?: Omit<CostumeLike, "broken" | "size">;
}

/**
 * The costume the project actually asked for. A project.json graded without
 * its asset files (every content test, and any project whose asset is
 * missing) loads with the VM's "?" placeholder; its box would then be the
 * placeholder's, the same for every sprite. When we know the original's size
 * — a library or SolveX costume — the original is what we measure.
 */
function real(costume: CostumeLike | undefined): CostumeLike | undefined {
  const b = costume?.broken;
  if (!costume || !b?.assetId || !LIBRARY_SIZES[b.assetId]) return costume;
  return { ...b, size: undefined };
}

interface RuntimeLike {
  targets: TargetLike[];
}

export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

export interface PenSegment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** RGBA, 0–1, as the pen extension holds it. */
  color: [number, number, number, number];
  diameter: number;
}

const STAGE_RIGHT = 240;
const STAGE_TOP = 180;
const FENCE_WIDTH = 15;
/** Used when a costume's size cannot be read. Roughly the default cat. */
const FALLBACK_SIZE: Size = { width: 96, height: 100 };

/** Most pen strokes one run keeps (see `penLine`). */
export const MAX_PEN_SEGMENTS = 50_000;

export class HeadlessRenderer {
  /** Read by the SolveX fork's costume loader: skip canvas decoding. */
  readonly headless = true;
  private nextDrawable = 1;
  /** Skin id → size in stage pixels, and rotation centre in costume units. */
  private skins = new Map<number, { size: Size; center: [number, number] }>();
  private nextSkin = 1;
  /** Position as the VM last set it — the base the fence is measured from. */
  private positions = new Map<number, [number, number]>();
  private layers = new Map<string, number[]>();
  private groupOf = new Map<number, string>();
  private groupOrder: string[] = [];
  private sizeCache = new WeakMap<object, Size>();
  readonly pen: PenSegment[] = [];
  penClears = 0;

  constructor(private readonly runtime: RuntimeLike) {}

  /* ---------------------------------------------------------------- lookup */

  private targetFor(drawableID: number): TargetLike | undefined {
    return this.runtime.targets.find((t) => t.drawableID === drawableID);
  }

  private sizeOf(costume: CostumeLike): Size {
    const cached = this.sizeCache.get(costume);
    if (cached) return cached;
    if (costume.size && costume.size[0] > 0 && costume.size[1] > 0) {
      const known = { width: costume.size[0], height: costume.size[1] };
      this.sizeCache.set(costume, known);
      return known;
    }
    const bytes = costume.asset?.data;
    const size =
      (bytes && costumeSize(costume.dataFormat, bytes, costume.bitmapResolution ?? 1)) ||
      (costume.assetId ? LIBRARY_SIZES[costume.assetId] : undefined) ||
      FALLBACK_SIZE;
    this.sizeCache.set(costume, size);
    return size;
  }

  /** Axis-aligned bounds of a target's current costume, in stage coordinates. */
  boundsOf(target: TargetLike, at?: [number, number]): Box {
    const costume = real(target.getCostumes()[target.currentCostume]);
    const { width, height } = costume ? this.sizeOf(costume) : FALLBACK_SIZE;
    const resolution = costume && costume.dataFormat !== "svg" ? costume.bitmapResolution ?? 1 : 1;
    const cx = (costume?.rotationCenterX ?? width / 2) / resolution;
    const cy = (costume?.rotationCenterY ?? height / 2) / resolution;
    const scale = target.size / 100;

    // Costume-local corners, y pointing up, origin at the rotation centre.
    let corners: [number, number][] = [
      [-cx, cy],
      [width - cx, cy],
      [width - cx, cy - height],
      [-cx, cy - height],
    ].map(([x, y]) => [x * scale, y * scale]);

    if (!target.isStage) {
      if (target.rotationStyle === "all around") {
        const radians = ((90 - target.direction) * Math.PI) / 180;
        const cos = Math.cos(radians);
        const sin = Math.sin(radians);
        corners = corners.map(([x, y]) => [x * cos - y * sin, x * sin + y * cos]);
      } else if (target.rotationStyle === "left-right" && target.direction < 0) {
        corners = corners.map(([x, y]) => [-x, y]);
      }
    }

    const [px, py] = at ?? [target.x, target.y];
    const xs = corners.map(([x]) => x + px);
    const ys = corners.map(([, y]) => y + py);
    const left = Math.min(...xs);
    const right = Math.max(...xs);
    const bottom = Math.min(...ys);
    const top = Math.max(...ys);
    return { left, right, top, bottom, width: right - left, height: top - bottom };
  }

  private boxesOverlap(a: Box, b: Box): boolean {
    return a.left < b.right && b.left < a.right && a.bottom < b.top && b.bottom < a.top;
  }

  /* -------------------------------------------------------------- drawables */

  createDrawable(group: string): number {
    const id = this.nextDrawable++;
    this.groupOf.set(id, group);
    const list = this.layers.get(group) ?? [];
    list.push(id);
    this.layers.set(group, list);
    return id;
  }

  destroyDrawable(id: number, group: string): void {
    this.positions.delete(id);
    this.groupOf.delete(id);
    const list = this.layers.get(group);
    if (list) this.layers.set(group, list.filter((d) => d !== id));
  }

  setLayerGroupOrdering(groups: string[]): void {
    this.groupOrder = [...groups];
  }

  getDrawableOrder(id: number): number {
    const group = this.groupOf.get(id);
    if (!group) return -1;
    return (this.layers.get(group) ?? []).indexOf(id);
  }

  setDrawableOrder(id: number, order: number, group: string, isRelative?: boolean, min?: number): number {
    const list = (this.layers.get(group) ?? []).filter((d) => d !== id);
    const current = this.getDrawableOrder(id);
    let index = isRelative ? current + order : order;
    if (index === Infinity || index > list.length) index = list.length;
    if (index < (min ?? 0)) index = min ?? 0;
    list.splice(index, 0, id);
    this.layers.set(group, list);
    return index;
  }

  updateDrawablePosition(id: number, position: [number, number]): void {
    this.positions.set(id, [position[0], position[1]]);
  }

  getFencedPositionOfDrawable(id: number, position: [number, number]): [number, number] {
    let [x, y] = position;
    const target = this.targetFor(id);
    const base = this.positions.get(id);
    if (!target || !base) return [x, y];

    const aabb = this.boundsOf(target, base);
    const dx = x - base[0];
    const dy = y - base[1];
    const inset = Math.floor(Math.min(aabb.width, aabb.height) / 2);

    const sx = STAGE_RIGHT - Math.min(FENCE_WIDTH, inset);
    if (aabb.right + dx < -sx) {
      x = Math.ceil(base[0] - (sx + aabb.right));
    } else if (aabb.left + dx > sx) {
      x = Math.floor(base[0] + (sx - aabb.left));
    }
    const sy = STAGE_TOP - Math.min(FENCE_WIDTH, inset);
    if (aabb.top + dy < -sy) {
      y = Math.ceil(base[1] - (sy + aabb.top));
    } else if (aabb.bottom + dy > sy) {
      y = Math.floor(base[1] + (sy - aabb.bottom));
    }
    return [x, y];
  }

  getBounds(id: number): Box | null {
    const target = this.targetFor(id);
    return target ? this.boundsOf(target) : null;
  }

  getBoundsForBubble(id: number): Box | null {
    return this.getBounds(id);
  }

  getCurrentSkinSize(id: number): [number, number] {
    const target = this.targetFor(id);
    if (!target) return [0, 0];
    const costume = real(target.getCostumes()[target.currentCostume]);
    const size = costume ? this.sizeOf(costume) : FALLBACK_SIZE;
    return [size.width, size.height];
  }

  isTouchingDrawables(id: number, candidates?: number[]): boolean {
    const target = this.targetFor(id);
    if (!target || !target.visible) return false;
    const mine = this.boundsOf(target);
    for (const other of candidates ?? []) {
      const t = this.targetFor(other);
      if (t && t.visible && this.boxesOverlap(mine, this.boundsOf(t))) return true;
    }
    return false;
  }

  /**
   * Answered from the flat colour patches only. See the class comment.
   * With `mask` ("colour … touching colour …"), only a sprite whose own
   * costume is a patch of the mask colour can sense anything.
   */
  isTouchingColor(id: number, color: ArrayLike<number>, mask?: ArrayLike<number>): boolean {
    const target = this.targetFor(id);
    if (!target || !target.visible) return false;
    if (mask) {
      const own = real(target.getCostumes()[target.currentCostume])?.assetId;
      const ownColour = own ? SOLID.get(own) : undefined;
      if (!ownColour || !sameColour(ownColour, mask)) return false;
    }
    const mine = this.boundsOf(target);
    for (const other of this.runtime.targets) {
      if (other === target || other.isStage || !other.visible) continue;
      const assetId = real(other.getCostumes()[other.currentCostume])?.assetId;
      const colour = assetId ? SOLID.get(assetId) : undefined;
      if (colour && sameColour(colour, color) && this.boxesOverlap(mine, this.boundsOf(other))) return true;
    }
    return false;
  }

  drawableTouching(id: number, x: number, y: number): boolean {
    return this.drawableTouchingScratchPoint(id, x, y);
  }

  drawableTouchingScratchPoint(id: number, x: number, y: number): boolean {
    const target = this.targetFor(id);
    if (!target) return false;
    const b = this.boundsOf(target);
    return x >= b.left && x <= b.right && y >= b.bottom && y <= b.top;
  }

  drawableTouchingScratchRect(id: number, rect: Box): boolean {
    const target = this.targetFor(id);
    return target ? this.boxesOverlap(this.boundsOf(target), rect) : false;
  }

  /**
   * Topmost visible sprite under a stage point, as the mouse sees it.
   * Takes stage coordinates: the grader posts mouse events with a canvas the
   * size of the stage, so client and stage pixels coincide.
   */
  pick(centerX: number, centerY: number): number | false {
    const x = centerX - STAGE_RIGHT;
    const y = STAGE_TOP - centerY;
    const groups = this.groupOrder.length > 0 ? this.groupOrder : [...this.layers.keys()];
    for (let g = groups.length - 1; g >= 0; g--) {
      const list = this.layers.get(groups[g]) ?? [];
      for (let i = list.length - 1; i >= 0; i--) {
        const target = this.targetFor(list[i]);
        if (!target || target.isStage || !target.visible) continue;
        if (this.drawableTouchingScratchPoint(list[i], x, y)) return list[i];
      }
    }
    return false;
  }

  getNativeSize(): [number, number] {
    return [STAGE_RIGHT * 2, STAGE_TOP * 2];
  }

  /* ------------------------------------------------------------------- pen */

  createPenSkin(): number {
    return this.nextSkin++;
  }

  penLine(
    _skin: number,
    attrs: { color4f: [number, number, number, number]; diameter: number },
    x0: number,
    y0: number,
    x1: number,
    y1: number,
  ): void {
    // A drawing task is hundreds of strokes; a pen in a no-refresh loop is millions. Keep the first ones.
    if (this.pen.length >= MAX_PEN_SEGMENTS) return;
    this.pen.push({ x0, y0, x1, y1, color: [...attrs.color4f], diameter: attrs.diameter });
  }

  penPoint(
    skin: number,
    attrs: { color4f: [number, number, number, number]; diameter: number },
    x: number,
    y: number,
  ): void {
    this.penLine(skin, attrs, x, y, x, y);
  }

  penClear(): void {
    this.pen.length = 0;
    this.penClears++;
  }

  /* ----------------------------------------------------------------- skins */

  private addSkin(size: Size | null, center: [number, number] | null | undefined, resolution = 1): number {
    const id = this.nextSkin++;
    const known = size ?? FALLBACK_SIZE;
    this.skins.set(id, {
      size: known,
      center: center ?? [(known.width * resolution) / 2, (known.height * resolution) / 2],
    });
    return id;
  }

  createSVGSkin(svg: string, center?: [number, number]): number {
    return this.addSkin(costumeSize("svg", new TextEncoder().encode(svg)), center);
  }

  /** Called with encoded bytes by the fork's headless branch, not a canvas. */
  createBitmapSkin(bytes: unknown, resolution = 1, center?: [number, number], dataFormat = "png"): number {
    const size = bytes instanceof Uint8Array ? costumeSize(dataFormat, bytes, resolution) : null;
    return this.addSkin(size, center, resolution);
  }

  createTextSkin(): number {
    return this.nextSkin++;
  }

  getSkinSize(id: number): [number, number] {
    const skin = this.skins.get(id);
    return skin ? [skin.size.width, skin.size.height] : [0, 0];
  }

  getSkinRotationCenter(id: number): [number, number] {
    return this.skins.get(id)?.center ?? [0, 0];
  }

  /* ------------------------------------------------- everything else: no-op */

  updateSVGSkin(): void {}
  updateBitmapSkin(): void {}
  updateTextSkin(): void {}
  destroySkin(): void {}
  updateDrawableSkinId(): void {}
  updateDrawableDirectionScale(): void {}
  updateDrawableVisible(): void {}
  updateDrawableEffect(): void {}
  penStamp(): void {}
  draw(): void {}
}
