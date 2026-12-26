import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "data", "snapshot.json");
const UA = "LabelDetail/0.1 (local snapshot builder)";
const FILL_MISSING = process.argv.includes("--fill-missing");
const FILL_GAPS = process.argv.includes("--fill-gaps") || FILL_MISSING;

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

const PRICECHARTING_SETS = {
  "30th-celebration": "pokemon-30th-celebration",
  "white-flare": "pokemon-white-flare",
  "black-bolt": "pokemon-black-bolt",
  "delta-reign": "pokemon-delta-reign",
};

const PRICECHARTING_FALLBACK = {
  717607: "https://www.pricecharting.com/game/pokemon-30th-celebration/mew-rrgb",
  717608: "https://www.pricecharting.com/game/pokemon-30th-celebration/mew-grgb",
  717609: "https://www.pricecharting.com/game/pokemon-30th-celebration/mew-brgb",
};

const PRICECHARTING_GRADES = [
  { label: "BGS 10 Black", grader: "BGS", grade: "Black Label" },
  { label: "CGC 10 Pristine", grader: "CGC", grade: "Pristine 10" },
  { label: "BGS 10", grader: "BGS", grade: "10" },
  { label: "PSA 10", grader: "PSA", grade: "10" },
  { label: "CGC 10", grader: "CGC", grade: "10" },
  { label: "TAG 10", grader: "TAG", grade: "10" },
  { label: "ACE 10", grader: "ACE", grade: "10" },
  { label: "SGC 10", grader: "SGC", grade: "10" },
  { label: "Grade 9.5", grader: "BGS", grade: "9.5" },
  { label: "Grade 9", grader: "PSA", grade: "9" },
  { label: "Grade 8", grader: "PSA", grade: "8" },
  { label: "Grade 7", grader: "PSA", grade: "7" },
];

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

function priceChartingSlug(card) {
  if (/^[RGB]$/i.test(card.localId ?? "") && /^mew$/i.test(card.name)) {
    return `mew-${String(card.localId).toLowerCase()}rgb`;
  }
  const name = String(card.name ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9']+/g, "-")
    .replace(/^-|-$/g, "");
  return `${name}-${card.localId}`;
}

function priceChartingUrl(card) {
  if (PRICECHARTING_FALLBACK[card.tcgplayerId]) return PRICECHARTING_FALLBACK[card.tcgplayerId];
  const setSlug = PRICECHARTING_SETS[card.setSlug];
  if (!setSlug || !card.localId) return null;
  return `https://www.pricecharting.com/game/${setSlug}/${priceChartingSlug(card)}`;
}

function parsePriceCharting(html) {
  const guide = html.includes("Full Price Guide")
    ? html.slice(html.indexOf("Full Price Guide"))
    : html;
  const prices = {};
  for (const row of PRICECHARTING_GRADES) {
    const match = guide.match(
      new RegExp(`<td>${row.label}<\\/td>\\s*<td class="price js-price">([^<]+)<\\/td>`),
    );
    prices[`${row.grader}|${row.grade}`] = parseMoney(match?.[1]);
  }
  const tcgMatch = html.match(/tcgplayer\.com%2Fproduct%2F(\d+)/i) || html.match(/TCGPlayer ID:[\s\S]{0,240}?(\d{5,})/);
  return {
    tcgplayerId: tcgMatch ? Number(tcgMatch[1]) : null,
    psa10: prices["PSA|10"] ?? null,
    bgsBlack: prices["BGS|Black Label"] ?? null,
    grades: PRICECHARTING_GRADES.map((row) => ({
      grader: row.grader,
      grade: row.grade,
      median: prices[`${row.grader}|${row.grade}`] ?? null,
    })).filter((row) => row.median != null),
  };
}

function hasGrade(grades, grader, grade) {
  return grades.some((row) => {
    if (row.grader !== grader) return false;
    if (grade === "Black Label") return /black label/i.test(row.grade);
    return String(row.grade) === String(grade);
  });
}

async function loadPriceChartingFallback(card) {
  const url = priceChartingUrl(card);
  if (!url) return null;
  const html = await getHtml(url);
  const parsed = parsePriceCharting(html);
  if (parsed.tcgplayerId && parsed.tcgplayerId !== card.tcgplayerId) {
    throw new Error(`tcgplayer mismatch ${parsed.tcgplayerId} != ${card.tcgplayerId}`);
  }
  if (!parsed.grades.length) return null;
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

function cardNeedsGapFill(card) {
  const grades = card.grades ?? [];
  if (card.prices.psa10 == null || card.prices.bgsBlack == null) return true;
  return PRICECHARTING_GRADES.some((row) => !hasGrade(grades, row.grader, row.grade));
}

async function applyFallback(card) {
  if (!cardNeedsGapFill(card)) return card;
  try {
    const fallback = await loadPriceChartingFallback(card);
    if (!fallback) return card;
    const grades = [...(card.grades ?? [])];
    let filled = 0;
    for (const row of fallback.grades) {
      if (hasGrade(grades, row.grader, row.grade)) continue;
      grades.push(gradeRow(row.grader, row.grade, row.median, "pricecharting"));
      filled += 1;
    }
    if (card.prices.psa10 == null && fallback.psa10 != null) {
      card.prices.psa10 = fallback.psa10;
      card.sources.psa10Sales = null;
      card.sources.psa10WindowDays = null;
    }
    if (card.prices.bgsBlack == null && fallback.bgsBlack != null) {
      card.prices.bgsBlack = fallback.bgsBlack;
      card.sources.bgsBlackSales = null;
      card.sources.bgsBlackBasis = "pricecharting";
    }
    if (filled) card.sources.gradedSource = card.sources.gradedSource ?? "pricecharting";
    card.grades = grades;
    console.log(
      `gaps ${card.number} ${card.name} filled=${filled} psa10=${card.prices.psa10 ?? "—"} bl=${card.prices.bgsBlack ?? "—"}`,
    );
  } catch (error) {
    console.warn(`fallback miss ${card.name} ${card.number}: ${error.message}`);
  }
  return card;
}

async function fillMissing(existing) {
  const cards = [];
  for (const card of existing.cards) {
    const next = { ...card, prices: { ...card.prices }, sources: { ...card.sources }, grades: [...(card.grades ?? [])] };
    cards.push(await applyFallback(next));
    if (cardNeedsGapFill(card)) await sleep(700);
  }
  const snapshot = {
    ...existing,
    generatedAt: new Date().toISOString(),
    cards,
  };
  await writeFile(OUT, `${JSON.stringify(snapshot, null, 2)}\n`);
  console.log(`filled missing grades in ${OUT}`);
}

async function main() {
  const existing = await loadExisting();
  if (FILL_GAPS) {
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
