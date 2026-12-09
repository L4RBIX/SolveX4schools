"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { scratchOrigin, scratchUrl } from "./scratch-origin";

/**
 * The Scratch editor, in an iframe, behind a postMessage bridge.
 *
 * The editor is a separate static build (`public/scratch/`, from the SolveX
 * fork of scratch-editor) so its AGPL code stays a separate program the
 * platform talks to, not code linked into it. The protocol is in the fork's
 * `src/playground/solvex.jsx`:
 *
 *   → solvex:load {requestId, sb3}     ← solvex:loaded {requestId}
 *   → solvex:get  {requestId}          ← solvex:project {requestId, sb3, json}
 *                                      ← solvex:ready, solvex:changed, solvex:error
 *
 * Messages are accepted only from the frame's own window at the editor's
 * origin — this site, or the static host in `NEXT_PUBLIC_SCRATCH_ORIGIN`.
 */

export interface ScratchFrameHandle {
  /** The project as it is right now, as .sb3 bytes. */
  getProject(): Promise<ArrayBuffer>;
  /** Replace the project. */
  load(project: ArrayBuffer): Promise<void>;
}

interface Props {
  locale: "ru" | "kk";
  /** Called once the editor is up; returns what to open. */
  initialProject: () => Promise<ArrayBuffer>;
  onChanged?: () => void;
  onReady?: () => void;
  className?: string;
}

type Waiter = { resolve: (v: unknown) => void; reject: (e: Error) => void };

const REQUEST_TIMEOUT_MS = 15_000;

export const ScratchFrame = forwardRef<ScratchFrameHandle, Props>(function ScratchFrame(
  { locale, initialProject, onChanged, onReady, className },
  ref,
) {
  const frame = useRef<HTMLIFrameElement>(null);
  const waiters = useRef(new Map<string, Waiter>());
  const [src, setSrc] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const callbacks = useRef({ initialProject, onChanged, onReady });
  callbacks.current = { initialProject, onChanged, onReady };

  useEffect(() => {
    // The origin is only known in the browser; the editor refuses to run without it.
    setState("loading");
    setSrc(scratchUrl(`index.html?locale=${locale}&parent=${encodeURIComponent(window.location.origin)}`));
  }, [locale]);

  const request = (message: Record<string, unknown>, transfer: Transferable[] = []) => {
    const win = frame.current?.contentWindow;
    if (!win) return Promise.reject(new Error("editor not mounted"));
    const requestId = crypto.randomUUID();
    return new Promise<unknown>((resolve, reject) => {
      const timer = setTimeout(() => {
        waiters.current.delete(requestId);
        reject(new Error("editor did not answer"));
      }, REQUEST_TIMEOUT_MS);
      waiters.current.set(requestId, {
        resolve: (v) => {
          clearTimeout(timer);
          resolve(v);
        },
        reject: (e) => {
          clearTimeout(timer);
          reject(e);
        },
      });
      win.postMessage({ ...message, requestId }, scratchOrigin(), transfer);
    });
  };

  const load = async (project: ArrayBuffer) => {
    const copy = project.slice(0);
    await request({ type: "solvex:load", sb3: copy }, [copy]);
  };

  useImperativeHandle(ref, () => ({
    getProject: async () => ((await request({ type: "solvex:get" })) as { sb3: ArrayBuffer }).sb3,
    load,
  }));

  useEffect(() => {
    const onMessage = async (event: MessageEvent) => {
      if (event.origin !== scratchOrigin() || event.source !== frame.current?.contentWindow) return;
      const data = event.data as { type?: string; requestId?: string; message?: string };
      if (!data || typeof data.type !== "string") return;
      if (data.type === "solvex:ready") {
        try {
          await load(await callbacks.current.initialProject());
          setState("ready");
          callbacks.current.onReady?.();
        } catch {
          setState("failed");
        }
        return;
      }
      if (data.type === "solvex:changed") {
        callbacks.current.onChanged?.();
        return;
      }
      const waiter = data.requestId ? waiters.current.get(data.requestId) : undefined;
      if (!waiter || !data.requestId) return;
      waiters.current.delete(data.requestId);
      if (data.type === "solvex:error") waiter.reject(new Error(data.message ?? "editor error"));
      else waiter.resolve(data);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`relative ${className ?? ""}`}>
      {src && (
        <iframe
          ref={frame}
          src={src}
          title="Scratch"
          className="h-full w-full border-0"
          /* microphone: the sound tab records; a cross-origin frame gets it only if asked for */
          allow="autoplay; microphone"
        />
      )}
      {state !== "ready" && (
        <div className="absolute inset-0 flex items-center justify-center bg-b-bg text-[16px] text-b-text-2">
          {state === "loading" ? (locale === "kk" ? "Scratch ашылып жатыр…" : "Открываем Scratch…") : "Scratch не открылся. Обнови страницу."}
        </div>
      )}
    </div>
  );
});
