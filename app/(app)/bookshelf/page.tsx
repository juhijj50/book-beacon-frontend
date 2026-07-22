"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { AddBookModal } from "@/components/books/AddBookModal";
import { api } from "@/lib/api";
import { chipInk, coverGradient, type ShelfEntry, type Status } from "@/lib/books";

type TabId = "all" | "toread" | "reading" | "read";

const TABS: { id: TabId; label: string; status: Status | null }[] = [
  { id: "all", label: "All Books", status: null },
  { id: "toread", label: "To Be Read", status: "to_read" },
  { id: "reading", label: "Currently Reading", status: "reading" },
  { id: "read", label: "Read", status: "finished" },
];

export default function BookshelfPage() {
  const [entries, setEntries] = useState<ShelfEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabId>("all");
  const [sort, setSort] = useState<"recent" | "title" | "author">("recent");
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("all");
  const [showAddModal, setShowAddModal] = useState(false);

  const loadShelf = () => {
    api
      .get<ShelfEntry[]>("/shelf")
      .then(setEntries)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadShelf(); }, []);

  const counts = useMemo(
    () => ({
      all: entries.length,
      toread: entries.filter((e) => e.status === "to_read").length,
      reading: entries.filter((e) => e.status === "reading").length,
      read: entries.filter((e) => e.status === "finished").length,
    }),
    [entries],
  );

  const genres = useMemo(() => {
    const set = new Set<string>();
    entries.forEach((e) => e.book.categories.forEach((c) => set.add(c)));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [entries]);

  const shown = useMemo(() => {
    const status = TABS.find((t) => t.id === tab)?.status ?? null;
    const needle = query.trim().toLowerCase();
    let list = entries.filter((e) => {
      if (status && e.status !== status) return false;
      if (genre !== "all" && !e.book.categories.includes(genre)) return false;
      if (needle && !e.book.title.toLowerCase().includes(needle) && !e.book.authors.some((a) => a.toLowerCase().includes(needle))) return false;
      return true;
    });
    if (sort === "title") list = [...list].sort((x, y) => x.book.title.localeCompare(y.book.title));
    if (sort === "author") list = [...list].sort((x, y) => (x.book.authors[0] || "").localeCompare(y.book.authors[0] || ""));
    return list;
  }, [entries, tab, sort, query, genre]);

  return (
    <main className="bb-shelf-main">
      <div
        className="bb-card bb-shelf-head bb-reveal"
        style={{ backgroundImage: "url(/uploads/bookshelf-header.png)" }}
      >
        <span className="bb-shelf-head-veil" />
        <div className="bb-head-row">
          <div>
            <h1 className="bb-h1">My Bookshelf</h1>
            <p className="bb-sub">All the worlds you’ve collected.</p>
          </div>
        </div>
        <div className="bb-filter-row">
          <div className="bb-search-field" style={{ flex: "1 1 220px" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8794AC" strokeWidth="2.2" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              className="bb-input with-icon"
              type="text"
              placeholder="Filter your shelf by title or author…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          {genres.length > 0 && (
            <select className="bb-select" value={genre} onChange={(e) => setGenre(e.target.value)}>
              <option value="all">All genres</option>
              {genres.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          )}
          <select className="bb-select" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
            <option value="recent">Recently added</option>
            <option value="title">Title A–Z</option>
            <option value="author">Author A–Z</option>
          </select>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
          <div className="bb-tabs">
            {TABS.map((t) => (
              <button key={t.id} className={`bb-tab${tab === t.id ? " on" : ""}`} onClick={() => setTab(t.id)}>
                {t.label} ({counts[t.id]})
              </button>
            ))}
          </div>
          <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: "0.18em", color: "#9AA6BC" }}>
            {shown.length} SHOWN · {sort === "recent" ? "RECENTLY ADDED" : sort === "title" ? "BY TITLE" : "BY AUTHOR"}
          </span>
        </div>
      </div>

      <div className="bb-shelf-scroll">
        {loading ? (
          <p className="bb-note">Scanning the shelf…</p>
        ) : (
          <div className="bb-grid">
            {shown.map((entry, i) => {
              const gradient = coverGradient(entry.book.title);
              return (
                <div key={entry.id} className="bb-book bb-reveal" style={{ animationDelay: `${Math.min(i * 45, 380)}ms` }}>
                  <div className="bb-cover" style={{ background: entry.book.thumbnail ? undefined : gradient.cover }}>
                    {entry.book.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={entry.book.thumbnail} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
                    ) : (
                      <>
                        <span className="spineglow" />
                        <span className="frame" style={{ border: `1px solid ${gradient.frame}` }} />
                        <span className="ctext" style={{ color: gradient.ink }}>
                          <span className="ctitle" style={{ fontSize: entry.book.title.length > 24 ? 15 : 18 }}>{entry.book.title}</span>
                          <span className="cauthor">{(entry.book.authors[0] || "").toUpperCase()}</span>
                        </span>
                      </>
                    )}
                    <span className="pip" style={{ color: chipInk(entry.status) }}>{entry.status.replace("_", " ").toUpperCase()}</span>
                  </div>
                  <div className="bb-book-foot">
                    <span style={{ minWidth: 0 }}>
                      <span className="t">{entry.book.title}</span>
                      <span className="p">{entry.book.page_count ? `${entry.book.page_count} pages` : entry.book.authors.join(", ")}</span>
                    </span>
                    <Link href={`/book/${entry.id}`} className="bb-view">View Info</Link>
                  </div>
                </div>
              );
            })}

            <button className="bb-add-card" onClick={() => setShowAddModal(true)}>
              <span className="plus">+</span>
              <span className="lbl">Add to the shelf</span>
            </button>
          </div>
        )}
      </div>

      {showAddModal && (
        <AddBookModal
          onClose={() => setShowAddModal(false)}
          onAdded={() => {
            setShowAddModal(false);
            loadShelf();
          }}
        />
      )}
    </main>
  );
}
