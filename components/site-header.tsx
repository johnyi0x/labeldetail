import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { getSets } from "@/lib/catalog";

export async function SiteHeader() {
  const sets = await getSets();

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="brand">
          <span className="brand-mark">LD</span>
          <span>
            <strong>LabelDetail</strong>
            <small>labeldetail.com</small>
          </span>
        </Link>
        <nav className="set-nav" aria-label="Pokemon sets">
          {sets.map((set) => (
            <Link key={set.slug} href={`/sets/${set.slug}`}>
              {set.name}
            </Link>
          ))}
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
