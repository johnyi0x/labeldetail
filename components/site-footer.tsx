import { getSnapshot } from "@/lib/catalog";
import { formatDate } from "@/lib/format";

export async function SiteFooter() {
  const snapshot = await getSnapshot();

  return (
    <footer className="site-footer">
      <p>Updated {formatDate(snapshot.generatedAt)}</p>
      <p>Pokémon card images and names belong to The Pokémon Company.</p>
    </footer>
  );
}
