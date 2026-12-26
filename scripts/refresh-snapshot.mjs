import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "data", "snapshot.json");
const UA = "LabelDetail/0.1 (local snapshot builder)";
const FILL_MISSING = process.argv.includes("--fill-missing");

const SETS = [
  {
    slug: "30th-celebration",
    name: "30th Celebration",
    code: "30C",
    series: "Mega Evolution",
    released: "2026-09-16",
    tcgcsvGroupId: 24722,
    tcgdexSetId: "30th",
    tcgdexSeries: "me",
  },
  {
    slug: "white-flare",
    name: "White Flare",
    code: "WHT",
    series: "Scarlet & Violet",
    released: "2025-07-18",
    tcgcsvGroupId: 24326,
    tcgdexSetId: "sv10.5w",
    tcgdexSeries: "sv",
  },
  {
    slug: "black-bolt",
    name: "Black Bolt",
    code: "BLK",
    series: "Scarlet & Violet",
    released: "2025-07-18",
    tcgcsvGroupId: 24325,
    tcgdexSetId: "sv10.5b",
    tcgdexSeries: "sv",
  },
  {
    slug: "delta-reign",
    name: "Delta Reign",
    code: "DLR",
    series: "Mega Evolution",
    released: "2026-11-06",
    tcgcsvGroupId: 24831,
    tcgdexSetId: "me06",
    tcgdexSeries: "me",
  },
];

const CHASE_RARITIES = new Set([
  "Special Illustration Rare",
  "Black White Rare",
  "RGB Rare",
  "Futuristic Rare",
  "Mega Hyper Rare",
  "Hyper Rare",
]);

const PRICECHARTING_FALLBACK = {
  717607: "https://www.pricecharting.com/game/pokemon-30th-celebration/mew-rrgb",
  717608: "https://www.pricecharting.com/game/pokemon-30th-celebration/mew-grgb",
  717609: "https://www.pricecharting.com/game/pokemon-30th-celebration/mew-brgb",
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function getJson(url, { retries = 4 } = {}) {
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const headers = { "User-Agent": UA, Accept: "application/json" };
    if (process.env.POKEINVEST_API_KEY && url.includes("pokeinvest.io")) {
      headers["X-API-Key"] = process.env.POKEINVEST_API_KEY;
    }
    const response = await fetch(url, { headers });
    if (response.status === 429 && attempt < retries) {
      const waitSeconds = Number(response.headers.get("retry-after") || 65);
      console.warn(`rate limited, waiting ${waitSeconds}s`);
      await sleep(waitSeconds * 1000);
      continue;
    }
    if (!response.ok) {
      throw new Error(`${response.status} ${url}`);
    }
    return response.json();
  }
  throw new Error(`429 ${url}`);
}

async function getHtml(url) {
  const response = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "text/html" },
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${url}`);
  }
  return response.text();
}

async function urlExists(url) {
  try {
    const response = await fetch(url, { method: "HEAD", headers: { "User-Agent": UA } });
    return response.ok;
  } catch {
    return false;
  }
}

function extended(product, name) {
  return product.extendedData?.find((item) => item.name === name)?.value ?? null;
}

function localIdFromNumber(number) {
  if (!number) return null;
  if (/^[RGB]\/RGB$/i.test(number)) return number[0].toUpperCase();
  return number.split("/")[0];
}

function displayName(productName) {
  return productName.replace(/\s+-\s+[A-Z0-9/]+$/i, "").trim();
}

function average(values) {
  const nums = values.filter((value) => typeof value === "number" && Number.isFinite(value));
  if (!nums.length) return null;
  return Math.round((nums.reduce((sum, value) => sum + value, 0) / nums.length) * 100) / 100;
}

function parseMoney(text) {
  if (!text) return null;
  const cleaned = String(text).replace(/[^0-9.]/g, "");
  if (!cleaned) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

function findGrade(graded, grader, grade) {
  return graded.find((row) => row.grader === grader && row.grade === grade) ?? null;
}

function findBlackLabel(graded) {
  return graded.find((row) => row.grader === "BGS" && /black label/i.test(row.grade)) ?? null;
}

function parsePriceCharting(html) {
  const psaMatch = html.match(
    /id="manual_only_price"[\s\S]*?class="price js-price">\s*([^<]+)/,
  );
  const blackMatch = html.match(
    /<td>BGS 10 Black<\/td>\s*<td class="price js-price">([^<]+)<\/td>/,
  );
  return {
    psa10: parseMoney(psaMatch?.[1]),
    bgsBlack: parseMoney(blackMatch?.[1]),
  };
}

async function loadPriceChartingFallback(productId) {
  const url = PRICECHARTING_FALLBACK[productId];
  if (!url) return null;
  const html = await getHtml(url);
  const parsed = parsePriceCharting(html);
  if (parsed.psa10 == null && parsed.bgsBlack == null) return null;
  return { ...parsed, url };
}

function gradeRow(grader, grade, median, basis) {
  return {
    grader,
    grade,
    median,
    sales: null,
    windowDays: null,
    basis,
    low: median,
    high: median,
    newestSale: null,
  };
}

async function loadExisting() {
  try {
    return JSON.parse(await readFile(OUT, "utf8"));
  } catch {
    return null;
  }
}

async function applyFallback(card) {
  if (card.prices.psa10 != null && card.prices.bgsBlack != null) return card;
  try {
    const fallback = await loadPriceChartingFallback(card.tcgplayerId);
    if (!fallback) return card;
    const grades = [...(card.grades ?? [])];
    if (card.prices.psa10 == null && fallback.psa10 != null) {
      card.prices.psa10 = fallback.psa10;
      card.sources.psa10Sales = null;
      card.sources.psa10WindowDays = null;
      card.sources.gradedSource = "pricecharting";
      if (!findGrade(grades, "PSA", "10")) {
        grades.push(gradeRow("PSA", "10", fallback.psa10, "pricecharting"));
      }
    }
    if (card.prices.bgsBlack == null && fallback.bgsBlack != null) {
      card.prices.bgsBlack = fallback.bgsBlack;
      card.sources.bgsBlackSales = null;
      card.sources.bgsBlackBasis = "pricecharting";
      card.sources.gradedSource = "pricecharting";
      if (!findBlackLabel(grades)) {
        grades.push(gradeRow("BGS", "Black Label", fallback.bgsBlack, "pricecharting"));
      }
    }
    card.grades = grades;
    console.log(
      `fallback ${card.number} ${card.name} psa10=${card.prices.psa10 ?? "—"} bl=${card.prices.bgsBlack ?? "—"}`,
    );
  } catch (error) {
    console.warn(`fallback miss ${card.name} ${card.number}: ${error.message}`);
  }
  return card;
}

async function fillMissing(existing) {
  const cards = [];
  for (const card of existing.cards) {
    cards.push(await applyFallback({ ...card, prices: { ...card.prices }, sources: { ...card.sources } }));
    if (PRICECHARTING_FALLBACK[card.tcgplayerId]) await sleep(800);
  }
  const snapshot = {
    ...existing,
    generatedAt: new Date().toISOString(),
    notes: {
      ...existing.notes,
      graded:
        "PSA 10 and BGS Black Label are medians of completed sales. RGB Mew uses PriceCharting when PokeInvest has no graded sales yet.",
    },
    cards,
  };
  await writeFile(OUT, `${JSON.stringify(snapshot, null, 2)}\n`);
  console.log(`filled missing grades in ${OUT}`);
}

async function main() {
  const existing = await loadExisting();
  if (FILL_MISSING) {
    if (!existing) throw new Error("snapshot.json is missing");
    await fillMissing(existing);
    return;
  }

  const updatedAt = new Date().toISOString();
  const existingById = new Map((existing?.cards ?? []).map((card) => [card.tcgplayerId, card]));
  const keyed = Boolean(process.env.POKEINVEST_API_KEY);
  const gradedDelay = keyed ? 200 : 7000;
  const tcgUpdated = await fetch("https://tcgcsv.com/last-updated.txt", {
    headers: { "User-Agent": UA },
  }).then((response) => response.text());

  const sets = [];
  const cards = [];

  for (const set of SETS) {
    const [productsPayload, pricesPayload] = await Promise.all([
      getJson(`https://tcgcsv.com/tcgplayer/3/${set.tcgcsvGroupId}/products`),
      getJson(`https://tcgcsv.com/tcgplayer/3/${set.tcgcsvGroupId}/prices`),
    ]);
    await sleep(150);

    const pricesByProduct = new Map();
    for (const price of pricesPayload.results ?? []) {
      const current = pricesByProduct.get(price.productId);
      if (!current || (price.marketPrice ?? 0) > (current.marketPrice ?? 0)) {
        pricesByProduct.set(price.productId, price);
      }
    }

    const chase = (productsPayload.results ?? []).filter((product) => {
      const rarity = extended(product, "Rarity");
      const number = extended(product, "Number");
      return CHASE_RARITIES.has(rarity) || /^[RGB]\/RGB$/i.test(number ?? "");
    });

    sets.push({
      ...set,
      cardCount: chase.length,
    });

    for (const product of chase) {
      const number = extended(product, "Number");
      const rarity = extended(product, "Rarity");
      const localId = localIdFromNumber(number);
      const tcgPrice = pricesByProduct.get(product.productId);
      const tcgdexBase = `https://assets.tcgdex.net/en/${set.tcgdexSeries}/${set.tcgdexSetId}/${localId}`;
      const tcgdexLow = `${tcgdexBase}/low.webp`;
      const tcgdexHigh = `${tcgdexBase}/high.webp`;
      const tcgLow = product.imageUrl;
      const tcgHigh = product.imageUrl?.replace("_200w.jpg", "_in_1000x1000.jpg") ?? null;
      const hasTcgdexImage = localId ? await urlExists(tcgdexLow) : false;

      const cached = existingById.get(product.productId);
      const cachedIsPrimary = Boolean(cached?.grades?.length) && cached?.sources?.gradedSource !== "pricecharting";
      let gradedPayload = null;
      if (cachedIsPrimary && cached.prices?.psa10 != null) {
        gradedPayload = {
          graded: cached.grades.map((row) => ({
            grader: row.grader,
            grade: row.grade,
            median_usd: row.median,
            sales: row.sales,
            window_days: row.windowDays,
            basis: row.basis,
            low_usd: row.low,
            high_usd: row.high,
            newest_sale: row.newestSale,
          })),
          ungraded: {
            median_usd: cached.sources.soldRawMedian,
            sales: cached.sources.soldRawCount,
          },
          population: cached.population,
        };
      } else {
        try {
          gradedPayload = await getJson(`https://www.pokeinvest.io/api/prices/${product.productId}`);
        } catch (error) {
          console.warn(`graded miss ${product.name}: ${error.message}`);
        }
        await sleep(gradedDelay);
      }

      const graded = gradedPayload?.graded ?? [];
      const psa10 = findGrade(graded, "PSA", "10");
      const bgsBlack = findBlackLabel(graded);
      const rawMarket = tcgPrice?.marketPrice ?? null;
      const rawSold = gradedPayload?.ungraded?.median_usd ?? null;

      const card = {
        id: `${set.slug}-${localId}`.toLowerCase(),
        setSlug: set.slug,
        name: displayName(product.name),
        number,
        localId,
        rarity,
        tcgplayerId: product.productId,
        image: {
          low: hasTcgdexImage ? tcgdexLow : tcgLow,
          high: hasTcgdexImage ? tcgdexHigh : tcgHigh,
          source: hasTcgdexImage ? "tcgdex" : "tcgplayer",
        },
        prices: {
          raw: average([rawMarket, rawSold]),
          psa10: psa10?.median_usd ?? null,
          bgsBlack: bgsBlack?.median_usd ?? null,
        },
        sources: {
          tcgplayerMarket: rawMarket,
          tcgplayerLow: tcgPrice?.lowPrice ?? null,
          soldRawMedian: rawSold,
          soldRawCount: gradedPayload?.ungraded?.sales ?? null,
          psa10Sales: psa10?.sales ?? null,
          psa10WindowDays: psa10?.window_days ?? null,
          bgsBlackSales: bgsBlack?.sales ?? null,
          bgsBlackBasis: bgsBlack?.basis ?? null,
          gradedSource: psa10 || bgsBlack ? "pokeinvest" : null,
        },
        grades: graded.map((row) => ({
          grader: row.grader,
          grade: row.grade,
          median: row.median_usd,
          sales: row.sales,
          windowDays: row.window_days,
          basis: row.basis,
          low: row.low_usd,
          high: row.high_usd,
          newestSale: row.newest_sale ?? null,
        })),
        population: gradedPayload?.population ?? null,
      };

      cards.push(await applyFallback(card));

      console.log(
        `${set.code} ${number} ${displayName(product.name)} raw=${card.prices.raw} psa10=${card.prices.psa10 ?? "—"} bl=${card.prices.bgsBlack ?? "—"}`,
      );
    }
  }

  cards.sort((a, b) => {
    if (a.setSlug !== b.setSlug) return a.setSlug.localeCompare(b.setSlug);
    return String(a.localId).localeCompare(String(b.localId), undefined, { numeric: true });
  });

  const snapshot = {
    generatedAt: updatedAt,
    tcgcsvUpdatedAt: tcgUpdated.trim(),
    currency: "USD",
    notes: {
      raw: "LabelDetail raw is the average of TCGplayer market price and recent raw sold median.",
      graded:
        "PSA 10 and BGS Black Label are medians of completed sales. RGB Mew uses PriceCharting when PokeInvest has no graded sales yet.",
    },
    sets,
    cards,
  };

  await mkdir(path.dirname(OUT), { recursive: true });
  await writeFile(OUT, `${JSON.stringify(snapshot, null, 2)}\n`);
  console.log(`wrote ${cards.length} cards to ${OUT}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
