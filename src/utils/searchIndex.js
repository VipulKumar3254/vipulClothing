import { collection, getDocs } from "firebase/firestore";
import { db } from "@/firebaseConfig";

/**
 * Client-side product search.
 * The catalog is fetched once per session (cached in memory and sessionStorage),
 * then every query runs locally, so suggestions appear instantly while typing.
 * Handles plurals ("shirts" = "shirt"), spelling variants ("tshirt", "t-shirt",
 * "t shirt"), simple synonyms, prefix matching and one or two typos.
 */

const CACHE_KEY = "kfs.catalog.v1";
const CACHE_TTL = 10 * 60 * 1000;

export const NAV_LINKS = [
  ["New Arrivals", "/newArrivals"],
  ["Jackets", "/jackets"],
  ["Jeans", "/jeans-for-men"],
  ["Shirts", "/shirts-for-men"],
  ["T-Shirts", "/tshirts-for-men"],
  ["Joggers", "/joggers-for-men"],
];

const SYNONYMS = {
  tee: ["tshirt"], tees: ["tshirt"], tshirt: ["tee"],
  lower: ["jogger"], lowers: ["jogger"], trackpant: ["jogger"], trackpants: ["jogger"], pant: ["jogger", "jean"], pants: ["jogger", "jean"],
  denim: ["jean"], coat: ["jacket"], overshirt: ["shirt", "jacket"],
};

export function normalize(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function stem(word) {
  if (word.length > 4 && word.endsWith("ies")) return word.slice(0, -3) + "y";
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

const words = (text) => normalize(text).split(" ").filter(Boolean).map(stem);

// Query words: a lone letter joins the next word, so "t shirt" and "t-shirts" become "tshirt".
function queryTokens(text) {
  const raw = normalize(text).split(" ").filter(Boolean);
  const out = [];
  for (let i = 0; i < raw.length; i++) {
    if (raw[i].length === 1 && raw[i + 1]) { out.push(stem(raw[i] + raw[i + 1])); i++; }
    else out.push(stem(raw[i]));
  }
  return out;
}
const compact = (text) => normalize(text).replace(/ /g, "");

function editDistance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let last = i;
    let rowMin = last;
    for (let j = 1; j <= b.length; j++) {
      const cur = Math.min(prev[j] + 1, last + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev[j - 1] = last;
      last = cur;
      if (cur < rowMin) rowMin = cur;
    }
    prev[b.length] = last;
    if (rowMin > max) return max + 1;
  }
  return prev[b.length];
}

const photoUrl = (photo) => {
  const first = Array.isArray(photo) ? photo[0] : photo;
  return typeof first === "string" ? first : first?.url || "";
};
const list = (value) => (Array.isArray(value) ? value : value ? [value] : []);

function buildEntry(id, data) {
  const categories = list(data.category).map(String);
  const tags = list(data.tags).map(String);
  const colors = list(data.color).map(String);
  const descText = list(data.desc).map((d) => `${d?.title || ""} ${d?.desc || ""}`).join(" ");
  return {
    id,
    title: data.title || "",
    price: Number(data.price) || 0,
    photo: photoUrl(data.photo),
    categories,
    isDeal: !!data.isDeal,
    createdAt: Number(data.createdAt) || 0,
    vocab: normalize([data.title, ...categories, ...tags].join(" ")).split(" ").filter(Boolean),
    titleWords: words(data.title),
    titleCompact: compact(data.title),
    tagWords: words([...categories, ...tags].join(" ")),
    otherWords: words(`${data.subTitle || ""} ${colors.join(" ")} ${descText}`),
  };
}

let memory = null; // { at, entries }
let inflight = null;

function readCache() {
  if (memory && Date.now() - memory.at < CACHE_TTL) return memory.entries;
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Date.now() - parsed.at < CACHE_TTL) { memory = parsed; return parsed.entries; }
    }
  } catch {}
  return null;
}

/** Loads the catalog once (cached). Safe to call repeatedly. */
export function loadCatalog() {
  const cached = readCache();
  if (cached) return Promise.resolve(cached);
  if (inflight) return inflight;
  inflight = getDocs(collection(db, "products"))
    .then((snap) => {
      const entries = snap.docs.map((d) => buildEntry(d.id, d.data()));
      memory = { at: Date.now(), entries };
      try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(memory)); } catch {}
      return entries;
    })
    .catch((error) => { console.error("Could not load the catalog for search:", error); return []; })
    .finally(() => { inflight = null; });
  return inflight;
}

function scoreToken(entry, token) {
  const alts = [token, ...(SYNONYMS[token] || [])];
  let best = 0;
  for (const t of alts) {
    const weight = t === token ? 1 : 0.8;
    for (const w of entry.titleWords) {
      if (w === t) best = Math.max(best, 100 * weight);
      else if (t.length >= 2 && w.startsWith(t)) best = Math.max(best, 80 * weight);
    }
    if (t.length >= 3 && entry.titleCompact.includes(t)) best = Math.max(best, 55 * weight);
    for (const w of entry.tagWords) {
      if (w === t) best = Math.max(best, 70 * weight);
      else if (t.length >= 2 && w.startsWith(t)) best = Math.max(best, 50 * weight);
    }
    for (const w of entry.otherWords) {
      if (w === t) best = Math.max(best, 35 * weight);
      else if (t.length >= 3 && w.startsWith(t)) best = Math.max(best, 25 * weight);
    }
  }
  if (best === 0 && token.length >= 4) {
    const max = token.length >= 8 ? 2 : 1;
    for (const w of [...entry.titleWords, ...entry.tagWords]) {
      if (w[0] === token[0] && editDistance(token, w, max) <= max) { best = Math.max(best, 30); break; }
    }
  }
  return best;
}

/** Ranks products for a query. Every word of the query must match. */
export function searchProducts(entries, rawQuery, limit = Infinity) {
  const tokens = queryTokens(rawQuery);
  if (!tokens.length) return [];
  const full = normalize(rawQuery);
  const results = [];
  for (const entry of entries) {
    let total = 0;
    let ok = true;
    for (const token of tokens) {
      const s = scoreToken(entry, token);
      if (!s) { ok = false; break; }
      total += s;
    }
    if (!ok) continue;
    const title = normalize(entry.title);
    if (title === full) total += 200;
    else if (title.startsWith(full)) total += 120;
    else if (title.includes(full)) total += 60;
    if (entry.isDeal) total += 3;
    results.push({ entry, score: total });
  }
  results.sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title));
  return results.slice(0, limit).map((r) => r.entry);
}

/** Categories and shop sections that match the query, for quick links. */
export function matchSections(rawQuery) {
  const tokens = queryTokens(rawQuery);
  if (!tokens.length) return [];
  return NAV_LINKS.filter(([label]) => {
    const labelWords = words(label);
    const labelCompact = compact(label);
    return tokens.every((t) => labelWords.some((w) => w.startsWith(t)) || (t.length >= 3 && labelCompact.includes(t)));
  }).map(([label, href]) => ({ label, href }));
}

/** "Did you mean": fixes mistyped words using words from the catalog. */
export function didYouMean(entries, rawQuery) {
  const tokens = normalize(rawQuery).split(" ").filter(Boolean);
  if (!tokens.length) return null;
  // stem -> the natural word shoppers see ("jean" -> "jeans")
  const vocabulary = new Map();
  const addWord = (w) => { const k = stem(w); if (w.length >= 3 && !vocabulary.has(k)) vocabulary.set(k, w); };
  entries.forEach((e) => e.vocab.forEach(addWord));
  NAV_LINKS.forEach(([label]) => normalize(label).split(" ").forEach(addWord));
  let changed = false;
  const fixed = tokens.map((token) => {
    const s = stem(token);
    if (vocabulary.has(s) || token.length < 4) return token;
    const maxDistance = s.length >= 8 ? 3 : 2;
    let best = null;
    let bestDistance = maxDistance + 1;
    for (const [key, display] of vocabulary) {
      const d = editDistance(s, key, maxDistance);
      if (key[0] === s[0] && d < bestDistance) { bestDistance = d; best = display; }
    }
    if (best) { changed = true; return best; }
    return token;
  });
  if (!changed) return null;
  const suggestion = fixed.join(" ");
  return searchProducts(entries, suggestion, 1).length ? suggestion : null;
}

/** Category names in the catalog, with how many products each has. */
export function categoryCounts(entries) {
  const counts = new Map();
  entries.forEach((e) => e.categories.forEach((c) => counts.set(c, (counts.get(c) || 0) + 1)));
  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}

/** Splits text so the parts that match the query can be highlighted. */
export function highlightParts(text, rawQuery) {
  const tokens = normalize(rawQuery).split(" ").filter((t) => t.length >= 2);
  if (!tokens.length || !text) return [{ text, match: false }];
  const lower = text.toLowerCase();
  const marks = new Array(text.length).fill(false);
  tokens.forEach((token) => {
    const variants = [token, stem(token)].filter((v, i, a) => v && a.indexOf(v) === i);
    variants.forEach((v) => {
      let from = 0;
      for (;;) {
        const i = lower.indexOf(v, from);
        if (i === -1) break;
        for (let k = i; k < i + v.length; k++) marks[k] = true;
        from = i + v.length;
      }
    });
  });
  const parts = [];
  let current = { text: "", match: marks[0] };
  for (let i = 0; i < text.length; i++) {
    if (marks[i] !== current.match) { parts.push(current); current = { text: "", match: marks[i] }; }
    current.text += text[i];
  }
  parts.push(current);
  return parts;
}

const RECENT_KEY = "kfs.recent.searches";
export function getRecentSearches() {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY)) || []; } catch { return []; }
}
export function saveRecentSearch(term) {
  const value = String(term || "").trim();
  if (!value) return;
  try {
    const next = [value, ...getRecentSearches().filter((t) => t.toLowerCase() !== value.toLowerCase())].slice(0, 6);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {}
}
export function removeRecentSearch(term) {
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(getRecentSearches().filter((t) => t !== term))); } catch {}
}
export function clearRecentSearches() {
  try { localStorage.removeItem(RECENT_KEY); } catch {}
}
