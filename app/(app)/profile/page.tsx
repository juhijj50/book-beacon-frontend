import Link from "next/link";

export default function ProfilePage() {
  return (
    <main className="bb-shelf-main" style={{ overflow: "visible", height: "auto" }}>
      <div className="bb-card bb-soon bb-reveal" style={{ animationDelay: "40ms" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/uploads/searchbar.png" alt="A small stack of watercolour books with wildflowers" />
        <span className="bb-badge">COMING SOON</span>
        <h1 className="bb-h1" style={{ marginTop: 18, fontSize: "clamp(28px, 3.6vw, 44px)", maxWidth: "18ch" }}>
          Your profile is still being written.
        </h1>
        <p style={{ margin: "14px 0 0", maxWidth: "46ch", fontSize: 14.5, fontWeight: 500, lineHeight: 1.7, color: "#75839D" }}>
          This corner of the library is reserved for you — reading goals, favourite genres, and a portrait of your reading year will bloom here soon.
        </p>
        <Link href="/dashboard" className="bb-btn" style={{ marginTop: 30 }}>Back to your books</Link>
      </div>
    </main>
  );
}
