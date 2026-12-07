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

/**
 * sb3 stores a variable or list reporter dropped into an input not as a block
 * but as a compressed primitive, `[12, name, id]` / `[13, name, id]`, and the
 * editor saves it that way. They are counted as the blocks they are on screen,
 * or "use the variable, not a number" could never pass.
 */
const PRIMITIVE_OPCODES: Record<number, string> = { 12: "data_variable", 13: "data_listcontents" };

type InputChild = { id: string; isStack: boolean } | { primitive: string; input: string };

/** Blocks referenced as reporters or stacks from an input. */
function inputChildren(block: BlockJson): InputChild[] {
  const out: InputChild[] = [];
  for (const [name, input] of Object.entries(block.inputs)) {
    const ref = input[1];
    if (typeof ref === "string") out.push({ id: ref, isStack: name.startsWith("SUBSTACK") });
    else if (Array.isArray(ref) && typeof ref[0] === "number" && PRIMITIVE_OPCODES[ref[0]]) {
      out.push({ primitive: PRIMITIVE_OPCODES[ref[0]], input: name });
    }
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
          if ("primitive" in child) found.push({ id: `${id}:${child.input}`, opcode: child.primitive, enclosedBy, hat });
          else walk(child.id, child.isStack ? [...enclosedBy, block.opcode] : enclosedBy, hat);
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
