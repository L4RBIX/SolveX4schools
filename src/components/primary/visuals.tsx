"use client";

import { useEffect, useState } from "react";
import { OWN_ART } from "@schools/primary/grader/own-art";
import type { Localized, Picture } from "@schools/primary/content/types";
import { scratchUrl } from "./scratch-origin";

/**
 * What a child who does not read yet needs: pictures, and a voice.
 *
 * Pictures are SolveX's own art or Scratch library assets, all served from
 * the library beside the editor (`scratchUrl`) — no third-party host. The
 * voice is the browser's own speech synthesis: no recording to produce, no
 * service to call. A browser with no voice for the language shows no button
 * rather than reading Kazakh with a Russian voice.
 */

export type Locale = "ru" | "kk";
export const L = (text: Localized, locale: Locale) => (locale === "kk" && text.kk ? text.kk : text.ru);

function src(picture: Picture): string | null {
  if ("art" in picture) return scratchUrl(`library/${OWN_ART[picture.art].md5}.svg`);
  if ("asset" in picture) return scratchUrl(`library/${picture.asset}`);
  return null;
}

export function PictureView({ picture, size = 72, className }: { picture: Picture; size?: number; className?: string }) {
  const url = src(picture);
  if (!url && "emoji" in picture) {
    return (
      <span aria-hidden className={`inline-flex items-center justify-center leading-none ${className ?? ""}`} style={{ fontSize: size * 0.8, width: size, height: size }}>
        {picture.emoji}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static SVGs beside the editor; nothing for next/image to optimise
    <img src={url ?? ""} alt="" aria-hidden width={size} height={size} className={`object-contain ${className ?? ""}`} style={{ width: size, height: size }} />
  );
}

const VOICE_LANG: Record<Locale, string> = { ru: "ru", kk: "kk" };

function voiceFor(locale: Locale): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  return window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(VOICE_LANG[locale])) ?? null;
}

/** A speaker button that reads `text` aloud; renders nothing without a matching voice. */
export function ReadAloud({ text, locale, label }: { text: string; locale: Locale; label: Localized }) {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const pick = () => setVoice(voiceFor(locale));
    pick();
    window.speechSynthesis.addEventListener("voiceschanged", pick);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", pick);
      window.speechSynthesis.cancel();
    };
  }, [locale]);

  if (!voice) return null;
  const speak = () => {
    const synth = window.speechSynthesis;
    synth.cancel();
    if (speaking) {
      setSpeaking(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = 0.9;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    synth.speak(u);
  };
  return (
    <button
      type="button"
      onClick={speak}
      aria-pressed={speaking}
      aria-label={L(label, locale)}
      title={L(label, locale)}
      className={[
        "inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors",
        speaking ? "bg-b-blue text-b-on-fill" : "bg-b-fg/8 text-b-fg hover:bg-b-fg/15",
      ].join(" ")}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M11 5 6 9H3v6h3l5 4V5Z" fill="currentColor" />
        <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
      </svg>
    </button>
  );
}

/** Picture steps above a task: "press this, pick that, press Check". */
export function ShowMe({ steps, locale }: { steps: { picture: Picture; text: Localized }[]; locale: Locale }) {
  return (
    <ol className="flex flex-wrap items-stretch gap-2" aria-label={locale === "kk" ? "Қалай істеу керек" : "Как сделать"}>
      {steps.map((s, i) => (
        <li key={i} className="flex min-w-[92px] flex-1 flex-col items-center gap-2 rounded-2xl bg-b-fg/5 px-2 py-3 text-center">
          <span className="flex size-6 items-center justify-center rounded-full bg-b-blue text-[13px] font-semibold text-b-on-fill tabular-nums">
            {i + 1}
          </span>
          <PictureView picture={s.picture} size={48} />
          <span className="text-[14px] leading-[18px] font-medium">{L(s.text, locale)}</span>
        </li>
      ))}
    </ol>
  );
}
