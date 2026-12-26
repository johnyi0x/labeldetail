import { getSnapshot } from "@/lib/catalog";
import { formatDate } from "@/lib/format";

export async function SiteFooter() {
  const snapshot = await getSnapshot();

  return (
    <footer className="site-footer">
      <p>
        Raw prices blend TCGplayer market and recent raw sold medians. PSA 10 and BGS Black Label
        are completed-sale medians. Updated {formatDate(snapshot.generatedAt)}.
      </p>
      <p>
        <a href="https://www.pokeinvest.io" target="_blank" rel="noreferrer">
          Prices by PokeInvest
        </a>
        {" · "}
        <a href="https://www.pricecharting.com" target="_blank" rel="noreferrer">
          RGB graded fallback by PriceCharting
        </a>
        {" · "}
        Card images from TCGdex and TCGplayer. Pokémon card art belongs to The Pokémon Company.
      </p>
    </footer>
  );
}
