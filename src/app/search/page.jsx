import { Suspense } from "react";
import SearchResults from "@/components/store/SearchResults";

export async function generateMetadata({ searchParams }) {
  const params = await searchParams;
  const term = params?.q || params?.search || "";
  return {
    title: term ? `${term} | Kumar Fashion Store` : "Search | Kumar Fashion Store",
    description: term ? `Shop ${term} online from Kumar Fashion Store` : "Search products at Kumar Fashion Store",
    robots: { index: false, follow: true },
  };
}

export default function SearchPage() {
  return (
    <Suspense fallback={<main className="store-catalog store-search-results"><p className="store-empty">Searching…</p></main>}>
      <SearchResults />
    </Suspense>
  );
}
