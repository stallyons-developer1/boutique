import { Suspense } from "react";
import type { Metadata } from "next";
import SearchResults from "@/components/search/SearchResults";

export const metadata: Metadata = {
  title: "Search",
  description: "Search the collection by name, category, colour or product code.",
};

export default function SearchPage() {
  return (
    <Suspense fallback={<main className="min-h-[70vh]" />}>
      <SearchResults />
    </Suspense>
  );
}
