"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { ScrollBox } from "@/components/ui/ScrollBox";
import { api, ApiError } from "@/lib/api";
import type { ShelfEntry } from "@/lib/books";

export type SearchResult = {
  google_id: string;
  title: string;
  authors: string[];
  thumbnail?: string | null;
  published_date?: string | null;
};

type Tab = "search" | "manual" | "photo";

function ResultRow({
  r,
  onAdd,
  adding,
  added,
}: {
  r: SearchResult;
  onAdd: () => void;
  adding: boolean;
  added: boolean;
}) {
  return (
    <div className="bb-result" style={{ cursor: "default" }}>
      {r.thumbnail ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="cov" src={r.thumbnail} alt="" style={{ objectFit: "cover" }} />
      ) : (
        <span className="cov" style={{ background: "linear-gradient(160deg, #D7DEE8, #BFCBDB)" }} />
      )}
      <span className="meta">
        <b>{r.title}</b>
        <span>{r.authors.join(", ") || "Unknown author"}{r.published_date ? ` · ${r.published_date.slice(0, 4)}` : ""}</span>
      </span>
      <button
        className="bb-btn"
        style={{ padding: "8px 15px", fontSize: 11, flexShrink: 0 }}
        onClick={onAdd}
        disabled={adding || added}
      >
        {added ? "Added ✓" : adding ? "…" : "+ Add"}
      </button>
    </div>
  );
}

/** Catalog search + add-to-shelf. Also used standalone by the dashboard's "Find your next book" box.
 * `idleContent` (e.g. a "Continue Reading" list) shows below the search field until a search is run,
 * then gets replaced by the results. */
export function SearchTab({ onAdd, idleContent }: { onAdd: (googleId: string) => Promise<void>; idleContent?: React.ReactNode }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);
  const [added, setAdded] = useState<Set<string>>(new Set());

  const doSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    setSearched(true);
    try {
      const data = await api.get<SearchResult[]>(`/search?q=${encodeURIComponent(query)}`);
      setResults(data);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async (googleId: string) => {
    setAdding(googleId);
    try {
      await onAdd(googleId);
      setAdded((s) => new Set(s).add(googleId));
    } finally {
      setAdding(null);
    }
  };

  const clear = () => {
    setQuery("");
    setResults([]);
    setSearched(false);
  };

  return (
    <div>
      {!searched ? (
        <div className="bb-field-row" style={{ marginTop: 0 }}>
          <div className="bb-search-field">
            <input
              className="bb-input"
              type="text"
              placeholder="Title, author, or ISBN…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && doSearch()}
              autoFocus
            />
          </div>
          <button className="bb-btn" onClick={doSearch} disabled={loading}>
            {loading ? "…" : "Search"}
          </button>
        </div>
      ) : (
        <div className="bb-search-result-head">
          <span className="q">Results for “{query}”</span>
          <span className="actions">
            <button type="button" title="Search again" onClick={doSearch} disabled={loading}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                <path d="M21 3v6h-6" />
              </svg>
            </button>
            <button type="button" title="Close search" onClick={clear}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </span>
        </div>
      )}
      {!searched && idleContent}
      {searched && !loading && results.length === 0 && (
        <p className="bb-note" style={{ marginTop: 14 }}>No results — try a different query, or use Manual Entry.</p>
      )}
      <div className="bb-results">
        {results.map((r) => (
          <ResultRow
            key={r.google_id}
            r={r}
            onAdd={() => handleAdd(r.google_id)}
            adding={adding === r.google_id}
            added={added.has(r.google_id)}
          />
        ))}
      </div>
    </div>
  );
}

function ManualTab({ onAdd }: { onAdd: (googleId: string, manual: { title: string; authors: string[] }) => Promise<void> }) {
  const [title, setTitle] = useState("");
  const [authors, setAuthors] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async () => {
    if (!title.trim()) return;
    setLoading(true);
    try {
      await onAdd(`manual:${Date.now()}`, {
        title: title.trim(),
        authors: authors.split(",").map((a) => a.trim()).filter(Boolean),
      });
      setDone(true);
      setTitle("");
      setAuthors("");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {done && <p className="bb-note" style={{ borderStyle: "solid" }}>Added to your shelf ✓</p>}
      <label className="bb-field">
        <span>TITLE *</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Norwegian Wood" />
      </label>
      <label className="bb-field">
        <span>AUTHORS</span>
        <input value={authors} onChange={(e) => setAuthors(e.target.value)} placeholder="e.g. Haruki Murakami" />
      </label>
      <button className="bb-btn" onClick={submit} disabled={loading || !title.trim()}>
        {loading ? "Adding…" : "Add to shelf"}
      </button>
    </div>
  );
}

function PhotoTab({ onAdd }: { onAdd: (googleId: string) => Promise<void> }) {
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [added, setAdded] = useState<Set<string>>(new Set());
  const fileRef = useRef<HTMLInputElement>(null);

  const identify = useCallback(async (file: File) => {
    if (preview) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(file));
    setLoading(true);
    setError(null);
    setResults([]);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const data = await api.postMultipart<SearchResult[]>("/search/identify", fd);
      setResults(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not identify the cover.");
    } finally {
      setLoading(false);
    }
  }, [preview]);

  const handleAdd = async (googleId: string) => {
    setAdding(googleId);
    try {
      await onAdd(googleId);
      setAdded((s) => new Set(s).add(googleId));
    } finally {
      setAdding(null);
    }
  };

  return (
    <div>
      <label
        className="bb-drop"
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files[0];
          if (f?.type.startsWith("image/")) identify(f);
        }}
        style={{ borderColor: dragging ? "#7CA7D8" : undefined }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6D9BD3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
          <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
          <circle cx="12" cy="13" r="3.5" />
        </svg>
        <span style={{ fontSize: 13.5, fontWeight: 600, color: "#5D6B85" }}>Drop a cover photo or click to upload…</span>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          style={{ display: "none" }}
          onChange={(e) => { const f = e.target.files?.[0]; if (f) identify(f); }}
        />
      </label>

      {preview && (
        <div style={{ marginTop: 12, height: 140, borderRadius: 14, overflow: "hidden" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Cover preview" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
        </div>
      )}
      {loading && <p className="bb-note" style={{ marginTop: 12 }}>Identifying your book…</p>}
      {error && <p className="bb-note" style={{ marginTop: 12 }}>{error}</p>}
      <div className="bb-results">
        {results.map((r) => (
          <ResultRow
            key={r.google_id}
            r={r}
            onAdd={() => handleAdd(r.google_id)}
            adding={adding === r.google_id}
            added={added.has(r.google_id)}
          />
        ))}
      </div>
    </div>
  );
}

export function AddBookModal({
  onClose,
  onAdded,
  initialTab = "search",
}: {
  onClose: () => void;
  onAdded: (entry: ShelfEntry) => void;
  initialTab?: Tab;
}) {
  const [tab, setTab] = useState<Tab>(initialTab);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const addByGoogleId = async (googleId: string, manual?: { title: string; authors: string[] }) => {
    const entry = await api.post<ShelfEntry>("/shelf", manual ? { google_id: googleId, manual } : { google_id: googleId });
    onAdded(entry);
  };

  return (
    <div className="bb-modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bb-card bb-modal" role="dialog" aria-modal="true" aria-label="Add a book">
        <div className="bb-modal-head">
          <span className="bb-h2">Add a book to your shelf</span>
          <button className="bb-modal-close" onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="bb-modes bb-modal-tabs">
          {(["search", "manual", "photo"] as Tab[]).map((t) => (
            <button key={t} className={`bb-mode${tab === t ? " on" : ""}`} onClick={() => setTab(t)}>
              {t === "search" ? "Search" : t === "manual" ? "Manual" : "Photo ID"}
            </button>
          ))}
        </div>
        <ScrollBox className="bb-modal-body">
          {tab === "search" && <SearchTab onAdd={addByGoogleId} />}
          {tab === "manual" && <ManualTab onAdd={addByGoogleId} />}
          {tab === "photo" && <PhotoTab onAdd={addByGoogleId} />}
        </ScrollBox>
      </div>
    </div>
  );
}
