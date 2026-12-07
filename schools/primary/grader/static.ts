/**
 * Reading a learner's scripts as structure.
 *
 * Behaviour alone cannot answer what a primary ICT objective asks. "Build an
 * algorithm WITH A LOOP" (4.4.2.2) is not met by sixteen copied `move` blocks
 * that put the cat in the same place, and "control the sprite FROM THE
 * KEYBOARD" (3.4.3.2) is about which blocks are used, not where the cat ends
 * up. So the grader also reads the program.
 *
 * Only scripts that can run are counted: a stack under a hat block. A loose
 * `repeat` lying in the corner of the workspace does nothing, and counting it
 * would credit a child for a block they dragged out and abandoned.
 */

export interface BlockJson {
  opcode: string;
  next: string | null;
  parent: string | null;
  inputs: Record<string, unknown[]>;
  fields: Record<string, unknown[]>;
  shadow: boolean;
  topLevel: boolean;
}

export interface TargetJson {
  isStage: boolean;
  name: string;
  /** Compressed primitives (arrays) appear here too; they are not blocks. */
  blocks: Record<string, BlockJson | unknown[]>;
}

export interface ProjectJson {
  targets: TargetJson[];
}

/** Hats that start a script when something happens. */
const HAT_PREFIXES = ["event_when", "control_start_as_clone", "procedures_definition"];

function isHat(opcode: string): boolean {
  return HAT_PREFIXES.some((p) => opcode.startsWith(p));
}

export interface ScriptBlock {
  id: string;
  opcode: string;
  /** Opcodes of the C-blocks this one sits inside, outermost first. */
  enclosedBy: string[];
  /** Opcode of the hat at the top of the script. */
  hat: string;
}

export interface SpriteStructure {
  name: string;
  isStage: boolean;
  /** Every non-shadow block in a script under a hat. */
  blocks: ScriptBlock[];
  /** Non-shadow blocks that are not under any hat. */
  looseBlocks: number;
  hats: string[];
}

function blockMap(target: TargetJson): Map<string, BlockJson> {
  const map = new Map<string, BlockJson>();
  for (const [id, b] of Object.entries(target.blocks)) {
    if (!Array.isArray(b)) map.set(id, b);
  }
  return map;
}

/** Ids of blocks referenced as reporters or stacks from an input. */
function inputChildren(block: BlockJson): { id: string; isStack: boolean }[] {
  const out: { id: string; isStack: boolean }[] = [];
  for (const [name, input] of Object.entries(block.inputs)) {
    const ref = input[1];
    if (typeof ref === "string") out.push({ id: ref, isStack: name.startsWith("SUBSTACK") });
  }
  return out;
}

export function analyse(project: ProjectJson): SpriteStructure[] {
  return project.targets.map((target) => {
    const blocks = blockMap(target);
    const reached = new Set<string>();
    const found: ScriptBlock[] = [];
    const hats: string[] = [];

    const walk = (id: string | null, enclosedBy: string[], hat: string) => {
      while (id) {
        const block = blocks.get(id);
        if (!block || reached.has(id)) return;
        reached.add(id);
        if (!block.shadow) found.push({ id, opcode: block.opcode, enclosedBy, hat });
        for (const child of inputChildren(block)) {
          walk(child.id, child.isStack ? [...enclosedBy, block.opcode] : enclosedBy, hat);
        }
        id = block.next;
      }
    };

    for (const [id, block] of blocks) {
      if (block.topLevel && isHat(block.opcode)) {
        hats.push(block.opcode);
        walk(id, [], block.opcode);
      }
    }

    let looseBlocks = 0;
    for (const [id, block] of blocks) {
      if (!block.shadow && !reached.has(id)) looseBlocks++;
    }

    return { name: target.name, isStage: target.isStage, blocks: found, looseBlocks, hats };
  });
}
