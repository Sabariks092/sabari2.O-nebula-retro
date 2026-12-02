"use client";

import { useRef, useState, type DragEvent, type KeyboardEvent } from "react";

/**
 * Drag-and-drop ordering for admin lists (native HTML5 drag, no dependency).
 *
 * - Rows only become draggable while their handle is held, so text and buttons in a row
 *   still work normally.
 * - The list reorders live while dragging (optimistic); `onCommit` runs once on drop.
 * - With `group` + `setGroup`, items can be dragged between groups (e.g. skill categories);
 *   `zoneProps(group)` makes an empty group / group header accept drops.
 * - The handle also works from the keyboard: focus it and press ↑ / ↓.
 */
type Opts<T> = {
  id: (t: T) => string;
  group?: (t: T) => string;
  setGroup?: (t: T, g: string) => T;
  /** `before` is the dragged item as it was before the drag (compare groups to detect a move). */
  onCommit: (next: T[], moved: T, before: T) => unknown;
  disabled?: boolean;
  axis?: "x" | "y";
};

const sameOrder = <T,>(a: T[], b: T[]) => a.length === b.length && a.every((x, i) => x === b[i]);

export function useSortable<T>(items: T[], o: Opts<T>) {
  const [list, setList] = useState(items);
  const [src, setSrc] = useState(items);
  const listRef = useRef(list);
  if (src !== items) {
    // fresh data from the server replaces the optimistic order
    setSrc(items);
    setList(items);
    listRef.current = items;
  }
  const [armed, setArmed] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const snapshot = useRef<T[] | null>(null);

  const apply = (next: T[]) => {
    if (next === listRef.current) return;
    listRef.current = next;
    setList(next);
  };

  const groupOf = (t: T) => (o.group ? o.group(t) : "");

  /** Moves `dragged` next to `overId` (after it when `after`), or to the end of `group`. */
  const place = (cur: T[], dragged: string, overId: string | null, after: boolean, group?: string): T[] => {
    const from = cur.findIndex((x) => o.id(x) === dragged);
    if (from < 0 || overId === dragged) return cur;
    let item = cur[from];
    const rest = cur.filter((_, i) => i !== from);
    let at: number;
    if (overId != null) {
      const over = cur.find((x) => o.id(x) === overId);
      if (!over) return cur;
      if (o.group && o.setGroup && o.group(over) !== o.group(item)) item = o.setGroup(item, o.group(over));
      at = rest.indexOf(over) + (after ? 1 : 0);
    } else {
      if (group == null || !o.group || !o.setGroup || o.group(item) === group) return cur;
      item = o.setGroup(item, group);
      let last = -1;
      rest.forEach((x, i) => groupOf(x) === group && (last = i));
      at = last >= 0 ? last + 1 : rest.length;
    }
    const next = [...rest.slice(0, at), item, ...rest.slice(at)];
    return sameOrder(next, cur) ? cur : next;
  };

  const commit = (id: string, before: T[]) => {
    const cur = listRef.current;
    if (sameOrder(cur, before)) return;
    const moved = cur.find((x) => o.id(x) === id);
    const was = before.find((x) => o.id(x) === id);
    if (moved && was) o.onCommit(cur, moved, was);
  };

  const end = () => {
    const before = snapshot.current;
    const id = dragId;
    snapshot.current = null;
    setDragId(null);
    setArmed(null);
    if (before && id) commit(id, before);
  };

  /** Spread on each draggable row / card. */
  const rowProps = (t: T) => {
    const id = o.id(t);
    return {
      draggable: !o.disabled && armed === id,
      "data-dragging": dragId === id ? "" : undefined,
      onDragStart: (e: DragEvent<HTMLElement>) => {
        if (e.target !== e.currentTarget) return; // a nested sortable started this drag
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", id);
        snapshot.current = listRef.current;
        setDragId(id);
      },
      onDragOver: (e: DragEvent<HTMLElement>) => {
        if (!dragId) return;
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = "move";
        const r = e.currentTarget.getBoundingClientRect();
        const after = o.axis === "x" ? e.clientX > r.left + r.width / 2 : e.clientY > r.top + r.height / 2;
        apply(place(listRef.current, dragId, id, after));
      },
      onDrop: (e: DragEvent<HTMLElement>) => {
        if (!dragId) return;
        e.preventDefault();
        e.stopPropagation();
      },
      onDragEnd: (e: DragEvent<HTMLElement>) => {
        if (e.target !== e.currentTarget) return;
        end();
      },
    };
  };

  /** Spread on the grip button inside a row. */
  const handleProps = (t: T) => {
    const id = o.id(t);
    return {
      type: "button" as const,
      className: "adm-grip",
      "aria-label": "Drag to reorder (or focus and use the arrow keys)",
      title: "Drag to reorder",
      disabled: o.disabled,
      onPointerDown: () => setArmed(id),
      onPointerUp: () => setArmed(null),
      onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => {
        const d = e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : 0;
        if (!d) return;
        e.preventDefault();
        const cur = listRef.current;
        const self = cur.find((x) => o.id(x) === id);
        if (!self) return;
        const peers = cur.filter((x) => groupOf(x) === groupOf(self));
        const nb = peers[peers.indexOf(self) + d];
        if (!nb) return;
        const before = cur;
        apply(place(cur, id, o.id(nb), d > 0));
        commit(id, before);
      },
    };
  };

  /** Spread on a group container / header so items can be dropped into it (appended). */
  const zoneProps = (group: string) => ({
    onDragOver: (e: DragEvent<HTMLElement>) => {
      if (!dragId) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      apply(place(listRef.current, dragId, null, true, group));
    },
    onDrop: (e: DragEvent<HTMLElement>) => {
      if (dragId) e.preventDefault();
    },
  });

  return {
    list,
    dragging: dragId != null,
    rowProps,
    handleProps,
    zoneProps,
    /** Drop the optimistic order (e.g. when saving it failed). */
    reset: () => apply(src),
  };
}

/** Merges two sets of drag handlers onto one element (e.g. a category card that is both sortable and a drop zone). */
export function mergeDrag<A extends Record<string, unknown>, B extends Record<string, unknown>>(a: A, b: B) {
  const out: Record<string, unknown> = { ...a, ...b };
  for (const k of Object.keys(b)) {
    const fa = a[k], fb = b[k];
    if (typeof fa === "function" && typeof fb === "function") {
      out[k] = (...args: unknown[]) => {
        (fa as (...x: unknown[]) => void)(...args);
        (fb as (...x: unknown[]) => void)(...args);
      };
    }
  }
  return out as A & B;
}
