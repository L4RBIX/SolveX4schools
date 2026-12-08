/**
 * What the grader worker takes away from itself before it loads a child's project.
 *
 * Scratch programs are blocks, not JavaScript, so a project cannot run code of
 * its own. But some built-in extensions reach the network when their blocks
 * run: «Перевести» posts text to translate-service.scratch.mit.edu, «Текст в
 * речь» to synthesis-service. On a school's server that would send what a
 * child typed to a third party. The grader needs no network at all, so the
 * worker has none: those blocks get an error the VM already handles (the
 * block reports an empty string) and the request never leaves.
 */

const BLOCKED = "the Scratch grader has no network";

export function sealNetwork(g: Record<string, unknown> = globalThis as unknown as Record<string, unknown>): void {
  const refuse = () => Promise.reject(new TypeError(BLOCKED));
  for (const name of ["fetch"]) {
    Object.defineProperty(g, name, { value: refuse, writable: false, configurable: false });
  }
  for (const name of ["XMLHttpRequest", "WebSocket", "EventSource"]) {
    Object.defineProperty(g, name, { value: undefined, writable: false, configurable: false });
  }
}
