"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PICTURES, PICTURE_CODE_LENGTH, PICTURE_NAMES } from "@schools/primary/pictures";
import { ReadAloud } from "./visuals";
import { forgetSynced } from "./project-backup";

/**
 * Sign-in for primary learners: by card (QR) and by the class door
 * (tap your name, then your three pictures). Built for a six-year-old on a
 * school monitor: big targets, a picture where a word would do, every
 * instruction can be read aloud, and nothing to type.
 */

type Locale = "ru" | "kk";
type Text = { ru: string; kk: string };
const L = (t: Text, l: Locale) => t[l];

const CODE_LENGTH = PICTURE_CODE_LENGTH;

const T = {
  listen: { ru: "Слушать", kk: "Тыңдау" },
  cardBusy: { ru: "Входим…", kk: "Кіріп жатырмыз…" },
  cardBad: { ru: "Эта карточка не работает. Покажи её учителю.", kk: "Бұл карточка жұмыс істемейді. Мұғалімге көрсет." },
  cardMissing: { ru: "Наведи камеру на свою карточку ещё раз.", kk: "Камераны карточкаңа қайта бағытта." },
  offline: { ru: "Нет связи. Попробуй ещё раз.", kk: "Байланыс жоқ. Тағы бір рет көр." },
  again: { ru: "Ещё раз", kk: "Тағы бір рет" },
  wait: { ru: "Подожди немного и попробуй снова.", kk: "Сәл күте тұрып, қайта көр." },
  findName: { ru: "Найди своё имя", kk: "Өз атыңды тап" },
  pickPictures: { ru: "Нажми свои три картинки", kk: "Өзіңнің үш суретіңді бас" },
  wrong: { ru: "Не те картинки. Посмотри на карточку и попробуй ещё.", kk: "Суреттер дұрыс емес. Карточкаңа қарап, тағы көр." },
  locked: { ru: "Много ошибок. Позови учителя или подожди", kk: "Қате көп. Мұғалімді шақыр немесе күте тұр" },
  minutes: { ru: "мин.", kk: "мин." },
  back: { ru: "Назад", kk: "Артқа" },
  erase: { ru: "Стереть", kk: "Өшіру" },
  nobody: { ru: "Учитель ещё не выдал карточки.", kk: "Мұғалім әлі карточка бермеді." },
  you: { ru: "Это ты?", kk: "Бұл сенсің бе?" },
} satisfies Record<string, Text>;

async function post(url: string, body: unknown): Promise<{ status: number; data: Record<string, unknown> }> {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    /* a proxy's HTML error page: the status decides */
  }
  return { status: res.status, data };
}

function Big({ emoji, tone }: { emoji: string; tone: "ok" | "bad" | "wait" }) {
  const bg = tone === "ok" ? "bg-b-green/15" : tone === "bad" ? "bg-b-warn-fill/25" : "bg-b-blue/12";
  return (
    <div aria-hidden className={`mx-auto flex size-28 items-center justify-center rounded-[32px] text-[64px] ${bg}`}>
      {emoji}
    </div>
  );
}

/* ------------------------------------------------------------------ card */

export function CardSignIn({ locale }: { locale: Locale }) {
  const [state, setState] = useState<"busy" | "bad" | "missing" | "offline" | "wait">("busy");
  const token = useRef<string | null>(null);

  const go = useCallback(async () => {
    if (!token.current) return setState("missing");
    setState("busy");
    try {
      const { status, data } = await post("/api/auth/card", { token: token.current });
      if (status === 200 && typeof data.redirectTo === "string") {
        window.location.replace(data.redirectTo);
        return;
      }
      setState(status === 429 ? "wait" : status >= 500 ? "offline" : "bad");
    } catch {
      setState("offline");
    }
  }, []);

  useEffect(() => {
    // The token travels in the #fragment: never sent to the server with the
    // page request, never in a log or a Referer. Wiped from the address bar
    // and the history at once, so the next child on this computer cannot
    // press Back into someone else's card.
    // A card scanned while /card is already open changes only the fragment:
    // no new page load, so the hashchange is what starts the sign-in.
    const read = () => {
      const raw = window.location.hash.replace(/^#/, "");
      token.current = /^[A-Za-z0-9_-]{43}$/.test(raw) ? raw : null;
      if (window.location.hash) window.history.replaceState(null, "", window.location.pathname);
      void go();
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [go]);

  const message =
    state === "busy" ? T.cardBusy : state === "bad" ? T.cardBad : state === "missing" ? T.cardMissing : state === "wait" ? T.wait : T.offline;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-5 text-center">
      <Big emoji={state === "busy" ? "🔑" : state === "offline" || state === "wait" ? "📶" : "🪪"} tone={state === "busy" ? "wait" : "bad"} />
      <p role="status" aria-live="polite" className="text-[26px] leading-[34px] font-semibold">
        {L(message, locale)}
      </p>
      {state !== "busy" && (
        <div className="flex items-center gap-3">
          <ReadAloud text={L(message, locale)} locale={locale} label={T.listen} />
          {(state === "offline" || state === "wait") && (
            <button type="button" onClick={() => void go()} className="h-14 rounded-full bg-b-blue px-8 text-[20px] font-semibold text-b-on-fill">
              {L(T.again, locale)}
            </button>
          )}
        </div>
      )}
    </main>
  );
}

/* ------------------------------------------------------------------ door */

export interface DoorLearner {
  userId: string;
  name: string;
}

const AVATAR_BG = ["#e5322d", "#f5a400", "#22a845", "#2f6fe0", "#8a4fd8", "#e0508f", "#0f9fa8", "#a05a2c"];

function Avatar({ name, i, size = 56 }: { name: string; i: number; size?: number }) {
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center rounded-full font-semibold text-b-on-fill"
      style={{ width: size, height: size, fontSize: size * 0.45, background: AVATAR_BG[i % AVATAR_BG.length] }}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

export function DoorSignIn({ door, className, learners, locale }: { door: string; className: string; learners: DoorLearner[]; locale: Locale }) {
  const [who, setWho] = useState<number | null>(null);
  const [code, setCode] = useState<number[]>([]);
  const [status, setStatus] = useState<"idle" | "busy" | "wrong" | "locked" | "offline" | "wait">("idle");
  const [lockMinutes, setLockMinutes] = useState(0);

  const submit = useCallback(
    async (pictures: number[]) => {
      if (who === null) return;
      setStatus("busy");
      try {
        const { status: s, data } = await post(`/api/auth/door/${door}`, { userId: learners[who].userId, pictures });
        if (s === 200 && typeof data.redirectTo === "string") {
          window.location.replace(data.redirectTo);
          return;
        }
        setCode([]);
        if (s === 423) {
          setLockMinutes(Math.max(1, Math.ceil(Number(data.retryAfterSeconds ?? 300) / 60)));
          setStatus("locked");
        } else setStatus(s === 429 ? "wait" : s >= 500 ? "offline" : "wrong");
      } catch {
        setCode([]);
        setStatus("offline");
      }
    },
    [door, learners, who],
  );

  const press = (n: number) => {
    if (status === "busy" || status === "locked" || code.length >= CODE_LENGTH) return;
    const next = [...code, n];
    setCode(next);
    if (status !== "idle") setStatus("idle");
    if (next.length === CODE_LENGTH) void submit(next);
  };

  if (who === null) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-5xl flex-col px-4 py-6">
        <header className="flex items-center gap-3">
          <p className="flex-1 text-[18px] font-semibold text-b-text-2">{className}</p>
        </header>
        <div className="mt-4 flex items-center gap-3">
          <h1 className="text-[32px] leading-[40px] font-semibold">{L(T.findName, locale)}</h1>
          <ReadAloud text={L(T.findName, locale)} locale={locale} label={T.listen} />
        </div>
        {learners.length === 0 ? (
          <p className="mt-8 text-[20px] text-b-text-2">{L(T.nobody, locale)}</p>
        ) : (
          <ul className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3">
            {learners.map((l, i) => (
              <li key={l.userId}>
                <button
                  type="button"
                  onClick={() => {
                    setWho(i);
                    setCode([]);
                    setStatus("idle");
                  }}
                  className="flex min-h-[76px] w-full items-center gap-3 rounded-3xl border-2 border-b-border bg-b-elevated px-4 py-3 text-left text-[22px] leading-[28px] font-semibold hover:border-b-blue focus-visible:border-b-blue"
                >
                  <Avatar name={l.name} i={i} />
                  <span className="min-w-0 break-words">{l.name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>
    );
  }

  const me = learners[who];
  const message =
    status === "wrong"
      ? L(T.wrong, locale)
      : status === "locked"
        ? `${L(T.locked, locale)} ${lockMinutes} ${L(T.minutes, locale)}`
        : status === "offline"
          ? L(T.offline, locale)
          : status === "wait"
            ? L(T.wait, locale)
            : L(T.pickPictures, locale);

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-center px-4 py-5">
      <div className="flex w-full items-center gap-3">
        <button
          type="button"
          onClick={() => setWho(null)}
          className="flex h-12 items-center gap-2 rounded-full bg-b-fg/8 px-5 text-[18px] font-semibold hover:bg-b-fg/15"
        >
          <span aria-hidden>←</span> {L(T.back, locale)}
        </button>
        <div className="flex min-w-0 flex-1 items-center justify-end gap-3">
          <span className="truncate text-[22px] font-semibold">{me.name}</span>
          <Avatar name={me.name} i={who} size={48} />
        </div>
      </div>

      <div className="mt-5 flex items-center gap-3">
        <p
          role="status"
          aria-live="polite"
          className={`text-center text-[24px] leading-[32px] font-semibold ${status === "wrong" || status === "locked" ? "text-b-warn" : ""}`}
        >
          {message}
        </p>
        <ReadAloud text={message} locale={locale} label={T.listen} />
      </div>

      <div className="mt-5 flex gap-3" aria-label={L(T.pickPictures, locale)}>
        {Array.from({ length: CODE_LENGTH }, (_, i) => (
          <span
            key={i}
            className={`flex size-20 items-center justify-center rounded-3xl border-[3px] text-[48px] ${
              code[i] !== undefined ? "border-b-blue bg-b-blue/10" : "border-dashed border-b-border"
            }`}
          >
            {code[i] !== undefined ? PICTURES[code[i]] : ""}
          </span>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-3 gap-3">
        {PICTURES.map((p, n) => (
          <button
            key={n}
            type="button"
            onClick={() => press(n)}
            disabled={status === "busy" || status === "locked"}
            aria-label={L(PICTURE_NAMES[n], locale)}
            className="flex size-[104px] items-center justify-center rounded-[28px] border-2 border-b-border bg-b-elevated text-[60px] transition-transform hover:border-b-blue active:scale-95 disabled:opacity-40 max-[760px]:size-[88px] max-[760px]:text-[50px]"
          >
            {p}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setCode((c) => c.slice(0, -1))}
        disabled={code.length === 0 || status === "busy"}
        className="mt-5 h-12 rounded-full bg-b-fg/8 px-6 text-[18px] font-semibold hover:bg-b-fg/15 disabled:opacity-40"
      >
        ⌫ {L(T.erase, locale)}
      </button>
    </main>
  );
}

/* -------------------------------------------------------------- sign out */

/** "Выйти" for a primary learner: back to the class door, ready for the next child. */
export function SignOutButton({ locale, next, backupScope }: { locale: Locale; next: string; backupScope?: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        if (backupScope) forgetSynced(backupScope);
        try {
          await fetch("/api/auth/logout", { method: "POST" });
        } finally {
          window.location.replace(next);
        }
      }}
      className="flex h-11 items-center gap-2 rounded-full bg-b-fg/8 px-4 text-[15px] font-semibold hover:bg-b-fg/15 disabled:opacity-50"
    >
      <span aria-hidden>🚪</span> {locale === "kk" ? "Шығу" : "Выйти"}
    </button>
  );
}
