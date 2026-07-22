export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bb-auth">
      <div className="bb-auth-bg" />
      <div className="bb-auth-veil" />
      <a href="/login" className="bb-auth-brand">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/uploads/logo.png" alt="Book Beacon" />
      </a>
      {children}
    </div>
  );
}
