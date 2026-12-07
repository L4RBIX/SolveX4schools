"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Scratch code shown as real Scratch blocks (scratchblocks, MIT).
 *
 * The source is scratchblocks syntax with Russian block names — the names on
 * the blocks the child drags in the editor next door. A block the parser does
 * not recognise renders red ("obsolete"); `data-unknown` marks that, so a typo
 * in a lesson is visible in review instead of teaching a block that does not
 * exist.
 */

type ScratchblocksModule = {
  loadLanguages(langs: Record<string, unknown>): void;
  parse(code: string, opts: { languages: string[] }): unknown;
  render(doc: unknown, opts: { style: string; scale: number }): SVGElement;
};

let loading: Promise<ScratchblocksModule> | null = null;

function loadScratchblocks(): Promise<ScratchblocksModule> {
  loading ??= Promise.all([
    import("scratchblocks/build/scratchblocks.min.es.js") as Promise<{ default: ScratchblocksModule }>,
    import("scratchblocks/locales/ru.json") as Promise<{ default: unknown }>,
  ]).then(([sb, ru]) => {
    sb.default.loadLanguages({ ru: ru.default });
    return sb.default;
  });
  return loading;
}

export function BlocksCode({ code, className }: { code: string; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [unknown, setUnknown] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void loadScratchblocks().then((sb) => {
      if (cancelled || !host.current) return;
      const doc = sb.parse(code, { languages: ["ru", "en"] });
      const svg = sb.render(doc, { style: "scratch3", scale: 0.9 });
      host.current.replaceChildren(svg);
      setUnknown(!!host.current.querySelector(".sb3-obsolete, .sb-obsolete"));
    });
    return () => {
      cancelled = true;
    };
  }, [code]);

  return (
    <div
      ref={host}
      data-unknown={unknown || undefined}
      aria-label={code}
      role="img"
      className={`overflow-x-auto ${className ?? ""}`}
    />
  );
}
