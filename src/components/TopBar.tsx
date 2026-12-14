import Link from "next/link";
import { REPO_URL } from "@/lib/demo";

export default function TopBar() {
  return (
    <header className="wrap topbar">
      <Link href="/" className="wordmark"><i aria-hidden="true" />trader autopsy</Link>
      <nav className="toplinks" aria-label="Site">
        <Link href="/#slab" className="halo small ghost" data-magnet><span className="glow" aria-hidden="true" />Traders</Link>
        <Link href="/#method" className="halo small ghost" data-magnet><span className="glow" aria-hidden="true" />Method</Link>
        {REPO_URL && <a href={REPO_URL} className="halo small ghost" data-magnet target="_blank" rel="noreferrer"><span className="glow" aria-hidden="true" />Code</a>}
      </nav>
    </header>
  );
}
