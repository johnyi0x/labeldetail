import Link from "next/link";
import { CardCell } from "@/components/card-cell";
import { getFeaturedCards, getSets, getSnapshot } from "@/lib/catalog";
import { formatDate } from "@/lib/format";

export const revalidate = 60;

export default async function HomePage() {
  const sets = await getSets();
  const featured = await getFeaturedCards(8);
  const snapshot = await getSnapshot();

  return (
    <div className="page-stack">
      <section className="hero">
        <p className="eyebrow">Graded card market</p>
        <h1>See the hit before the pack is even open.</h1>
        <p>
          LabelDetail tracks chase cards by set and shows raw, PSA 10, and BGS Black Label
          prices on every cell. Built for collectors who want the number, not a guess.
        </p>
        <p className="hero-meta">Snapshot {formatDate(snapshot.generatedAt)}</p>
      </section>

      <section>
        <div className="section-head">
          <h2>Sets</h2>
          <p>Start with the packs you open most.</p>
        </div>
        <div className="set-grid">
          {sets.map((set) => (
            <Link key={set.slug} href={`/sets/${set.slug}`} className="set-tile">
              <span>{set.code}</span>
              <strong>{set.name}</strong>
              <small>
                {set.cardCount} chase cards · {set.series}
              </small>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="section-head">
          <h2>Highest raw hits</h2>
          <p>Current chase cards ranked by LabelDetail raw price.</p>
        </div>
        <div className="card-grid">
          {featured.map((card) => (
            <CardCell key={card.id} card={card} />
          ))}
        </div>
      </section>
    </div>
  );
}
