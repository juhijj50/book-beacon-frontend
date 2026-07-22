/** Shared book/shelf/vault types + small presentation helpers for the real backend data. */

export type Status = "to_read" | "reading" | "finished";

export type Book = {
  id: string;
  google_id: string;
  title: string;
  authors: string[];
  description?: string | null;
  thumbnail?: string | null;
  published_date?: string | null;
  page_count?: number | null;
  categories: string[];
  average_rating: number | null;
  ratings_count: number;
};

export type ShelfEntry = {
  id: string;
  status: Status;
  rating: number | null;
  added_at: string;
  started_at: string | null;
  finished_at: string | null;
  book: Book;
};

export type VaultEntryType = "word" | "quote" | "note";

export type VaultEntry = {
  id: string;
  entry_type: VaultEntryType;
  content: string;
  page_number: number | null;
  created_at: string;
  book: Book;
};

export function statusLabel(status: Status): string {
  if (status === "reading") return "READING";
  if (status === "to_read") return "TO BE READ";
  return "READ";
}

export function chipClass(status: Status): string {
  if (status === "reading") return "reading";
  if (status === "to_read") return "toread";
  return "read";
}

export function chipInk(status: Status): string {
  if (status === "reading") return "#4A73A8";
  if (status === "to_read") return "#A97F3C";
  return "#64825A";
}

/** Static decoration (art/label/copy) for the dashboard stat tiles — counts are computed from real shelf data. */
export const STATS_META = [
  { key: "total", label: "TOTAL BOOKS", cap: "Every world you own", bg: "/uploads/1.png", pos: "center 32%", ink: "#8794AC" },
  { key: "toread", label: "TO BE READ", cap: "Waiting in the pile", bg: "/uploads/2.png", pos: "center 40%", ink: "#A97F3C" },
  { key: "reading", label: "CURRENTLY READING", cap: "Bookmarks in motion", bg: "/uploads/3.png", pos: "center 45%", ink: "#4A73A8" },
  { key: "read", label: "READ", cap: "Stories that stayed", bg: "/uploads/4.png", pos: "center 55%", ink: "#64825A" },
] as const;

// --- deterministic cover fallback for books without a thumbnail ---

const COVER_PALETTE: { cover: string; ink: string; frame: string }[] = [
  { cover: "linear-gradient(160deg, #52709F, #364F79)", ink: "#F2F6FC", frame: "rgba(242,246,252,0.4)" },
  { cover: "linear-gradient(160deg, #9FC4CE, #7FA9B5)", ink: "#26424B", frame: "rgba(38,66,75,0.3)" },
  { cover: "linear-gradient(160deg, #E8B7B7, #D69A9A)", ink: "#5E3434", frame: "rgba(94,52,52,0.3)" },
  { cover: "linear-gradient(160deg, #B9C6EA, #9DACDC)", ink: "#333F63", frame: "rgba(51,63,99,0.3)" },
  { cover: "linear-gradient(160deg, #F4D9C0, #E8C09A)", ink: "#5C3D1E", frame: "rgba(92,61,30,0.28)" },
  { cover: "linear-gradient(160deg, #BFD3E8, #A2BDDA)", ink: "#33465E", frame: "rgba(51,70,94,0.3)" },
  { cover: "linear-gradient(160deg, #C9C2E4, #ADA3D2)", ink: "#3E3760", frame: "rgba(62,55,96,0.3)" },
  { cover: "linear-gradient(160deg, #BCE0D3, #9CCBB9)", ink: "#2F5248", frame: "rgba(47,82,72,0.3)" },
  { cover: "linear-gradient(160deg, #D7DEE8, #BFCBDB)", ink: "#414D60", frame: "rgba(65,77,96,0.3)" },
  { cover: "linear-gradient(160deg, #F2E5CB, #E2CFA6)", ink: "#4A4433", frame: "rgba(74,68,51,0.28)" },
  { cover: "linear-gradient(160deg, #6E927F, #557463)", ink: "#F0F6F0", frame: "rgba(240,246,240,0.38)" },
  { cover: "linear-gradient(160deg, #EFC9A0, #DFAE7E)", ink: "#5C3D1E", frame: "rgba(92,61,30,0.28)" },
  { cover: "linear-gradient(160deg, #C9D8B8, #AFC29A)", ink: "#45543A", frame: "rgba(69,84,58,0.3)" },
  { cover: "linear-gradient(160deg, #F6E7BC, #EAD494)", ink: "#5D4E22", frame: "rgba(93,78,34,0.28)" },
];

function hashStr(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Deterministic watercolor-gradient cover for books with no thumbnail. */
export function coverGradient(title: string): { cover: string; ink: string; frame: string } {
  return COVER_PALETTE[hashStr(title) % COVER_PALETTE.length];
}
