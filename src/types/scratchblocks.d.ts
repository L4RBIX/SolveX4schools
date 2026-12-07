declare module "scratchblocks/build/scratchblocks.min.es.js" {
  const scratchblocks: {
    loadLanguages(langs: Record<string, unknown>): void;
    parse(code: string, opts: { languages: string[] }): unknown;
    render(doc: unknown, opts: { style: string; scale: number }): SVGElement;
  };
  export default scratchblocks;
}
