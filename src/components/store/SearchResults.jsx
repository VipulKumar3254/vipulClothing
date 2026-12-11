"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  NAV_LINKS,
  categoryCounts,
  didYouMean,
  getRecentSearches,
  loadCatalog,
  saveRecentSearch,
  searchProducts,
} from "@/utils/searchIndex";
import StoreProductTile from "./StoreProductTile";

const SORTS = [
  ["relevance", "Best match"],
  ["newest", "Newest"],
  ["price-asc", "Price: low to high"],
  ["price-desc", "Price: high to low"],
];

export default function SearchResults() {
  const params = useSearchParams();
  const q = (params.get("q") || params.get("search") || "").trim();
  const exact = params.get("exact") === "1";
  const [entries, setEntries] = useState(null);
  const [sort, setSort] = useState("relevance");
  const [category, setCategory] = useState("");
  const [recents, setRecents] = useState([]);

  useEffect(() => { loadCatalog().then(setEntries); setRecents(getRecentSearches()); }, []);
  useEffect(() => { setCategory(""); }, [q]);

  const found = useMemo(() => (entries && q ? searchProducts(entries, q) : []), [entries, q]);
  const correction = useMemo(() => (entries && q && !exact && found.length === 0 ? didYouMean(entries, q) : null), [entries, q, exact, found.length]);
  const shownQuery = correction || q;
  const base = useMemo(() => (correction ? searchProducts(entries, correction) : found), [correction, entries, found]);

  useEffect(() => { if (q && entries && base.length) saveRecentSearch(q); }, [q, entries, base.length]);

  const categories = useMemo(() => categoryCounts(base), [base]);
  const visible = useMemo(() => {
    let items = category ? base.filter((e) => e.categories.includes(category)) : base;
    items = [...items];
    if (sort === "newest") items.sort((a, b) => b.createdAt - a.createdAt);
    if (sort === "price-asc") items.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") items.sort((a, b) => b.price - a.price);
    return items;
  }, [base, category, sort]);

  const browse = (
    <div className="kfs-chips">
      {NAV_LINKS.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}
    </div>
  );

  return (
    <main className="store-catalog store-search-results">
      <div className="store-breadcrumb"><Link href="/">Home</Link> / Search</div>
      <div className="store-catalog-heading">
        <div>
          <span className="store-eyebrow">Kumar Fashion Store</span>
          <h1>{q ? <>Results for “{shownQuery}”</> : "Search"}</h1>
        </div>
        {entries && q && <p>{base.length} {base.length === 1 ? "product" : "products"}</p>}
      </div>

      {correction && (
        <p className="kfs-notice">
          Showing results for <b>{correction}</b>. Search instead for{" "}
          <Link href={`/search?q=${encodeURIComponent(q)}&exact=1`}>{q}</Link>.
        </p>
      )}

      {!q ? (
        <div className="kfs-empty">
          <h2>What are you looking for?</h2>
          <p>Type in the search box above, or start with a category.</p>
          {browse}
          {recents.length > 0 && (
            <>
              <h3>Recent searches</h3>
              <div className="kfs-chips">{recents.map((r) => <Link key={r} href={`/search?q=${encodeURIComponent(r)}`}>{r}</Link>)}</div>
            </>
          )}
        </div>
      ) : entries === null ? (
        <p className="store-empty">Searching…</p>
      ) : base.length === 0 ? (
        <div className="kfs-empty">
          <h2>No results for “{q}”</h2>
          <p>Check the spelling, try a broader word like “shirt” or “jeans”, or browse a category.</p>
          {browse}
        </div>
      ) : (
        <>
          <div className="store-catalog-controls kfs-controls">
            <div className="kfs-filter" role="group" aria-label="Filter by category">
              <button type="button" aria-pressed={category === ""} onClick={() => setCategory("")}>All ({base.length})</button>
              {categories.map(([name, count]) => (
                <button type="button" key={name} aria-pressed={category === name} onClick={() => setCategory(category === name ? "" : name)}>{name} ({count})</button>
              ))}
            </div>
            <label>
              Sort by{" "}
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          </div>
          <div className="store-catalog-grid">
            {visible.map((entry, index) => <StoreProductTile key={entry.id} product={{ id: entry.id, title: entry.title, price: entry.price, photo: entry.photo }} index={index} />)}
          </div>
        </>
      )}
    </main>
  );
}
