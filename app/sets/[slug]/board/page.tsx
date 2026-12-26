import { notFound } from "next/navigation";
import { CaptureMode } from "@/components/capture-mode";
import { CardCell } from "@/components/card-cell";
import { getCardsBySet, getLocalSnapshot, getSet, getSnapshot } from "@/lib/catalog";
import { formatDate } from "@/lib/format";

export const revalidate = 60;

export function generateStaticParams() {
  return getLocalSnapshot().sets.map((set) => ({ slug: set.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const set = await getSet(slug);
  return { title: set ? `${set.name} screenshot board` : "Board" };
}

export default async function SetBoardPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const set = await getSet(slug);
  if (!set) notFound();

  const cards = await getCardsBySet(slug);
  const snapshot = await getSnapshot();

  return (
    <div className="capture-board">
      <CaptureMode />
      <header className="capture-board-head">
        <p className="eyebrow">LabelDetail · {set.code}</p>
        <h1>{set.name} hits</h1>
        <p>
          Raw · PSA 10 · BGS Black Label · {formatDate(snapshot.generatedAt)}
        </p>
      </header>
      <div className="card-grid capture-grid">
        {cards.map((card) => (
          <CardCell key={card.id} card={card} />
        ))}
      </div>
    </div>
  );
}
