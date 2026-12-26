import Link from "next/link";
import { SetMenu } from "@/components/set-menu";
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
        <SetMenu sets={sets} />
        <ThemeToggle />
      </div>
    </header>
  );
}
