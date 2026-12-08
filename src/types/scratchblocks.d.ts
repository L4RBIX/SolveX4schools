declare module "scratchblocks/build/scratchblocks.min.es.js" {
  const scratchblocks: {
    loadLanguages(langs: Record<string, unknown>): void;
    parse(code: string, opts: { languages: string[] }): { translate(lang: unknown): void };
    render(doc: unknown, opts: { style: string; scale: number }): SVGElement;
    allLanguages: Record<string, unknown>;
  };
  export default scratchblocks;
}

/** The parser alone, without the renderer's DOM: lets tests check block names in Node. */
declare module "scratchblocks/syntax/index.js" {
  export function loadLanguages(langs: Record<string, unknown>): void;
  export function parse(code: string, opts: { languages: string[] }): { scripts: unknown[] };
}
