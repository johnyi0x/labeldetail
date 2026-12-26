import Link from "next/link";
import { CardImage } from "@/components/card-image";
import { PriceStack } from "@/components/price-stack";
import type { CardRecord } from "@/lib/types";

export function CardCell({ card }: { card: CardRecord }) {
  const tcgFallback = `https://tcgplayer-cdn.tcgplayer.com/product/${card.tcgplayerId}_200w.jpg`;

  return (
    <Link href={`/cards/${card.id}`} className="card-cell">
      <div className="card-cell-art">
        <CardImage
          src={card.image.low}
          fallback={tcgFallback}
          alt={`${card.name} ${card.number ?? ""}`}
        />
      </div>
      <div className="card-cell-body">
        <h3>{card.name}</h3>
        <p className="card-cell-kicker">
          {card.number} · {card.rarity}
        </p>
        <PriceStack
          raw={card.prices.raw}
          psa10={card.prices.psa10}
          bgsBlack={card.prices.bgsBlack}
          compact
        />
      </div>
    </Link>
  );
}
