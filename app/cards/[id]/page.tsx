import Link from "next/link";
import { notFound } from "next/navigation";
import { CardImage } from "@/components/card-image";
import { GradeLadder } from "@/components/grade-ladder";
import { PriceStack } from "@/components/price-stack";
import { getCard, getLocalSnapshot, getSet } from "@/lib/catalog";

export const revalidate = 60;

export function generateStaticParams() {
  return getLocalSnapshot().cards.map((card) => ({ id: card.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const card = await getCard(id);
  return { title: card ? `${card.name} ${card.number ?? ""}` : "Card" };
}

export default async function CardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const card = await getCard(id);
  if (!card) notFound();
  const set = await getSet(card.setSlug);
  const tcgFallback = `https://tcgplayer-cdn.tcgplayer.com/product/${card.tcgplayerId}_in_1000x1000.jpg`;

  return (
    <div className="page-stack">
      <p className="crumb">
        <Link href="/">Home</Link>
        <span>/</span>
        {set ? <Link href={`/sets/${set.slug}`}>{set.name}</Link> : null}
      </p>

      <section className="detail-hero">
        <div className="detail-art">
          <CardImage
            src={card.image.high}
            fallback={tcgFallback}
            alt={`${card.name} ${card.number ?? ""}`}
          />
        </div>
        <div className="detail-copy">
          <p className="eyebrow">
            {set?.name} · {card.number} · {card.rarity}
          </p>
          <h1>{card.name}</h1>
          <PriceStack raw={card.prices.raw} psa10={card.prices.psa10} bgsBlack={card.prices.bgsBlack} />
        </div>
      </section>

      <GradeLadder grades={card.grades} />
    </div>
  );
}
