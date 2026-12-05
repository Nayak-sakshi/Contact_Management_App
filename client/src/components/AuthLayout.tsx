import type { ReactNode } from "react";
import Avatar from "./Avatar";

const SAMPLE = [
  { name: "Aarav Mehta", detail: "aarav@studio.io" },
  { name: "Lena Fischer", detail: "+49 151 2233 4455" },
  { name: "Maya Iyer", detail: "maya.iyer@mail.com" },
];

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth">
      <aside className="auth__showcase" aria-hidden>
        <div className="brand brand--lg">
          <span className="brand__mark">L</span>
          <span>Ledger</span>
        </div>
        <div className="auth__pitch">
          <h1>
            Every connection,
            <br />
            <em>beautifully kept.</em>
          </h1>
          <p>A private, secure address book. Search, sort and manage your people in one calm place.</p>
        </div>
        <div className="auth__stack">
          {SAMPLE.map((c, i) => (
            <div className="float-card" key={c.name} style={{ animationDelay: `${i * 0.9}s` }}>
              <Avatar name={c.name} size={40} />
              <div>
                <strong>{c.name}</strong>
                <span>{c.detail}</span>
              </div>
            </div>
          ))}
        </div>
        <p className="auth__foot">JWT-secured · Your contacts are visible only to you</p>
      </aside>

      <main className="auth__panel">{children}</main>
    </div>
  );
}
