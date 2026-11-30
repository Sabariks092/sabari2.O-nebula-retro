"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Link } from "@/lib/types";

/* ---------------- layout ---------------- */

export function Field({
  label,
  hint,
  error,
  required,
  className = "",
  children,
  htmlFor,
}: {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className={`adm-field ${error ? "has-err" : ""} ${className}`}>
      {label && (
        <label htmlFor={htmlFor}>
          {label} {required && <span className="req">*</span>}
        </label>
      )}
      {children}
      {error ? <span className="err">{error}</span> : hint ? <span className="hint">{hint}</span> : null}
    </div>
  );
}

type Common = { label?: React.ReactNode; hint?: React.ReactNode; error?: string; required?: boolean; className?: string };

export function Text({
  value,
  onChange,
  type = "text",
  placeholder,
  maxLength,
  ...f
}: Common & { value: string | null | undefined; onChange: (v: string) => void; type?: string; placeholder?: string; maxLength?: number }) {
  const id = useId();
  return (
    <Field {...f} htmlFor={id}>
      <input
        id={id}
        type={type}
        value={value ?? ""}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}

export function Area({
  value,
  onChange,
  rows = 4,
  placeholder,
  maxLength,
  ...f
}: Common & { value: string | null | undefined; onChange: (v: string) => void; rows?: number; placeholder?: string; maxLength?: number }) {
  const id = useId();
  return (
    <Field
      {...f}
      htmlFor={id}
      hint={
        maxLength ? (
          <>
            {f.hint} {f.hint ? "· " : ""}
            {(value ?? "").length}/{maxLength}
          </>
        ) : (
          f.hint
        )
      }
    >
      <textarea id={id} rows={rows} value={value ?? ""} placeholder={placeholder} maxLength={maxLength} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

export function Select<T extends string>({
  value,
  onChange,
  options,
  empty,
  ...f
}: Common & { value: T | null | undefined; onChange: (v: T) => void; options: readonly (T | { value: T; label: string })[]; empty?: string }) {
  const id = useId();
  return (
    <Field {...f} htmlFor={id}>
      <select id={id} value={value ?? ""} onChange={(e) => onChange(e.target.value as T)}>
        {empty !== undefined && <option value="">{empty}</option>}
        {options.map((o) => {
          const v = typeof o === "string" ? o : o.value;
          const l = typeof o === "string" ? o : o.label;
          return (
            <option key={v} value={v}>
              {l}
            </option>
          );
        })}
      </select>
    </Field>
  );
}

/** Text input with a datalist of suggestions (free text still allowed). */
export function Combo({
  value,
  onChange,
  options,
  placeholder,
  ...f
}: Common & { value: string | null | undefined; onChange: (v: string) => void; options: string[]; placeholder?: string }) {
  const id = useId();
  return (
    <Field {...f} htmlFor={id}>
      <input id={id} list={`${id}-l`} value={value ?? ""} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      <datalist id={`${id}-l`}>
        {options.map((o) => (
          <option key={o} value={o} />
        ))}
      </datalist>
    </Field>
  );
}

export function Switch({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <div className="adm-field">
      <label className="adm-switch">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <i />
        <span>{label}</span>
      </label>
      {hint && <span className="hint">{hint}</span>}
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  ...f
}: Common & { value: T; onChange: (v: T) => void; options: readonly (T | { value: T; label: string })[] }) {
  return (
    <Field {...f}>
      <div className="adm-seg" role="group">
        {options.map((o) => {
          const v = typeof o === "string" ? o : o.value;
          const l = typeof o === "string" ? o.replace(/-/g, " ") : o.label;
          return (
            <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>
              {l}
            </button>
          );
        })}
      </div>
    </Field>
  );
}

export function Month({ value, onChange, disabled, ...f }: Common & { value: string | null | undefined; onChange: (v: string | null) => void; disabled?: boolean }) {
  const id = useId();
  return (
    <Field {...f} htmlFor={id}>
      <input id={id} type="month" disabled={disabled} value={value ? value.slice(0, 7) : ""} onChange={(e) => onChange(e.target.value || null)} />
    </Field>
  );
}

export function Color({ value, onChange, ...f }: Common & { value: string; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <Field {...f} htmlFor={id}>
      <div className="adm-row" style={{ gap: 8, flexWrap: "nowrap" }}>
        <input type="color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#7c5cff"} onChange={(e) => onChange(e.target.value)}
          style={{ width: 42, height: 38, padding: 2, border: "1px solid var(--line-2)", borderRadius: 8, background: "var(--bg)", flex: "none" }} />
        <input id={id} value={value} onChange={(e) => onChange(e.target.value)} maxLength={7} className="adm-mono" />
      </div>
    </Field>
  );
}

/* ---------------- tag input ---------------- */

export function Tags({
  value,
  onChange,
  suggestions = [],
  placeholder = "Type and press Enter",
  ...f
}: Common & { value: string[]; onChange: (v: string[]) => void; suggestions?: string[]; placeholder?: string }) {
  const [draft, setDraft] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const has = (t: string) => value.some((v) => v.toLowerCase() === t.toLowerCase());
  const add = (raw: string) => {
    const items = raw.split(",").map((s) => s.trim()).filter(Boolean);
    const next = [...value];
    for (const t of items) if (!next.some((v) => v.toLowerCase() === t.toLowerCase())) next.push(t);
    onChange(next);
    setDraft("");
  };
  const q = draft.trim().toLowerCase();
  const sugg = suggestions.filter((s) => !has(s) && (!q || s.toLowerCase().includes(q))).slice(0, q ? 12 : 10);

  return (
    <Field {...f} htmlFor={id}>
      <div className="adm-chips" onClick={() => input.current?.focus()}>
        {value.map((t, i) => (
          <span key={t} className="adm-chip">
            {t}
            <button type="button" aria-label={`Remove ${t}`} onClick={() => onChange(value.filter((_, j) => j !== i))}>
              ×
            </button>
          </span>
        ))}
        <input
          id={id}
          ref={input}
          value={draft}
          placeholder={value.length ? "" : placeholder}
          onChange={(e) => (e.target.value.endsWith(",") ? add(e.target.value) : setDraft(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (draft.trim()) add(draft);
            } else if (e.key === "Backspace" && !draft && value.length) onChange(value.slice(0, -1));
          }}
          onBlur={() => draft.trim() && add(draft)}
        />
      </div>
      {sugg.length > 0 && (
        <div className="adm-suggest">
          {sugg.map((s) => (
            <button key={s} type="button" onClick={() => add(s)}>
              + {s}
            </button>
          ))}
        </div>
      )}
    </Field>
  );
}

/* ---------------- repeatable lists ---------------- */

const move = <T,>(a: T[], i: number, d: number) => {
  const j = i + d;
  if (j < 0 || j >= a.length) return a;
  const b = [...a];
  [b[i], b[j]] = [b[j], b[i]];
  return b;
};

function RowOps({ i, n, onMove, onRemove }: { i: number; n: number; onMove: (d: number) => void; onRemove: () => void }) {
  return (
    <span className="ops">
      <button type="button" className="adm-btn ghost icon sm" aria-label="Move up" disabled={i === 0} onClick={() => onMove(-1)}>
        ↑
      </button>
      <button type="button" className="adm-btn ghost icon sm" aria-label="Move down" disabled={i === n - 1} onClick={() => onMove(1)}>
        ↓
      </button>
      <button type="button" className="adm-btn ghost icon sm danger" aria-label="Remove" onClick={onRemove}>
        ×
      </button>
    </span>
  );
}

/** Ordered list of strings (bullet points, paragraphs, heading lines). */
export function List({
  value,
  onChange,
  addLabel = "Add item",
  placeholder,
  multiline = true,
  max,
  ...f
}: Common & { value: string[]; onChange: (v: string[]) => void; addLabel?: string; placeholder?: string; multiline?: boolean; max?: number }) {
  return (
    <Field {...f}>
      <div className="adm-list">
        {value.map((v, i) => (
          <div key={i} className="adm-list-row">
            <span className="n">{i + 1}</span>
            {multiline ? (
              <textarea className="adm-input" rows={2} value={v} placeholder={placeholder}
                onChange={(e) => onChange(value.map((x, j) => (j === i ? e.target.value : x)))} />
            ) : (
              <input className="adm-input" value={v} placeholder={placeholder}
                onChange={(e) => onChange(value.map((x, j) => (j === i ? e.target.value : x)))} />
            )}
            <RowOps i={i} n={value.length} onMove={(d) => onChange(move(value, i, d))} onRemove={() => onChange(value.filter((_, j) => j !== i))} />
          </div>
        ))}
        {(!max || value.length < max) && (
          <div>
            <button type="button" className="adm-btn sm" onClick={() => onChange([...value, ""])}>
              + {addLabel}
            </button>
          </div>
        )}
      </div>
    </Field>
  );
}

export function Links({ value, onChange, addLabel = "Add link", ...f }: Common & { value: Link[]; onChange: (v: Link[]) => void; addLabel?: string }) {
  const set = (i: number, patch: Partial<Link>) => onChange(value.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  return (
    <Field {...f}>
      <div className="adm-list">
        {value.map((l, i) => (
          <div key={i} className="adm-list-row links">
            <span className="n">{i + 1}</span>
            <input className="adm-input" value={l.label} placeholder="Label" onChange={(e) => set(i, { label: e.target.value })} />
            <input className="adm-input" value={l.href} placeholder="https://…" onChange={(e) => set(i, { href: e.target.value })} />
            <RowOps i={i} n={value.length} onMove={(d) => onChange(move(value, i, d))} onRemove={() => onChange(value.filter((_, j) => j !== i))} />
          </div>
        ))}
        <div>
          <button type="button" className="adm-btn sm" onClick={() => onChange([...value, { label: "", href: "" }])}>
            + {addLabel}
          </button>
        </div>
      </div>
    </Field>
  );
}

/* ---------------- save bar ---------------- */

export function SaveBar({
  dirty,
  pending,
  error,
  onSave,
  children,
  label = "Save changes",
}: {
  dirty: boolean;
  pending: boolean;
  error?: string | null;
  onSave?: () => void;
  children?: React.ReactNode;
  label?: string;
}) {
  return (
    <div className="adm-savebar">
      <span className={`msg ${error ? "err" : dirty ? "dirty" : ""}`}>
        {error ? error : dirty ? "Unsaved changes" : "All changes saved"}
      </span>
      <span className="adm-actions">
        {children}
        <button type={onSave ? "button" : "submit"} className="adm-btn primary" disabled={pending} onClick={onSave}>
          {pending ? "Saving…" : label}
        </button>
      </span>
    </div>
  );
}

/** Warns before leaving the page with unsaved edits. */
export function useUnsavedGuard(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const on = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", on);
    return () => window.removeEventListener("beforeunload", on);
  }, [dirty]);
}

/** Deep-ish equality for form dirty checks. */
export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
