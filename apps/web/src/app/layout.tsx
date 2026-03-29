import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Global Search Platform",
  description: "Launch one query across multiple markets and compare localized search results in a single workspace.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="app-frame">
          <header className="app-topbar">
            <div className="app-topbar-inner">
              <a className="app-wordmark" href="/">
                <span className="app-wordmark-mark">GS</span>
                <span>
                  <strong>Global Search Platform</strong>
                  <small>Multi-market launcher</small>
                </span>
              </a>

              <nav className="app-nav" aria-label="Primary navigation">
                <a className="app-nav-link" href="/">
                  Launcher
                </a>
                <a className="app-nav-link" href="/search">
                  Workspace
                </a>
                <a className="app-nav-link" href="/results/demo-session">
                  Preview results
                </a>
              </nav>
            </div>
          </header>

          {children}
        </div>
      </body>
    </html>
  );
}
