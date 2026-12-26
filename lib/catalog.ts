import { cache } from "react";
import snapshotJson from "@/data/snapshot.json";
import {
  ensureNeonReady,
  getNeonUrl,
  readNeonSnapshot,
} from "@/lib/db";
import type { CardRecord, SetRecord, Snapshot } from "@/lib/types";

const localSnapshot = snapshotJson as Snapshot;

export function getLocalSnapshot(): Snapshot {
  return localSnapshot;
}

function snapshotTime(snapshot: Snapshot): number {
  return Date.parse(snapshot.generatedAt) || 0;
}

async function loadSnapshot(): Promise<Snapshot> {
  if (!getNeonUrl()) return localSnapshot;

  try {
    await ensureNeonReady(localSnapshot);
    const remote = await readNeonSnapshot();
    if (!remote) return localSnapshot;
    return snapshotTime(remote) >= snapshotTime(localSnapshot) ? remote : localSnapshot;
  } catch (error) {
    console.error("Neon snapshot read failed, using local snapshot.", error);
    return localSnapshot;
  }
}

export const getSnapshot = cache(loadSnapshot);

export async function getSets(): Promise<SetRecord[]> {
  const snapshot = await getSnapshot();
  return snapshot.sets;
}

export async function getSet(slug: string): Promise<SetRecord | undefined> {
  const snapshot = await getSnapshot();
  return snapshot.sets.find((set) => set.slug === slug);
}

export async function getCardsBySet(slug: string): Promise<CardRecord[]> {
  const snapshot = await getSnapshot();
  return snapshot.cards
    .filter((card) => card.setSlug === slug)
    .sort((a, b) => (b.prices.raw ?? 0) - (a.prices.raw ?? 0));
}

export async function getCard(id: string): Promise<CardRecord | undefined> {
  const snapshot = await getSnapshot();
  return snapshot.cards.find((card) => card.id === id);
}

export async function getFeaturedCards(limit = 8): Promise<CardRecord[]> {
  const snapshot = await getSnapshot();
  return [...snapshot.cards]
    .sort((a, b) => (b.prices.raw ?? 0) - (a.prices.raw ?? 0))
    .slice(0, limit);
}
