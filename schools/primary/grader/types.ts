/**
 * Shared types for the Scratch grader.
 *
 * Type-only, so a task file or a client component can describe scenarios and
 * checks without pulling the VM, the worker or the clock into its bundle.
 */

/** Key names as Scratch's own "when key pressed" menu spells them. */
export type ScratchKey =
  | "space"
  | "left arrow"
  | "right arrow"
  | "up arrow"
  | "down arrow"
  | "enter"
  | string;

export type ScenarioStep =
  | { op: "flag" }
  | { op: "keyDown"; key: ScratchKey }
  | { op: "keyUp"; key: ScratchKey }
  /** Mouse down on the sprite's position, one frame, mouse up. */
  | { op: "click"; sprite: string }
  | { op: "frames"; count: number }
  /** Record a snapshot here under this label. */
  | { op: "mark"; label: string };

export interface Scenario {
  id: string;
  steps: ScenarioStep[];
  /** Typed into `ask … and wait`, in order. Unanswered questions get "". */
  answers?: (string | number)[];
  /** Default and hard ceiling: `MAX_FRAMES` in run.ts (60 s of stage time). */
  maxFrames?: number;
}

export interface SpriteSnapshot {
  name: string;
  x: number;
  y: number;
  direction: number;
  size: number;
  visible: boolean;
  costume: string;
  costumeIndex: number;
  /** What the speech bubble shows right now, if anything. */
  bubble: { type: "say" | "think"; text: string } | null;
  /** "For this sprite only" variables. */
  variables: Record<string, unknown>;
  lists: Record<string, unknown[]>;
}

export interface StageSnapshot {
  backdrop: string;
  /** "For all sprites" variables. */
  variables: Record<string, unknown>;
  lists: Record<string, unknown[]>;
  /** Live clones per sprite name. */
  clones: Record<string, number>;
}

export interface Snapshot {
  frame: number;
  stage: StageSnapshot;
  sprites: SpriteSnapshot[];
}

export interface Observation {
  scenarioId: string;
  frames: number;
  /** The scenario asked for more frames than the ceiling allows. */
  truncated: boolean;
  final: Snapshot;
  snapshots: (Snapshot & { label: string })[];
  /** Every non-empty say/think, in order, with the frame it started on. */
  says: { frame: number; sprite: string; type: "say" | "think"; text: string }[];
  questions: { frame: number; text: string }[];
  /** Every sound started, with the sprite's pitch and pan effects at that moment. */
  sounds: { frame: number; sprite: string; sound: string; pitch: number; pan: number }[];
  pen: { x0: number; y0: number; x1: number; y1: number; color: [number, number, number, number]; diameter: number }[];
  penClears: number;
  /** Per original sprite, its position after every frame. */
  trace: Record<string, [number, number][]>;
  /** Scripts were still running when the scenario ended. Normal for `forever`. */
  stillRunning: boolean;
}
