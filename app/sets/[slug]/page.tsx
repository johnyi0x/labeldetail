import Link from "next/link";
import { notFound } from "next/navigation";
import { CardCell } from "@/components/card-cell";
import { getCardsBySet, getLocalSnapshot, getSet } from "@/lib/catalog";

export const revalidate = 60;

export function generateStaticParams() {
  return getLocalSnapshot().sets.map((set) => ({ slug: set.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const set = await getSet(slug);
  return { title: set ? `${set.name} chase cards` : "Set" };
}

export default async function SetPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const set = await getSet(slug);
  if (!set) notFound();

  const cards = await getCardsBySet(slug);

  return (
    <div className="page-stack">
      <section className="set-hero">
        <p className="eyebrow">
          {set.series} · {set.code}
        </p>
        <h1>{set.name}</h1>
        <p>
          {cards.length} chase cards. Each cell shows LabelDetail raw, PSA 10, and BGS Black
          Label so the set can be compared at a glance.
        </p>
        <p className="hero-actions">
          <Link href={`/sets/${set.slug}/board`}>Open screenshot board</Link>
        </p>
      </section>
      <div className="card-grid capture-grid">
        {cards.map((card) => (
          <CardCell key={card.id} card={card} />
        ))}
      </div>
    </div>
  );
}
