declare module "scratchblocks/build/scratchblocks.min.es.js" {
  const scratchblocks: {
    loadLanguages(langs: Record<string, unknown>): void;
    parse(code: string, opts: { languages: string[] }): { translate(lang: unknown): void };
    render(doc: unknown, opts: { style: string; scale: number }): SVGElement;
    allLanguages: Record<string, unknown>;
  };
  export default scratchblocks;
}
