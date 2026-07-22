# Book Beacon — frontend

> *Every story finds its light.*

A soft, pastel-watercolour reading companion — a reader's haven for the books
you own, mean to read, and can't stop thinking about. Next.js 15 (App Router)
+ React 19 + Tailwind v4, with a painted glassmorphism UI, wired end-to-end to
the [Book Beacon backend](../book-beacon-backend).

## Stack

- **Next.js 15** App Router with route groups — `(auth)` for the full-bleed
  login/register, `(app)` for the authed shell (sidebar + content).
- **React 19**, **TypeScript**, **Tailwind v4** (via `@tailwindcss/postcss`).
- **react-hook-form + zod** for auth forms.
- Auth is JWT-based through a tiny `fetch` client (`lib/api.ts`); all HTTP goes
  through Next's `/api/*` rewrite so the backend host is never hardcoded.
  WebSockets (the keeper chat) bypass the rewrite and connect directly via
  `NEXT_PUBLIC_WS_URL`.

## Getting started

```bash
npm install
cp .env.local.example .env.local   # point BACKEND_URL / NEXT_PUBLIC_WS_URL at your backend
npm run dev
```

Open http://localhost:3000. You'll need the [backend](../book-beacon-backend)
running (`uvicorn app.main:app --reload`, default `http://localhost:8000`).

### Preview without a backend

Set `NEXT_PUBLIC_DEMO=1` in `.env.local` to sign in as a demo reader
automatically, so you can browse the UI with no backend running. Any
email/password on the login screen will "work" in this mode.

## Routes

| Path            | Screen                                                     |
|-----------------|-------------------------------------------------------------|
| `/login`        | Members' entrance (glass card over painted sky)            |
| `/register`     | Open an account                                             |
| `/dashboard`    | Home — greeting, stat cards, add-a-book search, the keeper |
| `/bookshelf`    | The full shelf: search, genre filter, sort, status tabs, grid |
| `/book/[id]`    | Book info — cover, details, rating, quotes/notes/words vault |
| `/profile`      | Coming soon                                                  |

`/` permanently redirects to `/dashboard`.

## Notable UI behaviour

- **Adding books**: the dashboard's "Find your next book" box searches the
  catalog and adds straight to your shelf (title search or a cover photo via
  `POST /search/identify`); the shared `AddBookModal` (Search / Manual /
  Photo ID) is reused from the bookshelf's "+ Add" card.
- Before a search is run, the search box shows a "Continue Reading" or
  "Recently Added" name list instead of empty space; running a search replaces
  it with results and a close/refresh header.
- **The keeper** — an AI reading companion — connects over WebSocket
  (`/ws/clerk`) with real-time typing indicators and a "start a new chat"
  refresh button.
- The **sidebar** and **keeper chat** pin to the viewport on desktop; the
  bookshelf grid and search results scroll independently. Everything
  collapses to a single column under 980px.

## Project layout

```
app/
  layout.tsx            root: fonts (Lora + Figtree), <Providers>
  page.tsx               → redirect to /dashboard
  globals.css            the whole Book Beacon theme
  (auth)/                login + register (full-bleed shell)
  (app)/                 sidebar shell → dashboard, bookshelf, book/[id], profile
components/
  layout/Sidebar.tsx, Providers.tsx
  auth/LoginForm.tsx, RegisterForm.tsx
  books/AddBookModal.tsx  shared search/manual/photo add-to-shelf flow
  ui/ScrollBox.tsx        scroll region with floating up/down arrows
lib/
  api.ts                 fetch client + token store + wsUrl() helper
  auth-context.tsx        <AuthProvider> / useAuth (+ demo mode)
  books.ts                shared types (Book, ShelfEntry, VaultEntry) + helpers
public/uploads/          painted background, logo, cover art, stat cards
```
