"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { useAuth } from "@/lib/auth-context";

const NAV = [
  {
    href: "/dashboard",
    label: "Home",
    icon: (
      <>
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V21h14V9.5" />
      </>
    ),
  },
  {
    href: "/bookshelf",
    label: "Bookshelf",
    icon: (
      <>
        <path d="M4 4h5v16H4z" />
        <path d="M9 4h5v16H9z" />
        <path d="m16 5 4 1-3.5 15L13 20z" />
      </>
    ),
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const initial = (user?.name || "Reader").charAt(0).toUpperCase();

  return (
    <aside className="bb-side">
      <div className="bb-side-inner">
        <Link href="/dashboard" className="bb-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/uploads/logo.png" alt="Book Beacon" />
          <span style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
            <span className="bb-brand-name">Book Beacon</span>
            <span className="bb-brand-tag">EVERY STORY FINDS ITS LIGHT</span>
          </span>
        </Link>

        <nav className="bb-nav">
          {NAV.map((n) => {
            const active = pathname === n.href;
            return (
              <Link key={n.href} href={n.href} className={active ? "on" : ""}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke={active ? "#6D9BD3" : "currentColor"} strokeWidth={active ? 2.2 : 2} strokeLinecap="round" strokeLinejoin="round">
                  {n.icon}
                </svg>
                {n.label}
              </Link>
            );
          })}
          <Link href="/profile" className={pathname === "/profile" ? "on" : ""}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c1.5-4 5-5.5 8-5.5s6.5 1.5 8 5.5" />
            </svg>
            Profile
            <span className="soon">SOON</span>
          </Link>
        </nav>

        <div className="bb-user">
          <span className="avatar">{initial}</span>
          <span className="who">
            <b>{user?.name || "Reader"}</b>
            <span>23-day streak</span>
          </span>
          <button
            type="button"
            className="logout"
            title="Log out"
            onClick={() => {
              logout();
              router.replace("/login");
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <path d="m16 17 5-5-5-5" />
              <path d="M21 12H9" />
            </svg>
          </button>
        </div>
      </div>
    </aside>
  );
}
