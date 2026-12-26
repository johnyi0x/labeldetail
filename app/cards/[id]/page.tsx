import Link from "next/link";
import { notFound } from "next/navigation";
import { CardImage } from "@/components/card-image";
import { PriceStack } from "@/components/price-stack";
import { getCard, getLocalSnapshot, getSet } from "@/lib/catalog";
import { formatDate, formatUsd } from "@/lib/format";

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

  const gradeOrder = [...card.grades].sort((a, b) => {
    if (a.grader !== b.grader) return a.grader.localeCompare(b.grader);
    return String(b.grade).localeCompare(String(a.grade), undefined, { numeric: true });
  });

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
          <div className="source-grid">
            <div>
              <span>TCGplayer market</span>
              <strong>{formatUsd(card.sources.tcgplayerMarket)}</strong>
            </div>
            <div>
              <span>Raw sold median</span>
              <strong>{formatUsd(card.sources.soldRawMedian)}</strong>
            </div>
            <div>
              <span>PSA 10 sales</span>
              <strong>{card.sources.psa10Sales ?? "—"}</strong>
            </div>
            <div>
              <span>PSA pop / PSA 10</span>
              <strong>
                {card.population?.psa_total ?? "—"} / {card.population?.psa_10 ?? "—"}
              </strong>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="section-head">
          <h2>Grade ladder</h2>
          <p>Completed-sale medians by grading company. Missing grades have no recent sales.</p>
        </div>
        <div className="grade-table-wrap">
          <table className="grade-table">
            <thead>
              <tr>
                <th>Grade</th>
                <th>Median</th>
                <th>Sales</th>
                <th>Window</th>
                <th>Last sale</th>
              </tr>
            </thead>
            <tbody>
              {gradeOrder.map((row) => (
                <tr key={`${row.grader}-${row.grade}`}>
                  <td>
                    {row.grader} {row.grade}
                  </td>
                  <td>{formatUsd(row.median)}</td>
                  <td>{row.sales ?? "—"}</td>
                  <td>{row.windowDays ? `${row.windowDays}d` : "—"}</td>
                  <td>
                    {row.newestSale
                      ? `${formatUsd(row.newestSale.usd)} · ${formatDate(row.newestSale.date)}`
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
