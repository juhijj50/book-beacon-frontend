"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { Sidebar } from "@/components/layout/Sidebar";
import { useAuth } from "@/lib/auth-context";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) router.replace("/login");
  }, [isLoading, user, router]);

  if (isLoading || !user) {
    return (
      <div className="bb-app">
        <div className="bb-bg" />
        <div className="bb-bg-veil" />
        <div className="bb-loading">
          <div className="box">
            <span className="bb-spin" />
            <span>Opening the library…</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bb-app">
      <div className="bb-bg" />
      <div className="bb-bg-veil" />
      <div className="bb-shell">
        <Sidebar />
        {children}
      </div>
    </div>
  );
}
