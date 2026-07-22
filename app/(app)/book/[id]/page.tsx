"use client";

import Link from "next/link";
import { use, useEffect, useRef, useState } from "react";

import { api } from "@/lib/api";
import { statusLabel, type ShelfEntry, type Status, type VaultEntry, type VaultEntryType } from "@/lib/books";

const TAG_COLORS = [
  { bg: "#DCE9F8", ink: "#4A73A8" },
  { bg: "#F3DFDF", ink: "#B06A6A" },
  { bg: "#E6E1F2", ink: "#7A6FA8" },
  { bg: "#F6E8CE", ink: "#A97F3C" },
  { bg: "#E3EDDA", ink: "#64825A" },
];

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" }).toUpperCase();
}

function parseWordEntry(content: string): { word: string; def: string } {
  const i = content.indexOf(": ");
  if (i === -1) return { word: content, def: "" };
  return { word: content.slice(0, i), def: content.slice(i + 2) };
}

export default function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);

  const [entry, setEntry] = useState<ShelfEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [changingStatus, setChangingStatus] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);

  const [quotes, setQuotes] = useState<VaultEntry[]>([]);
  const [notes, setNotes] = useState<VaultEntry[]>([]);
  const [words, setWords] = useState<VaultEntry[]>([]);

  const quoteRef = useRef<HTMLInputElement>(null);
  const noteRef = useRef<HTMLInputElement>(null);
  const wordRef = useRef<HTMLInputElement>(null);
  const defRef = useRef<HTMLInputElement>(null);

  const loadEntry = () => {
    api
      .get<ShelfEntry>(`/shelf/${id}`)
      .then((e) => { setEntry(e); setRating(e.rating || 0); })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  const loadVault = (bookId: string) => {
    api
      .get<VaultEntry[]>(`/vault?book_id=${bookId}`)
      .then((all) => {
        setQuotes(all.filter((v) => v.entry_type === "quote"));
        setNotes(all.filter((v) => v.entry_type === "note"));
        setWords(all.filter((v) => v.entry_type === "word"));
      })
      .catch(() => {});
  };

  useEffect(() => { loadEntry(); }, [id]);
  useEffect(() => { if (entry) loadVault(entry.book.id); }, [entry?.book.id]);

  async function changeStatus(status: Status) {
    if (!entry) return;
    setChangingStatus(true);
    try {
      const updated = await api.patch<ShelfEntry>(`/shelf/${id}`, { status });
      setEntry(updated);
    } finally {
      setChangingStatus(false);
    }
  }

  async function rate(n: number) {
    if (!entry) return;
    setRating(n);
    const updated = await api.patch<ShelfEntry>(`/shelf/${id}`, { rating: n });
    setEntry(updated);
  }

  async function addVaultEntry(entry_type: VaultEntryType, content: string) {
    if (!entry || !content.trim()) return;
    const created = await api.post<VaultEntry>("/vault", { book_id: entry.book.id, entry_type, content: content.trim() });
    if (entry_type === "quote") setQuotes((q) => [created, ...q]);
    if (entry_type === "note") setNotes((n) => [created, ...n]);
    if (entry_type === "word") setWords((w) => [created, ...w]);
  }

  async function removeVaultEntry(entryId: string, entry_type: VaultEntryType) {
    await api.del(`/vault/${entryId}`);
    if (entry_type === "quote") setQuotes((q) => q.filter((v) => v.id !== entryId));
    if (entry_type === "note") setNotes((n) => n.filter((v) => v.id !== entryId));
    if (entry_type === "word") setWords((w) => w.filter((v) => v.id !== entryId));
  }

  if (loading) {
    return (
      <main className="bb-shelf-main" style={{ overflow: "visible", height: "auto" }}>
        <p className="bb-note">Fetching your book…</p>
      </main>
    );
  }

  if (!entry) {
    return (
      <main className="bb-shelf-main" style={{ overflow: "visible", height: "auto" }}>
        <Link href="/bookshelf" className="bb-topline bb-reveal">← Back to Bookshelf</Link>
        <p className="bb-note" style={{ marginTop: 14 }}>Couldn’t find that book on your shelf.</p>
      </main>
    );
  }

  const { book } = entry;
  const tags = book.categories.length > 0 ? book.categories.slice(0, 3) : ["BOOK"];
  const publishedYear = book.published_date?.slice(0, 4);
  const avg = book.average_rating;
  const displayRating = hoverRating || rating;

  return (
    <main className="bb-shelf-main" style={{ overflow: "visible", height: "auto" }}>
      <Link href="/bookshelf" className="bb-topline bb-reveal">← Back to Bookshelf</Link>

      <div className="bb-hero">
        <div className="bb-hero-cover bb-reveal" style={{ animationDelay: "40ms" }}>
          <div className="bb-card inner">
            <div className="bb-bigcover">
              {book.thumbnail ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={book.thumbnail} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
              ) : (
                <>
                  <span style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 8, background: "linear-gradient(90deg, rgba(0,0,0,0.22), transparent)" }} />
                  <span style={{ position: "absolute", inset: 10, border: "1px solid rgba(242,246,252,0.4)", borderRadius: 10 }} />
                  <span style={{ position: "absolute", inset: 0, padding: "24px 22px", display: "flex", flexDirection: "column", color: "#F2F6FC" }}>
                    <span style={{ fontSize: 8.5, fontWeight: 800, letterSpacing: "0.22em", opacity: 0.75 }}>A BOOK</span>
                    <span style={{ marginTop: "auto", fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 26, lineHeight: 1.14 }}>{book.title}</span>
                    <span style={{ marginTop: 12, paddingTop: 10, borderTop: "1px solid rgba(242,246,252,0.35)", fontSize: 9, fontWeight: 700, letterSpacing: "0.2em", opacity: 0.85 }}>{book.authors.join(", ").toUpperCase()}</span>
                  </span>
                </>
              )}
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
              <span className="bb-live" style={{ background: "#7CA7D8" }} />
              <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: "0.18em", color: "#4A73A8" }}>
                {statusLabel(entry.status)}{entry.status === "finished" ? " · ON THE READ SHELF" : ""}
              </span>
            </div>
          </div>
        </div>

        <div className="bb-hero-details bb-reveal" style={{ animationDelay: "90ms" }}>
          <div className="bb-card inner">
            <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
              {tags.map((t, i) => {
                const c = TAG_COLORS[i % TAG_COLORS.length];
                return <span key={t} className="bb-tag" style={{ background: c.bg, color: c.ink }}>{t.toUpperCase()}</span>;
              })}
            </div>
            <h1 className="bb-h1" style={{ marginTop: 16, fontSize: "clamp(28px, 3.4vw, 42px)" }}>{book.title}</h1>
            <p style={{ margin: "8px 0 0", fontSize: 14, fontWeight: 600, color: "#75839D" }}>by {book.authors.join(", ") || "Unknown author"}</p>
            {book.description && (
              <p style={{ margin: "18px 0 0", maxWidth: "62ch", fontSize: 14.5, fontWeight: 500, lineHeight: 1.75, color: "#5D6B85" }}>
                {book.description}
              </p>
            )}
            <div className="bb-meta-row">
              {publishedYear && <span><b>{publishedYear}</b><span>PUBLISHED</span></span>}
              {book.page_count && <span><b>{book.page_count}</b><span>PAGES</span></span>}
              <span><b>{formatDate(entry.added_at)}</b><span>ADDED</span></span>
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 22 }}>
              {entry.status !== "finished" ? (
                <button className="bb-btn" disabled={changingStatus} onClick={() => changeStatus("finished")}>Mark as Read</button>
              ) : (
                <button className="bb-btn" disabled={changingStatus} onClick={() => changeStatus("reading")}>Move back to Reading</button>
              )}
              <select
                className="bb-select"
                value={entry.status}
                disabled={changingStatus}
                onChange={(e) => changeStatus(e.target.value as Status)}
              >
                <option value="to_read">To Be Read</option>
                <option value="reading">Reading</option>
                <option value="finished">Read</option>
              </select>
            </div>
          </div>
        </div>

        <div className="bb-hero-rate bb-reveal" style={{ animationDelay: "140ms" }}>
          <div className="bb-card inner">
            <span className="bb-kicker" style={{ letterSpacing: "0.2em" }}>COMMUNITY AVERAGE</span>
            {avg && book.ratings_count > 0 ? (
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 6 }}>
                <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 44, lineHeight: 1, color: "#37435C" }}>{avg.toFixed(1)}</span>
                <span style={{ display: "flex", gap: 2 }}>
                  {[1, 2, 3, 4, 5].map((i) => (
                    <span key={i} style={{ fontSize: 17, lineHeight: 1, color: i <= Math.round(avg) ? "#F0B95E" : "#E5DAC3" }}>★</span>
                  ))}
                </span>
              </div>
            ) : (
              <p style={{ margin: "10px 0 0", fontSize: 13, fontWeight: 600, color: "#9AA6BC" }}>No ratings yet — be the first.</p>
            )}
            {book.ratings_count > 0 && (
              <p style={{ margin: "6px 0 0", fontSize: 10.5, fontWeight: 700, color: "#9AA6BC" }}>
                From {book.ratings_count} reader{book.ratings_count !== 1 ? "s" : ""}
              </p>
            )}
            <div style={{ borderTop: "1px solid rgba(126,150,190,0.22)", marginTop: 16, paddingTop: 16 }}>
              <span className="bb-kicker" style={{ letterSpacing: "0.2em" }}>RATE THIS BOOK</span>
              <div style={{ display: "flex", gap: 2, marginTop: 8 }} onMouseLeave={() => setHoverRating(0)}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <button
                    key={i}
                    className="bb-star"
                    title="Rate"
                    style={{ color: i <= displayRating ? "#F0B95E" : "#D8DEE9" }}
                    onMouseEnter={() => setHoverRating(i)}
                    onClick={() => rate(i)}
                  >★</button>
                ))}
              </div>
              <span style={{ display: "block", marginTop: 8, fontSize: 10.5, fontWeight: 700, color: "#9AA6BC" }}>
                {rating ? `You rated it ${rating} of 5 — saved to your shelf.` : "Tap a star to rate."}
              </span>
            </div>
            <span className="bb-rate-flower">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/uploads/searchbar-square.png" alt="" />
            </span>
          </div>
        </div>
      </div>

      <div className="bb-vault">
        <div className="bb-card bb-vault-card bb-reveal" style={{ animationDelay: "60ms" }}>
          <div className="bb-vault-head">
            <span className="bb-vault-ic" style={{ background: "#DCE9F8", fontFamily: "var(--font-serif)", fontSize: 19, color: "#4A73A8" }}>“</span>
            <span className="bb-vault-title">MY QUOTES</span>
            <span className="bb-vault-count" style={{ background: "rgba(220,233,248,0.8)", color: "#4A73A8" }}>{quotes.length}</span>
          </div>
          {quotes.map((q) => (
            <div key={q.id} className="bb-entry" style={{ borderLeft: "3px solid #A8C6E8" }}>
              <p style={{ fontFamily: "var(--font-serif)", fontStyle: "italic", fontSize: 15, lineHeight: 1.55, color: "#46536D" }}>“{q.content}”</p>
              <span className="m">
                {formatDate(q.created_at)}{q.page_number ? ` · P. ${q.page_number}` : ""}
                {" · "}
                <button onClick={() => removeVaultEntry(q.id, "quote")} style={{ background: "none", border: "none", padding: 0, font: "inherit", color: "inherit", cursor: "pointer", textDecoration: "underline" }}>remove</button>
              </span>
            </div>
          ))}
          <div style={{ display: "flex", gap: 8, marginTop: "auto" }}>
            <input ref={quoteRef} className="bb-mini-input" type="text" placeholder="Add a line you loved…"
              onKeyDown={(e) => { if (e.key === "Enter") { addVaultEntry("quote", quoteRef.current?.value || ""); if (quoteRef.current) quoteRef.current.value = ""; } }} />
            <button
              className="bb-mini-add"
              style={{ background: "linear-gradient(135deg, #8FB6E4, #6D9BD3)", boxShadow: "0 8px 18px rgba(109,155,211,0.4)" }}
              onClick={() => {
                addVaultEntry("quote", quoteRef.current?.value || "");
                if (quoteRef.current) quoteRef.current.value = "";
              }}
            >+ Add</button>
          </div>
        </div>

        <div className="bb-card bb-vault-card bb-reveal" style={{ animationDelay: "120ms" }}>
          <div className="bb-vault-head">
            <span className="bb-vault-ic" style={{ background: "#E3EDDA" }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#64825A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
              </svg>
            </span>
            <span className="bb-vault-title">MY NOTES</span>
            <span className="bb-vault-count" style={{ background: "rgba(227,237,218,0.85)", color: "#64825A" }}>{notes.length}</span>
          </div>
          {notes.map((n) => (
            <div key={n.id} className="bb-entry" style={{ borderLeft: "3px solid #BCD3A8" }}>
              <p style={{ fontSize: 13, fontWeight: 500, lineHeight: 1.65, color: "#5D6B85" }}>{n.content}</p>
              <span className="m">
                {formatDate(n.created_at)}{n.page_number ? ` · P. ${n.page_number}` : ""}
                {" · "}
                <button onClick={() => removeVaultEntry(n.id, "note")} style={{ background: "none", border: "none", padding: 0, font: "inherit", color: "inherit", cursor: "pointer", textDecoration: "underline" }}>remove</button>
              </span>
            </div>
          ))}
          <div style={{ display: "flex", gap: 8, marginTop: "auto" }}>
            <input ref={noteRef} className="bb-mini-input" type="text" placeholder="Add a thought…"
              onKeyDown={(e) => { if (e.key === "Enter") { addVaultEntry("note", noteRef.current?.value || ""); if (noteRef.current) noteRef.current.value = ""; } }} />
            <button
              className="bb-mini-add"
              style={{ background: "linear-gradient(135deg, #A9C594, #8CAD74)", boxShadow: "0 8px 18px rgba(140,173,116,0.4)" }}
              onClick={() => {
                addVaultEntry("note", noteRef.current?.value || "");
                if (noteRef.current) noteRef.current.value = "";
              }}
            >+ Add</button>
          </div>
        </div>

        <div className="bb-card bb-vault-card bb-reveal" style={{ animationDelay: "180ms" }}>
          <div className="bb-vault-head">
            <span className="bb-vault-ic" style={{ background: "#F6E8CE", fontFamily: "var(--font-serif)", fontStyle: "italic", fontSize: 15, color: "#A97F3C" }}>Aa</span>
            <span className="bb-vault-title">NEW WORDS</span>
            <span className="bb-vault-count" style={{ background: "rgba(246,232,206,0.9)", color: "#A97F3C" }}>{words.length}</span>
          </div>
          {words.map((w) => {
            const { word, def } = parseWordEntry(w.content);
            return (
              <div key={w.id} className="bb-entry" style={{ borderLeft: "3px solid #E8CFA0" }}>
                <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 16.5, color: "#37435C" }}>{word}</span>
                {def && <p style={{ margin: "5px 0 0", fontSize: 12.5, fontWeight: 500, lineHeight: 1.6, color: "#5D6B85" }}>{def}</p>}
                <span className="m">
                  {formatDate(w.created_at)}
                  {" · "}
                  <button onClick={() => removeVaultEntry(w.id, "word")} style={{ background: "none", border: "none", padding: 0, font: "inherit", color: "inherit", cursor: "pointer", textDecoration: "underline" }}>remove</button>
                </span>
              </div>
            );
          })}
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: "auto" }}>
            <input ref={wordRef} className="bb-mini-input" type="text" placeholder="New word…" />
            <div style={{ display: "flex", gap: 8 }}>
              <input ref={defRef} className="bb-mini-input" type="text" placeholder="What it means…"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    const w = wordRef.current?.value.trim();
                    const d = defRef.current?.value.trim();
                    if (!w) return;
                    addVaultEntry("word", d ? `${w}: ${d}` : w);
                    if (wordRef.current) wordRef.current.value = "";
                    if (defRef.current) defRef.current.value = "";
                  }
                }} />
              <button
                className="bb-mini-add"
                style={{ background: "linear-gradient(135deg, #E8C88F, #D9AE66)", boxShadow: "0 8px 18px rgba(217,174,102,0.4)" }}
                onClick={() => {
                  const w = wordRef.current?.value.trim();
                  const d = defRef.current?.value.trim();
                  if (!w) return;
                  addVaultEntry("word", d ? `${w}: ${d}` : w);
                  if (wordRef.current) wordRef.current.value = "";
                  if (defRef.current) defRef.current.value = "";
                }}
              >+ Add</button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
