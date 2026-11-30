"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ActionResult } from "@/lib/types";

type T = { id: number; text: string; err: boolean };
const EVT = "adm-toast";

export function toast(text: string, err = false) {
  window.dispatchEvent(new CustomEvent(EVT, { detail: { text, err } }));
}

export function Toaster() {
  const [items, setItems] = useState<T[]>([]);
  useEffect(() => {
    let n = 0;
    const on = (e: Event) => {
      const { text, err } = (e as CustomEvent).detail;
      const id = ++n;
      setItems((s) => [...s.slice(-3), { id, text, err }]);
      setTimeout(() => setItems((s) => s.filter((t) => t.id !== id)), err ? 6000 : 3200);
    };
    window.addEventListener(EVT, on);
    return () => window.removeEventListener(EVT, on);
  }, []);
  return (
    <div className="adm-toasts" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`adm-toast ${t.err ? "err" : ""}`}>
          {t.text}
        </div>
      ))}
    </div>
  );
}

/**
 * Runs a server action, toasts the outcome and refreshes the server-rendered page.
 * Returns [run, pending].
 */
export function useAction() {
  const router = useRouter();
  const [pending, start] = useTransition();
  async function run<D>(
    fn: () => Promise<ActionResult<D>>,
    opts: { confirm?: string; success?: string | false; refresh?: boolean } = {},
  ): Promise<ActionResult<D> | null> {
    if (opts.confirm && !window.confirm(opts.confirm)) return null;
    return new Promise((resolve) => {
      start(async () => {
        try {
          const r = await fn();
          if (r.ok) {
            if (opts.success !== false && (opts.success || r.message)) toast((opts.success || r.message)!);
            if (opts.refresh !== false) router.refresh();
          } else toast(r.error, true);
          resolve(r);
        } catch (err) {
          toast(err instanceof Error ? err.message : "Request failed", true);
          resolve({ ok: false, error: "Request failed" });
        }
      });
    });
  }
  return [run, pending] as const;
}
