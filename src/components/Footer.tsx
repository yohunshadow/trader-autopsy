import Link from "next/link";
import { REPO_URL } from "@/lib/demo";

export default function Footer() {
  return (
    <footer>
      <div className="wrap foot">
        <div className="foot-brand">
          <Link href="/" className="wordmark"><i aria-hidden="true" />trader autopsy</Link>
          <p>Post-mortems for public trade calls, built on Centaur data.</p>
        </div>
        <nav className="foot-links" aria-label="Footer">
          <Link href="/#slab">Traders</Link>
          <Link href="/#method">Method</Link>
          {REPO_URL && <a href={REPO_URL} target="_blank" rel="noreferrer">Source code</a>}
          <a href="https://www.centaur.io" target="_blank" rel="noreferrer">Data by Centaur</a>
        </nav>
        <p className="foot-fine">Read-only. Calls and positions come from the Centaur API and link to the original posts. Not financial advice. Built for the Centaur Builder Challenge, Dec 2026.</p>
      </div>
    </footer>
  );
}
