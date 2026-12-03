"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Loader2, MapPin, Search, Store } from "lucide-react";
import { supabase } from "@/lib/supabase";

type ProductRow = {
  id: string;
  name: string;
  price: string | null;
  brand: string | null;
  shops:
    | {
    shop_name: string;
    slug: string;
    location: string | null;
  }
    | {
        shop_name: string;
        slug: string;
        location: string | null;
      }[]
    | null;
};

type GroupedResult = {
  shopName: string;
  slug: string;
  location: string;
  products: ProductRow[];
};

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(async () => {
      const q = query.trim();
      if (q.length < 2) {
        setRows([]);
        setError("");
        return;
      }

      setLoading(true);
      setError("");
      try {
        const { data, error: searchError } = await supabase
          .from("products")
          .select("id, name, price, brand, shops(shop_name, slug, location)")
          .textSearch("name", q, { type: "websearch" })
          .eq("is_verified", true)
          .limit(30);

        if (searchError) throw searchError;
        setRows((data as unknown as ProductRow[]) ?? []);
      } catch (err) {
        console.warn("[BazaarAI] Search failed:", err);
        setError("Search is unavailable right now. Please try again.");
        setRows([]);
      } finally {
        setLoading(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [query]);

  const groupedResults = useMemo(() => {
    const grouped = new Map<string, GroupedResult>();

    for (const row of rows) {
      const shop = Array.isArray(row.shops) ? row.shops[0] : row.shops;
      if (!shop) continue;
      const existing = grouped.get(shop.slug);
      if (existing) {
        existing.products.push(row);
      } else {
        grouped.set(shop.slug, {
          shopName: shop.shop_name,
          slug: shop.slug,
          location: shop.location || "Location not added",
          products: [row],
        });
      }
    }

    return Array.from(grouped.values());
  }, [rows]);

  return (
    <main className="min-h-screen bg-neutral-50">
      <section className="sticky top-0 z-10 border-b border-neutral-200 bg-white">
        <div className="mx-auto max-w-4xl px-4 py-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              placeholder="Search products like Maggi, Dettol, Dairy Milk..."
              className="w-full rounded-lg border border-neutral-200 bg-neutral-50 py-4 pl-12 pr-12 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              autoFocus
            />
            {loading && <Loader2 className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 animate-spin text-emerald-600" />}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-sm font-black uppercase tracking-wide text-neutral-500">
            {query.trim() ? `Results for "${query.trim()}"` : "Search local stores"}
          </h1>
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700">
            <MapPin className="h-4 w-4" />
            Hyperlocal
          </span>
        </div>

        {error && <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}

        <div className="space-y-8">
          {groupedResults.map((result) => (
            <article key={result.slug}>
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100">
                    <Store className="h-5 w-5 text-emerald-700" />
                  </div>
                  <div>
                    <h2 className="font-bold text-neutral-950">{result.shopName}</h2>
                    <p className="text-xs text-neutral-500">{result.location}</p>
                  </div>
                </div>
                <Link href={`/store/${result.slug}`} className="inline-flex items-center gap-1 text-sm font-bold text-emerald-700">
                  Visit Store <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {result.products.map((product) => (
                  <div key={product.id} className="rounded-lg border border-neutral-200 bg-white p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-neutral-400">{product.brand || "Product"}</p>
                    <h3 className="mt-1 font-bold text-neutral-950">{product.name}</h3>
                    <p className="mt-2 text-lg font-black text-emerald-700">{product.price || "Ask at shop"}</p>
                  </div>
                ))}
              </div>
            </article>
          ))}

          {query.trim().length > 1 && !loading && groupedResults.length === 0 && !error && (
            <div className="rounded-lg border border-neutral-200 bg-white p-10 text-center text-neutral-500">
              No verified products found for "{query.trim()}".
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
