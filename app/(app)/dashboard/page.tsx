"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { AddBookModal, SearchTab } from "@/components/books/AddBookModal";
import { ScrollBox } from "@/components/ui/ScrollBox";
import { api, wsUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { STATS_META, type ShelfEntry, type Status } from "@/lib/books";

type Msg = { id: number; role: "user" | "keeper" | "notice"; text: string };
type Mode = "type" | "photo";
type PhotoResult = { google_id: string; title: string; authors: string[]; thumbnail?: string | null };

let msgId = 0;

export default function DashboardPage() {
  const { user } = useAuth();
  const router = useRouter();

  const [entries, setEntries] = useState<ShelfEntry[]>([]);
  const [loadingShelf, setLoadingShelf] = useState(true);
  const [mode, setMode] = useState<Mode>("type");
  const [addModalTab, setAddModalTab] = useState<"search" | "manual" | "photo" | null>(null);

  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoStatus, setPhotoStatus] = useState<"idle" | "analyzing" | "done" | "error">("idle");
  const [photoResults, setPhotoResults] = useState<PhotoResult[]>([]);
  const [photoAdding, setPhotoAdding] = useState<string | null>(null);

  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [connected, setConnected] = useState(false);
  const [typing, setTyping] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  const msgsRef = useRef<HTMLDivElement>(null);

  const loadShelf = () => {
    api
      .get<ShelfEntry[]>("/shelf")
      .then(setEntries)
      .catch(() => {})
      .finally(() => setLoadingShelf(false));
  };

  useEffect(() => { loadShelf(); }, []);

  const stats = useMemo(() => {
    const counts: Record<"total" | Status, number> = {
      total: entries.length,
      to_read: entries.filter((e) => e.status === "to_read").length,
      reading: entries.filter((e) => e.status === "reading").length,
      finished: entries.filter((e) => e.status === "finished").length,
    };
    return STATS_META.map((s) => ({
      ...s,
      value: s.key === "total" ? counts.total : s.key === "toread" ? counts.to_read : s.key === "reading" ? counts.reading : counts.finished,
    }));
  }, [entries]);

  const continueReading = useMemo(() => entries.filter((e) => e.status === "reading").slice(0, 3), [entries]);
  const recentlyAdded = useMemo(() => entries.slice(0, 3), [entries]);
  const showContinue = continueReading.length > 0;
  const spotlightBooks = showContinue ? continueReading : recentlyAdded;

  const searchIdleContent =
    spotlightBooks.length > 0 ? (
      <div style={{ marginTop: 22, paddingTop: 18, borderTop: "1px solid rgba(126,150,190,0.18)" }}>
        <span className="bb-kicker" style={{ display: "block", marginBottom: 6 }}>
          {showContinue ? "CONTINUE READING" : "RECENTLY ADDED"}
        </span>
        <div className="bb-namelist">
          {spotlightBooks.map((e) => (
            <Link key={e.id} href={`/book/${e.id}`} className="bb-namelist-item">
              <span className="t">{e.book.title}</span>
              <span className="a">{e.book.authors[0] || ""}</span>
            </Link>
          ))}
        </div>
      </div>
    ) : null;

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  }, []);
  const today = useMemo(
    () => new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }).toUpperCase(),
    [],
  );

  useEffect(() => {
    if (msgsRef.current) msgsRef.current.scrollTop = msgsRef.current.scrollHeight;
  }, [msgs, typing]);

  // --- keeper chat over websocket ---
  useEffect(() => {
    const ws = new WebSocket(wsUrl("/ws/clerk"));
    wsRef.current = ws;

    ws.onopen = () => setConnected(true);
    ws.onclose = () => { setConnected(false); setTyping(false); };
    ws.onerror = () => { setConnected(false); setTyping(false); };

    ws.onmessage = (ev) => {
      let payload: { role: string; content: string };
      try { payload = JSON.parse(ev.data as string); } catch { return; }

      if (payload.role === "system") {
        if (payload.content === "typing") {
          setTyping(true);
        } else if (payload.content === "rate_limited") {
          setTyping(false);
          setMsgs((m) => [...m, { id: ++msgId, role: "notice", text: "The keeper is overwhelmed with requests. Please try again in a moment." }]);
        } else {
          setTyping(false);
          setMsgs((m) => [...m, { id: ++msgId, role: "notice", text: payload.content }]);
        }
        return;
      }
      if (payload.role === "keeper") {
        setTyping(false);
        setMsgs((m) => [...m, { id: ++msgId, role: "keeper", text: payload.content }]);
      }
    };

    return () => ws.close();
  }, []);

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addToShelf(googleId: string) {
    const entry = await api.post<ShelfEntry>("/shelf", { google_id: googleId });
    loadShelf();
    router.push(`/book/${entry.id}`);
  }

  function send(text: string) {
    const v = text.trim();
    if (!v || wsRef.current?.readyState !== WebSocket.OPEN) return;
    setMsgs((m) => [...m, { id: ++msgId, role: "user", text: v }]);
    wsRef.current.send(v);
  }

  async function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoPreview(URL.createObjectURL(file));
    setPhotoStatus("analyzing");
    setPhotoResults([]);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const data = await api.postMultipart<PhotoResult[]>("/search/identify", fd);
      setPhotoResults(data);
      setPhotoStatus(data.length > 0 ? "done" : "error");
    } catch {
      setPhotoStatus("error");
    }
  }

  async function addFromPhoto(googleId: string) {
    setPhotoAdding(googleId);
    try {
      const entry = await api.post<ShelfEntry>("/shelf", { google_id: googleId });
      router.push(`/book/${entry.id}`);
    } catch {
      setPhotoAdding(null);
    }
  }

  const prompts = ["Recommend a book", "Summarize my book", "Find quotes", "Reading tips"];

  return (
    <>
      <main className="bb-main">
        <div className="bb-card bb-greeting bb-reveal">
          <div>
            <h1 className="bb-h1">{greeting}, {user?.name?.toLowerCase() || "reader"}.</h1>
            <p className="bb-sub">Let’s make today a good reading day.</p>
          </div>
          <span className="bb-date">{today}</span>
        </div>

        <div className="bb-stats">
          {stats.map((s, i) => (
            <Link
              key={s.key}
              href="/bookshelf"
              className="bb-stat bb-reveal"
              style={{ backgroundImage: `url(${s.bg})`, backgroundPosition: s.pos, animationDelay: `${60 + i * 60}ms` }}
            >
              <span className="veil" />
              <span className="body">
                <span className="bb-kicker" style={{ color: s.ink }}>{s.label}</span>
                <span className="num">{loadingShelf ? "…" : s.value}</span>
                <span className="cap">{s.cap}</span>
              </span>
            </Link>
          ))}
        </div>

        <section className="bb-card bb-search bb-reveal" style={{ animationDelay: "120ms" }}>
          <div className="bb-search-inner" id="search">
            <span className="bb-kicker">THE CARD CATALOGUE</span>
            <h2 className="bb-h2" style={{ marginTop: 7 }}>Find your next book.</h2>

            <div className="bb-modes">
              <button className={`bb-mode${mode === "type" ? " on" : ""}`} onClick={() => setMode("type")}>Search by title</button>
              <button className={`bb-mode${mode === "photo" ? " on" : ""}`} onClick={() => setMode("photo")}>Search by photo</button>
            </div>

            <ScrollBox className="bb-search-scroll">
            {mode === "type" && <SearchTab onAdd={addToShelf} idleContent={searchIdleContent} />}

            {mode === "photo" && (
              <div>
                <label className="bb-drop">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6D9BD3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                    <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                    <circle cx="12" cy="13" r="3.5" />
                  </svg>
                  <span style={{ fontSize: 13.5, fontWeight: 600, color: "#5D6B85" }}>Upload a photo of the cover…</span>
                  <input type="file" accept="image/*" onChange={onPhoto} style={{ display: "none" }} />
                </label>
                {photoPreview && (
                  <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "11px 13px", borderRadius: 16, background: "rgba(255,255,255,0.72)", border: "1px solid rgba(255,255,255,0.9)" }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photoPreview} alt="" style={{ width: 46, height: 62, objectFit: "cover", borderRadius: 7, boxShadow: "0 4px 10px rgba(80,100,140,0.28)", flexShrink: 0 }} />
                      <span style={{ flex: 1, minWidth: 0 }}>
                        {photoStatus === "analyzing" && (
                          <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, fontWeight: 700, color: "#75839D" }}>
                            <span className="bb-live" style={{ background: "#7CA7D8" }} />
                            Identifying your book…
                          </span>
                        )}
                        {photoStatus === "done" && (
                          <span style={{ display: "block", fontSize: 12.5, fontWeight: 700, color: "#8794AC" }}>
                            {photoResults.length} match{photoResults.length !== 1 ? "es" : ""} found — pick one below
                          </span>
                        )}
                        {photoStatus === "error" && (
                          <span style={{ display: "block", fontSize: 12.5, fontWeight: 700, color: "#B06A6A" }}>
                            Couldn’t identify that cover — try Manual Entry instead.
                          </span>
                        )}
                      </span>
                    </div>
                    {photoResults.map((r) => (
                      <div key={r.google_id} className="bb-result" style={{ cursor: "default" }}>
                        {r.thumbnail ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img className="cov" src={r.thumbnail} alt="" style={{ objectFit: "cover" }} />
                        ) : (
                          <span className="cov" style={{ background: "linear-gradient(160deg, #D7DEE8, #BFCBDB)" }} />
                        )}
                        <span className="meta">
                          <b>{r.title}</b>
                          <span>{r.authors.join(", ")}</span>
                        </span>
                        <button
                          className="bb-btn"
                          style={{ padding: "8px 15px", fontSize: 11 }}
                          onClick={() => addFromPhoto(r.google_id)}
                          disabled={photoAdding === r.google_id}
                        >
                          {photoAdding === r.google_id ? "…" : "+ Add"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            </ScrollBox>

            <div className="bb-byhand">
              <span>or add one by hand</span>
              <button className="bb-btn-ghost" onClick={() => setAddModalTab("manual")}>
                <span style={{ fontSize: 16, lineHeight: 1 }}>+</span> Add Book
              </button>
            </div>
          </div>
          <div className="bb-flower">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/uploads/searchbar-square.png" alt="" />
          </div>
        </section>
      </main>

      <section className="bb-chat bb-reveal" style={{ animationDelay: "160ms" }}>
        <div className="bb-card bb-chat-inner">
          <div className="bb-chat-pad">
            <div className="bb-chat-head">
              <span className="bb-live" style={{ background: connected ? "#8FCB9B" : "#D8A2A2" }} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <span className="bb-kicker" style={{ display: "block" }}>AI READING ASSISTANT</span>
                <span className="bb-chat-title">The Keeper</span>
              </span>
              {msgs.length > 0 && (
                <button type="button" className="bb-chat-refresh" title="Start a new chat" onClick={() => setMsgs([])}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                    <path d="M21 3v6h-6" />
                  </svg>
                </button>
              )}
            </div>
            <div className="bb-msgs" ref={msgsRef}>
              {msgs.length === 0 && !typing && (
                <div className="bb-msg ai">Hi! I’m your reading companion. Ask me for recommendations, summaries, quotes, or a little encouragement.</div>
              )}
              {msgs.map((m) => (
                <div key={m.id} className={`bb-msg ${m.role === "user" ? "me" : "ai"}`} style={m.role === "notice" ? { fontStyle: "italic", opacity: 0.85 } : undefined}>
                  {m.text}
                </div>
              ))}
              {typing && <div className="bb-msg ai">…</div>}
            </div>
            <div className="bb-prompts">
              {prompts.map((p) => (
                <button key={p} className="bb-prompt" onClick={() => send(p)}>{p}</button>
              ))}
            </div>
            <div className="bb-chat-input">
              <input
                className="bb-input"
                type="text"
                placeholder={connected ? "Ask something…" : "Connecting…"}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    send(chatInput);
                    setChatInput("");
                  }
                }}
              />
              <button
                className="bb-send"
                title="Send"
                disabled={!connected || !chatInput.trim()}
                onClick={() => {
                  send(chatInput);
                  setChatInput("");
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 2 11 13" />
                  <path d="M22 2 15 22l-4-9-9-4z" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </section>

      {addModalTab && (
        <AddBookModal
          initialTab={addModalTab}
          onClose={() => setAddModalTab(null)}
          onAdded={(entry) => {
            setAddModalTab(null);
            loadShelf();
            router.push(`/book/${entry.id}`);
          }}
        />
      )}
    </>
  );
}
