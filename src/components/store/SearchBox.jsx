"use client";

import { Fragment, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  NAV_LINKS,
  clearRecentSearches,
  didYouMean,
  getRecentSearches,
  highlightParts,
  loadCatalog,
  matchSections,
  removeRecentSearch,
  saveRecentSearch,
  searchProducts,
} from "@/utils/searchIndex";

const money = (value) => `₹${new Intl.NumberFormat("en-IN").format(Number(value) || 0)}`;

function Highlight({ text, query }) {
  return highlightParts(text, query).map((part, i) =>
    part.match ? <mark key={i}>{part.text}</mark> : <Fragment key={i}>{part.text}</Fragment>
  );
}

export default function SearchBox({ variant = "desktop", placeholder = "Search products" }) {
  const router = useRouter();
  const pathname = usePathname();
  const uid = useId();
  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState(null);
  const [recents, setRecents] = useState([]);
  const [active, setActive] = useState(-1);

  // Keep the box in step with the URL on the results page
  useEffect(() => {
    if (pathname === "/search") {
      const params = new URLSearchParams(window.location.search);
      setValue(params.get("q") || params.get("search") || "");
    }
  }, [pathname]);

  const prepare = useCallback(() => {
    setRecents(getRecentSearches());
    loadCatalog().then(setEntries);
  }, []);

  const term = value.trim();
  const results = useMemo(() => (entries && term ? searchProducts(entries, term) : []), [entries, term]);
  const sections = useMemo(() => (term ? matchSections(term) : []), [term]);
  const suggestion = useMemo(() => (entries && term && results.length < 3 ? didYouMean(entries, term) : null), [entries, term, results.length]);

  // One flat list drives both the visuals and the keyboard navigation
  const items = useMemo(() => {
    const list = [];
    if (!term) {
      recents.forEach((r) => list.push({ type: "recent", label: r, key: `recent-${r}` }));
      NAV_LINKS.forEach(([label, href]) => list.push({ type: "link", label, href, hint: "Browse", key: `nav-${href}` }));
      return list;
    }
    if (suggestion) list.push({ type: "suggest", label: suggestion, key: "suggest" });
    sections.forEach((s) => list.push({ type: "link", label: s.label, href: s.href, hint: "Browse category", key: `nav-${s.href}` }));
    results.slice(0, 6).forEach((p) => list.push({ type: "product", product: p, key: `p-${p.id}` }));
    list.push({ type: "search", label: term, count: results.length, key: "search" });
    return list;
  }, [term, recents, sections, results, suggestion]);

  useEffect(() => setActive(-1), [term, open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (!rootRef.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const close = () => { setOpen(false); inputRef.current?.blur(); };

  const go = (query) => {
    const q = query.trim();
    if (!q) return;
    saveRecentSearch(q);
    setValue(q);
    setOpen(false);
    inputRef.current?.blur();
    router.push(`/search?q=${encodeURIComponent(q)}`);
  };

  const activate = (item) => {
    if (item.type === "product") {
      saveRecentSearch(term);
      close();
      router.push(`/product/${item.product.id}`);
    } else if (item.type === "link") {
      close();
      router.push(item.href);
    } else if (item.type === "recent" || item.type === "suggest") {
      go(item.label);
    } else {
      go(term);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) { setOpen(true); prepare(); return; }
      setActive((i) => (i + 1) % items.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i <= 0 ? items.length - 1 : i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (active >= 0 && items[active]) activate(items[active]);
      else go(value);
    } else if (e.key === "Escape") {
      if (open) { e.preventDefault(); setOpen(false); }
      else if (value) setValue("");
    }
  };

  useEffect(() => {
    if (active < 0) return;
    document.getElementById(`${uid}-opt-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, uid]);

  const loading = open && term && entries === null;
  const noResults = entries && term && results.length === 0 && sections.length === 0;

  let recentHeadingShown = false;
  let browseHeadingShown = false;

  return (
    <form
      ref={rootRef}
      role="search"
      className={`${variant === "mobile" ? "store-mobile-search" : "store-search"} kfs-sb`}
      onSubmit={(e) => { e.preventDefault(); if (active >= 0 && items[active]) activate(items[active]); else go(value); }}
    >
      <i className="bi bi-search" aria-hidden="true" />
      <input
        ref={inputRef}
        type="search"
        role="combobox"
        autoComplete="off"
        autoCorrect="off"
        spellCheck="false"
        enterKeyHint="search"
        aria-label="Search products"
        aria-expanded={open}
        aria-controls={`${uid}-list`}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${uid}-opt-${active}` : undefined}
        placeholder={placeholder}
        value={value}
        onFocus={() => { setOpen(true); prepare(); }}
        onChange={(e) => { setValue(e.target.value); setOpen(true); }}
        onKeyDown={onKeyDown}
      />
      {value && (
        <button type="button" className="kfs-sb-clear" aria-label="Clear search" onClick={() => { setValue(""); inputRef.current?.focus(); }}>
          <i className="bi bi-x-lg" aria-hidden="true" />
        </button>
      )}

      {open && (
        <div className="kfs-sb-panel" id={`${uid}-list`} role="listbox" aria-label="Search suggestions">
          {loading && <p className="kfs-sb-note">Searching…</p>}

          {noResults && (
            <div className="kfs-sb-empty">
              <b>No matches for “{term}”</b>
              <span>Check the spelling or try a broader word like “shirt” or “jeans”.</span>
            </div>
          )}

          {items.map((item, i) => {
            const common = {
              id: `${uid}-opt-${i}`,
              role: "option",
              "aria-selected": active === i,
              className: `kfs-sb-item is-${item.type}${active === i ? " is-active" : ""}`,
              onMouseEnter: () => setActive(i),
              onMouseDown: (e) => e.preventDefault(),
            };
            let heading = null;
            if (item.type === "recent" && !recentHeadingShown) {
              recentHeadingShown = true;
              heading = (
                <div className="kfs-sb-head">
                  <span>Recent searches</span>
                  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { clearRecentSearches(); setRecents([]); }}>Clear</button>
                </div>
              );
            }
            if (!term && item.type === "link" && !browseHeadingShown) {
              browseHeadingShown = true;
              heading = <div className="kfs-sb-head"><span>Shop by category</span></div>;
            }
            let body = null;
            if (item.type === "recent") {
              body = (
                <>
                  <i className="bi bi-clock-history" aria-hidden="true" />
                  <span className="kfs-sb-text">{item.label}</span>
                  <button type="button" className="kfs-sb-remove" aria-label={`Remove ${item.label} from recent searches`} onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.stopPropagation(); removeRecentSearch(item.label); setRecents(getRecentSearches()); }}>
                    <i className="bi bi-x" aria-hidden="true" />
                  </button>
                </>
              );
            } else if (item.type === "link") {
              body = (
                <>
                  <i className="bi bi-grid" aria-hidden="true" />
                  <span className="kfs-sb-text"><Highlight text={item.label} query={term} /></span>
                  <em>{item.hint}</em>
                </>
              );
            } else if (item.type === "suggest") {
              body = (
                <>
                  <i className="bi bi-lightbulb" aria-hidden="true" />
                  <span className="kfs-sb-text">Did you mean <b>{item.label}</b>?</span>
                </>
              );
            } else if (item.type === "product") {
              const p = item.product;
              body = (
                <>
                  {p.photo ? <img src={p.photo} alt="" width="40" height="52" loading="lazy" /> : <span className="kfs-sb-noimg" />}
                  <span className="kfs-sb-text">
                    <strong><Highlight text={p.title} query={term} /></strong>
                    {p.categories[0] && <small>{p.categories[0]}</small>}
                  </span>
                  <b className="kfs-sb-price">{money(p.price)}</b>
                </>
              );
            } else {
              body = (
                <>
                  <i className="bi bi-search" aria-hidden="true" />
                  <span className="kfs-sb-text">{item.count > 0 ? `See all ${item.count} ${item.count === 1 ? "result" : "results"} for “${item.label}”` : `Search for “${item.label}”`}</span>
                  <i className="bi bi-arrow-return-left kfs-sb-enter" aria-hidden="true" />
                </>
              );
            }
            const node =
              item.type === "product" || item.type === "link" ? (
                <Link {...common} href={item.type === "product" ? `/product/${item.product.id}` : item.href} onClick={(e) => { e.preventDefault(); activate(item); }}>{body}</Link>
              ) : (
                <div {...common} onClick={() => activate(item)}>{body}</div>
              );
            return <Fragment key={item.key}>{heading}{node}</Fragment>;
          })}
        </div>
      )}
    </form>
  );
}
