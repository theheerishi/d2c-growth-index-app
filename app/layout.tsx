import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "D2C Growth Index · Marketing intelligence for Indian D2C brands",
  description: "Look up any Indian D2C brand: live Meta and Google ads, funding, filed ad spend and an AI teardown.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600&display=swap" rel="stylesheet" />
      </head>
      <body>
        <div className="w">
          <div className="mast">
            <Link href="/"><b>D2C Growth Index</b></Link>
            <nav>
              <Link href="/">Search</Link>
              <a href="https://theheerishi.github.io/d2c-growth-index/" target="_blank" rel="noopener">Index Vol. 01</a>
            </nav>
          </div>
          {children}
          <footer className="foot">
            <span>D2C Growth Index · Data: Meta Ad Library, Google Ads Transparency Center, public filings and press</span>
            <span>Ad counts show effort, not spend. Spend comes from filings where reported.</span>
          </footer>
        </div>
      </body>
    </html>
  );
}
