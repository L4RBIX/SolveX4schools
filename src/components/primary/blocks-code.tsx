"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Scratch code shown as real Scratch blocks (scratchblocks, MIT).
 *
 * The source is scratchblocks syntax with Russian block names. For the Kazakh
 * screen the parsed blocks are translated with scratchblocks' own Kazakh
 * locale — the names the Kazakh editor shows — so a lesson writes its code
 * once; only text inside the blocks ([Сәлем!]) differs per language. A block the parser does
 * not recognise renders red ("obsolete"); `data-unknown` marks that, so a typo
 * in a lesson is visible in review instead of teaching a block that does not
 * exist.
 */

type ScratchblocksModule = {
  loadLanguages(langs: Record<string, unknown>): void;
  parse(code: string, opts: { languages: string[] }): { translate(lang: unknown): void };
  render(doc: unknown, opts: { style: string; scale: number }): SVGElement;
  allLanguages: Record<string, unknown>;
};

let loading: Promise<ScratchblocksModule> | null = null;

function loadScratchblocks(): Promise<ScratchblocksModule> {
  loading ??= Promise.all([
    import("scratchblocks/build/scratchblocks.min.es.js") as Promise<{ default: ScratchblocksModule }>,
    import("scratchblocks/locales/ru.json") as Promise<{ default: unknown }>,
    import("scratchblocks/locales/kk.json") as Promise<{ default: unknown }>,
  ]).then(([sb, ru, kk]) => {
    sb.default.loadLanguages({ ru: ru.default, kk: kk.default });
    return sb.default;
  });
  return loading;
}

export function BlocksCode({ code, locale = "ru", className }: { code: string; locale?: "ru" | "kk"; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [unknown, setUnknown] = useState(false);
  // What the blocks say on screen ("50 қадамға жылжу"), for a screen reader;
  // the source is Russian scratchblocks syntax whatever the language.
  const [spoken, setSpoken] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void loadScratchblocks().then((sb) => {
      if (cancelled || !host.current) return;
      const doc = sb.parse(code, { languages: ["ru", "en"] });
      if (locale === "kk") doc.translate(sb.allLanguages.kk);
      const svg = sb.render(doc, { style: "scratch3", scale: 0.9 });
      host.current.replaceChildren(svg);
      setUnknown(!!host.current.querySelector(".sb3-obsolete, .sb-obsolete"));
      setSpoken([...svg.querySelectorAll("text")].map((t) => t.textContent?.trim()).filter(Boolean).join(" ") || null);
    });
    return () => {
      cancelled = true;
    };
  }, [code, locale]);

  return (
    <div
      ref={host}
      data-unknown={unknown || undefined}
      aria-label={spoken ?? code}
      role="img"
      className={`overflow-x-auto ${className ?? ""}`}
    />
  );
}
