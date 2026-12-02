"use client";

import { useRef, useState } from "react";
import { discardUploadsAction } from "@/app/admin/actions";
import type { Asset } from "@/lib/types";
import { Field } from "./fields";
import { useSortable } from "./sortable";
import { toast } from "./toast";

export type UploadKind = "works" | "experience" | "education" | "skills" | "profile" | "resume";

/** Files uploaded in this browser session that no saved record points at yet. */
const fresh = new Set<string>();
export const markSaved = (assets: (Asset | null | undefined)[]) => assets.forEach((a) => a && fresh.delete(a.publicId));

/** Removing a just-uploaded (never saved) file deletes it from Cloudinary right away. */
function discardIfFresh(a: Asset | null | undefined) {
  if (a?.publicId && fresh.has(a.publicId)) {
    fresh.delete(a.publicId);
    void discardUploadsAction([{ publicId: a.publicId, resourceType: a.resourceType, url: a.url }]);
  }
}

async function uploadFile(file: File, kind: UploadKind, onProgress: (p: number) => void): Promise<Asset> {
  const sig = await fetch("/api/admin/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind }),
  });
  const s = await sig.json();
  if (!sig.ok) throw new Error(s.error || `Upload not allowed (${sig.status})`);

  const fd = new FormData();
  fd.append("file", file);
  fd.append("api_key", s.apiKey);
  fd.append("signature", s.signature);
  for (const [k, v] of Object.entries(s.params as Record<string, string | number>)) fd.append(k, String(v));

  const res = await new Promise<Record<string, unknown>>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${s.cloudName}/${s.resourceType}/upload`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      let body: Record<string, unknown> = {};
      try {
        body = JSON.parse(xhr.responseText);
      } catch {}
      if (xhr.status >= 200 && xhr.status < 300) resolve(body);
      else {
        const msg = (body.error as { message?: string })?.message || `Upload failed (${xhr.status})`;
        reject(
          new Error(
            /invalid signature/i.test(msg)
              ? "Cloudinary rejected the upload: the API secret in .env is wrong (CLOUDINARY_API_SECRET)."
              : /api_key/i.test(msg)
                ? "Cloudinary doesn't recognise the API key in .env."
                : msg,
          ),
        );
      }
    };
    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.send(fd);
  });

  const asset: Asset = {
    url: String(res.secure_url),
    publicId: String(res.public_id),
    resourceType: (res.resource_type as Asset["resourceType"]) ?? "image",
    width: (res.width as number) ?? null,
    height: (res.height as number) ?? null,
    bytes: (res.bytes as number) ?? null,
    format: ((res.format as string) || file.name.split(".").pop() || "").slice(0, 20) || null,
    caption: null,
  };
  fresh.add(asset.publicId);
  return asset;
}

function useUploader(kind: UploadKind) {
  const [progress, setProgress] = useState<number | null>(null);
  async function upload(files: File[], accept: (f: File) => boolean, maxMB: number) {
    const ok = files.filter((f) => {
      if (!accept(f)) {
        toast(`${f.name}: unsupported file type`, true);
        return false;
      }
      if (f.size > maxMB * 1024 * 1024) {
        toast(`${f.name}: larger than ${maxMB} MB`, true);
        return false;
      }
      return true;
    });
    if (!ok.length) return [];
    // up to 3 uploads at once; results keep the order the files were picked in
    const done = new Array<number>(ok.length).fill(0);
    const results = new Array<Asset | null>(ok.length).fill(null);
    const tick = () => setProgress(done.reduce((a, b) => a + b, 0) / ok.length);
    setProgress(0);
    let next = 0;
    const worker = async () => {
      while (next < ok.length) {
        const i = next++;
        try {
          results[i] = await uploadFile(ok[i], kind, (p) => {
            done[i] = p;
            tick();
          });
        } catch (err) {
          toast(`${ok[i].name}: ${err instanceof Error ? err.message : "upload failed"}`, true);
        }
        done[i] = 1;
        tick();
      }
    };
    await Promise.all(Array.from({ length: Math.min(3, ok.length) }, worker));
    setProgress(null);
    return results.filter((a): a is Asset => !!a);
  }
  return { upload, progress };
}

/** Cloudinary transformation for previews; other URLs pass through untouched. */
export const cl = (url: string, t = "c_fill,w_480,h_300,q_auto,f_auto") =>
  url.includes("res.cloudinary.com") && url.includes("/image/upload/") ? url.replace("/image/upload/", `/image/upload/${t}/`) : url;

function Drop({
  onFiles,
  accept,
  multiple,
  progress,
  title,
  sub,
}: {
  onFiles: (f: File[]) => void;
  accept: string;
  multiple?: boolean;
  progress: number | null;
  title: string;
  sub: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  return (
    <div
      className={`adm-drop ${over ? "over" : ""}`}
      role="button"
      tabIndex={0}
      onClick={() => progress == null && ref.current?.click()}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && ref.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (progress == null) onFiles([...e.dataTransfer.files]);
      }}
    >
      {progress != null ? (
        <>
          <b>Uploading… {Math.round(progress * 100)}%</b>
          <div className="adm-progress" style={{ width: 160 }}>
            <i style={{ width: `${progress * 100}%` }} />
          </div>
        </>
      ) : (
        <>
          <b>{title}</b>
          <span>{sub}</span>
        </>
      )}
      <input
        ref={ref}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={(e) => {
          onFiles([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
    </div>
  );
}

const isImage = (f: File) => f.type.startsWith("image/");

/** Single image (cover, logo, avatar, icon). */
export function ImageInput({
  value,
  onChange,
  kind,
  label,
  hint,
  square,
}: {
  value: Asset | null | undefined;
  onChange: (a: Asset | null) => void;
  kind: UploadKind;
  label?: string;
  hint?: string;
  square?: boolean;
}) {
  const { upload, progress } = useUploader(kind);
  const pick = async (files: File[]) => {
    const [a] = await upload(files.slice(0, 1), isImage, 10);
    if (a) {
      discardIfFresh(value);
      onChange(a);
    }
  };
  return (
    <Field label={label} hint={hint}>
      {value ? (
        <div className={`adm-img adm-cover ${square ? "square" : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cl(value.url, square ? "c_fill,w_280,h_280,q_auto,f_auto" : undefined)} alt="" />
          <div className="bar">
            <label className="adm-btn sm">
              Replace
              <input type="file" accept="image/*" hidden onChange={(e) => { pick([...(e.target.files ?? [])]); e.target.value = ""; }} />
            </label>
            <button type="button" className="adm-btn sm danger" onClick={() => { discardIfFresh(value); onChange(null); }}>
              Remove
            </button>
          </div>
          {progress != null && <span className="tag">Uploading {Math.round(progress * 100)}%</span>}
        </div>
      ) : (
        <Drop onFiles={pick} accept="image/*" progress={progress} title="Drop an image or click to upload" sub="PNG, JPG, WebP, AVIF, GIF, SVG · up to 10 MB" />
      )}
    </Field>
  );
}

/** Ordered images with captions: pick / drop / paste several at once, drag to reorder. */
export function GalleryInput({
  value,
  onChange,
  kind,
  label,
  hint,
  coverUrl,
  onMakeCover,
  max = 30,
}: {
  value: Asset[];
  onChange: (a: Asset[]) => void;
  kind: UploadKind;
  label?: string;
  hint?: string;
  coverUrl?: string | null;
  onMakeCover?: (a: Asset) => void;
  max?: number;
}) {
  const { upload, progress } = useUploader(kind);
  // the latest list, so captions typed during an upload aren't lost when it finishes
  const latest = useRef(value);
  latest.current = value;
  const room = max - value.length;
  const add = async (files: File[]) => {
    const imgs = files.filter(isImage);
    if (!imgs.length) return;
    if (imgs.length > room) toast(`Only ${Math.max(room, 0)} more image${room === 1 ? "" : "s"} fit (limit ${max}); the rest were skipped.`, true);
    const list = await upload(imgs.slice(0, Math.max(room, 0)), isImage, 10);
    if (list.length) {
      onChange([...latest.current, ...list]);
      toast(`${list.length} image${list.length > 1 ? "s" : ""} added. Save to keep them.`);
    }
  };
  const sorter = useSortable(value, {
    id: (a) => a.publicId || a.url,
    axis: "x",
    disabled: progress != null,
    onCommit: (next) => onChange(next),
  });
  const remove = (a: Asset) => {
    discardIfFresh(a);
    onChange(value.filter((x) => x !== a));
  };
  return (
    <Field label={label} hint={hint}>
      <div
        className="adm-gallery"
        onPaste={(e) => {
          const files = [...e.clipboardData.files].filter(isImage);
          if (files.length && progress == null) {
            e.preventDefault();
            add(files);
          }
        }}
      >
        {sorter.list.map((a, i) => (
          <div key={a.publicId || a.url} className="item" {...sorter.rowProps(a)}>
            <div className="adm-img">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cl(a.url)} alt={a.caption ?? ""} draggable={false} />
              <span className="tag">{i + 1}{coverUrl === a.url ? " · cover" : ""}</span>
              <div className="bar">
                <button {...sorter.handleProps(a)} style={{ marginRight: "auto" }} />
                {onMakeCover && coverUrl !== a.url && (
                  <button type="button" className="adm-btn sm" onClick={() => onMakeCover(a)}>Cover</button>
                )}
                <button type="button" className="adm-btn sm danger icon" aria-label="Remove" onClick={() => remove(a)}>×</button>
              </div>
            </div>
            <input className="adm-input" placeholder="Caption (optional)" value={a.caption ?? ""}
              onChange={(e) => onChange(value.map((x) => (x === a ? { ...x, caption: e.target.value } : x)))} />
          </div>
        ))}
        {room > 0 && (
          <Drop onFiles={add} accept="image/*" multiple progress={progress} title="Add images"
            sub={`Select, drop or paste several at once · 10 MB each · ${value.length}/${max}`} />
        )}
      </div>
      {value.length > 1 && (
        <div className="adm-row" style={{ justifyContent: "space-between", marginTop: 8 }}>
          <span className="adm-muted" style={{ fontSize: 12 }}>{value.length} images · drag ⋮⋮ to reorder</span>
          <button type="button" className="adm-btn sm ghost danger"
            onClick={() => {
              if (!window.confirm(`Remove all ${value.length} images from this work?`)) return;
              value.forEach(discardIfFresh);
              onChange([]);
            }}>
            Remove all
          </button>
        </div>
      )}
    </Field>
  );
}

/** Document upload (resume). */
export function FileInput({
  value,
  onChange,
  kind,
  label,
  hint,
}: {
  value: Asset | null | undefined;
  onChange: (a: Asset | null) => void;
  kind: UploadKind;
  label?: string;
  hint?: string;
}) {
  const { upload, progress } = useUploader(kind);
  const okType = (f: File) => /\.(pdf|docx?|odt|rtf|txt)$/i.test(f.name);
  const pick = async (files: File[]) => {
    const [a] = await upload(files.slice(0, 1), okType, 15);
    if (a) {
      discardIfFresh(value);
      onChange(a);
    }
  };
  return (
    <Field label={label} hint={hint}>
      {value ? (
        <div className="adm-file">
          <span className="ext">{value.format || value.url.split(".").pop()?.slice(0, 4) || "file"}</span>
          <span className="meta">
            <a href={value.url} target="_blank" rel="noopener noreferrer">
              {decodeURIComponent(value.url.split("/").pop() ?? value.url)}
            </a>
            <small>{value.bytes ? `${(value.bytes / 1024).toFixed(0)} KB · ` : ""}hosted on Cloudinary</small>
          </span>
          <label className="adm-btn sm">
            Replace
            <input type="file" accept=".pdf,.doc,.docx,.odt,.rtf,.txt" hidden onChange={(e) => { pick([...(e.target.files ?? [])]); e.target.value = ""; }} />
          </label>
          <button type="button" className="adm-btn sm danger" onClick={() => { discardIfFresh(value); onChange(null); }}>
            Remove
          </button>
        </div>
      ) : (
        <Drop onFiles={pick} accept=".pdf,.doc,.docx,.odt,.rtf,.txt" progress={progress} title="Upload your resume" sub="PDF recommended · up to 15 MB" />
      )}
    </Field>
  );
}
