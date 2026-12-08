"use client";

import qrcode from "qrcode-generator";
import { useEffect, useMemo } from "react";
import { PICTURES } from "@schools/primary/pictures";

/**
 * Printable cards and the class-door poster. Rendered as a full-screen sheet
 * over the teacher's room; the print stylesheet hides everything else, so
 * "Печать" gives A4 pages of cards and nothing of the app around them.
 *
 * The QR is drawn from the code's modules as SVG rects — no innerHTML, no
 * image service: the token never leaves the browser except to the printer.
 */

export function Qr({ text, size }: { text: string; size: number }) {
  const { n, path } = useMemo(() => {
    const qr = qrcode(0, "M");
    qr.addData(text);
    qr.make();
    const count = qr.getModuleCount();
    let d = "";
    for (let r = 0; r < count; r++) for (let c = 0; c < count; c++) if (qr.isDark(r, c)) d += `M${c + 4} ${r + 4}h1v1h-1z`;
    return { n: count + 8, path: d };
  }, [text]);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${n} ${n}`} shapeRendering="crispEdges" role="img" aria-label="QR">
      <rect width={n} height={n} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}

const PRINT_CSS = `
@page { size: A4; margin: 10mm; }
@media print {
  body * { visibility: hidden !important; }
  .s4s-print, .s4s-print * { visibility: visible !important; }
  .s4s-print { position: absolute !important; inset: 0 !important; overflow: visible !important; background: #fff !important; }
  .s4s-noprint { display: none !important; }
  .s4s-sheet { padding: 0 !important; }
}
`;

export interface PrintedCard {
  userId: string;
  displayName: string;
  token: string;
  pictures: number[];
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="s4s-print fixed inset-0 z-50 overflow-auto bg-white text-black" role="dialog" aria-modal aria-label={title}>
      <style>{PRINT_CSS}</style>
      <div className="s4s-noprint sticky top-0 z-10 flex flex-wrap items-center gap-3 border-b border-black/10 bg-white/95 px-5 py-3">
        <p className="flex-1 text-[16px] font-semibold">{title}</p>
        <button type="button" onClick={() => window.print()} className="h-10 rounded-full bg-[#3446bd] px-5 text-[15px] font-semibold text-b-on-fill">
          🖨 Печать
        </button>
        <button type="button" onClick={onClose} className="h-10 rounded-full bg-black/8 px-5 text-[15px] font-semibold">
          Закрыть
        </button>
      </div>
      <div className="s4s-sheet p-5">{children}</div>
    </div>
  );
}

export function PrintCards({ cards, className, origin, onClose }: { cards: PrintedCard[]; className: string; origin: string; onClose: () => void }) {
  return (
    <Sheet title={`Карточки входа · ${className} · ${cards.length} шт.`} onClose={onClose}>
      <p className="s4s-noprint mb-4 max-w-3xl text-[14px] leading-[20px] text-black/70">
        Эти карточки показываются один раз: на сервере хранятся только хэши. Напечатайте сейчас. Если карточка потеряется —
        перевыпустите её в списке учеников, старая перестанет работать.
      </p>
      <div className="grid grid-cols-2 gap-[6mm] print:gap-[5mm]">
        {cards.map((c) => (
          <div
            key={c.userId}
            className="flex break-inside-avoid items-center gap-[4mm] rounded-[4mm] border-2 border-dashed border-black/40 p-[4mm]"
            style={{ height: "62mm" }}
          >
            <Qr text={`${origin}/card#${c.token}`} size={170} />
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-medium text-black/60">{className} · SolveX Scratch</p>
              <p className="mt-1 text-[20px] leading-[24px] font-bold break-words">{c.displayName}</p>
              <p className="mt-3 text-[11px] font-medium text-black/60">Мои картинки · Менің суреттерім</p>
              <p className="mt-1 flex gap-2 text-[34px] leading-none">
                {c.pictures.map((n, i) => (
                  <span key={i} className="flex size-[13mm] items-center justify-center rounded-[3mm] border border-black/30">
                    {PICTURES[n]}
                  </span>
                ))}
              </p>
            </div>
          </div>
        ))}
      </div>
    </Sheet>
  );
}

export function PrintPoster({ door, className, origin, onClose }: { door: string; className: string; origin: string; onClose: () => void }) {
  const url = `${origin}/class/${door}`;
  return (
    <Sheet title={`Плакат входа · ${className}`} onClose={onClose}>
      <div className="mx-auto flex max-w-[180mm] flex-col items-center gap-6 py-6 text-center">
        <p className="text-[44px] leading-[52px] font-bold">{className} · Scratch</p>
        <p className="text-[24px] leading-[32px]">
          Наведи камеру или открой ссылку, найди своё имя и нажми свои три картинки.
          <br />
          <span className="text-black/70">Камераны бағытта немесе сілтемені аш, атыңды тап та, үш суретіңді бас.</span>
        </p>
        <Qr text={url} size={360} />
        <p className="font-mono text-[22px] break-all">{url}</p>
      </div>
    </Sheet>
  );
}
