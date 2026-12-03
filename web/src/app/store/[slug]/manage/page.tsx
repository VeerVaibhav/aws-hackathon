"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ShoppingBag,
  Trash2,
  ArrowLeft,
  MapPin,
  Save,
  Globe,
  RefreshCw,
  CheckCircle2,
  Package,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

interface Product {
  id: string;
  name: string;
  price: string | null;
  brand: string;
  category: string;
  quantity: string;
  specs: string | null;
  is_verified: boolean;
}

interface Shop {
  id: string;
  shop_name: string;
  slug: string;
  location: string | null;
  template: string;
  is_published: boolean;
  owner_id: string;
}

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:3000";

export default function ManageStore() {
  const params = useParams();
  const slug = params.slug as string;
  const router = useRouter();

  const [shop, setShop] = useState<Shop | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [savingLocation, setSavingLocation] = useState(false);
  const [enrichingId, setEnrichingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tempLocation, setTempLocation] = useState("");
  const [editingLocation, setEditingLocation] = useState(false);

  // ─── Load shop + products ──────────────────────────────────────────────────

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Load shop
      const { data: shopData, error: shopErr } = await supabase
        .from("shops")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();

      if (shopErr) throw shopErr;
      if (!shopData) { setError("Shop not found."); return; }

      setShop(shopData);
      setTempLocation(shopData.location || "");

      // Load ALL products (including unverified) for the admin view
      const { data: productsData, error: prodErr } = await supabase
        .from("products")
        .select("*")
        .eq("shop_id", shopData.id)
        .order("created_at", { ascending: false });

      if (prodErr) throw prodErr;
      setProducts(productsData ?? []);
    } catch (err: any) {
      setError(err.message || "Failed to load shop data.");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => { loadData(); }, [loadData]);

  // ─── Publish shop ──────────────────────────────────────────────────────────

  const handlePublish = async () => {
    if (!shop) return;
    setPublishing(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/shop/${shop.id}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ owner_id: shop.owner_id }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || "Publish failed.");
      // Refresh to show updated state
      await loadData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setPublishing(false);
    }
  };

  // ─── Save location ─────────────────────────────────────────────────────────

  const handleSaveLocation = async () => {
    if (!shop) return;
    setSavingLocation(true);
    try {
      const { error } = await supabase
        .from("shops")
        .update({ location: tempLocation.trim() || null })
        .eq("id", shop.id);
      if (error) throw error;
      setShop({ ...shop, location: tempLocation.trim() || null });
      setEditingLocation(false);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSavingLocation(false);
    }
  };

  // ─── Enrich product price ──────────────────────────────────────────────────

  const handleEnrich = async (product: Product) => {
    setEnrichingId(product.id);
    try {
      const res = await fetch(`${BACKEND_URL}/api/enrich`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productName: product.name, productId: product.id }),
      });
      const data = await res.json();
      if (data.success && data.enriched) {
        setProducts((prev) =>
          prev.map((p) =>
            p.id === product.id
              ? { ...p, price: data.data.price, specs: data.data.specs }
              : p
          )
        );
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setEnrichingId(null);
    }
  };

  // ─── Verify product ────────────────────────────────────────────────────────

  const handleVerify = async (product: Product) => {
    try {
      await supabase
        .from("products")
        .update({ is_verified: !product.is_verified })
        .eq("id", product.id);
      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id ? { ...p, is_verified: !product.is_verified } : p
        )
      );
    } catch (err: any) {
      setError(err.message);
    }
  };

  // ─── Delete product ────────────────────────────────────────────────────────

  const handleDelete = async (productId: string) => {
    try {
      await supabase.from("products").delete().eq("id", productId);
      setProducts((prev) => prev.filter((p) => p.id !== productId));
    } catch (err: any) {
      setError(err.message);
    }
  };

  // ─── Render ────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50">
        <Loader2 className="w-10 h-10 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (error && !shop) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-neutral-50 p-8 text-center">
        <AlertCircle className="w-12 h-12 text-red-500" />
        <p className="text-red-600 font-semibold">{error}</p>
        <button onClick={loadData} className="text-emerald-600 underline font-semibold">Try again</button>
      </div>
    );
  }

  const verified = products.filter((p) => p.is_verified).length;

  return (
    <div className="min-h-screen bg-neutral-50 p-4 md:p-8">
      <div className="max-w-3xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push(`/store/${slug}`)}
              className="p-2 hover:bg-neutral-200 rounded-full transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-neutral-600" />
            </button>
            <div>
              <h1 className="text-xl font-black text-neutral-900">{shop?.shop_name}</h1>
              <p className="text-sm text-neutral-500">{verified} verified · {products.length} total products</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={loadData} className="p-2 hover:bg-neutral-200 rounded-full transition-colors" title="Refresh">
              <RefreshCw className="w-4 h-4 text-neutral-500" />
            </button>
            {shop?.is_published ? (
              <a
                href={`/store/${slug}`}
                target="_blank"
                className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-2 rounded-lg font-bold text-sm"
              >
                <Globe className="w-4 h-4" /> View Live
              </a>
            ) : (
              <button
                onClick={handlePublish}
                disabled={publishing || products.length === 0}
                className="flex items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-lg font-bold text-sm disabled:bg-neutral-300 hover:bg-emerald-700 transition-colors"
              >
                {publishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
                {publishing ? "Publishing…" : "Publish Store"}
              </button>
            )}
          </div>
        </div>

        {/* Error banner */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            {error}
            <button onClick={() => setError(null)} className="ml-auto font-bold">✕</button>
          </div>
        )}

        {/* Location card */}
        <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-600" />
              <span className="font-bold text-neutral-900 text-sm">Location</span>
            </div>
            {!editingLocation ? (
              <button onClick={() => setEditingLocation(true)} className="text-sm text-emerald-600 font-semibold hover:underline">Edit</button>
            ) : (
              <button
                onClick={handleSaveLocation}
                disabled={savingLocation}
                className="flex items-center gap-1 text-sm bg-emerald-600 text-white px-3 py-1 rounded-lg font-semibold"
              >
                {savingLocation ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />} Save
              </button>
            )}
          </div>
          {editingLocation ? (
            <textarea
              className="w-full text-sm border border-neutral-200 rounded-lg p-3 outline-none focus:ring-2 focus:ring-emerald-500 resize-none text-neutral-900 min-h-[80px]"
              value={tempLocation}
              onChange={(e) => setTempLocation(e.target.value)}
              placeholder="Enter shop address…"
              autoFocus
            />
          ) : (
            <p className="text-sm text-neutral-500">{shop?.location || "No location set"}</p>
          )}
        </div>

        {/* Products */}
        <div>
          <h2 className="font-black text-neutral-900 mb-3">
            Inventory
            <span className="ml-2 text-sm font-semibold text-neutral-400">
              (check ✓ to make visible on storefront)
            </span>
          </h2>

          {products.length === 0 ? (
            <div className="text-center py-20 bg-white border-2 border-dashed border-neutral-200 rounded-2xl">
              <ShoppingBag className="w-10 h-10 text-neutral-200 mx-auto mb-3" />
              <p className="text-neutral-500 text-sm">No products yet. Scan products in the app.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {products.map((p) => (
                <div
                  key={p.id}
                  className={`bg-white border rounded-2xl p-4 flex items-start gap-4 shadow-sm transition-all ${
                    p.is_verified ? "border-emerald-200" : "border-neutral-200"
                  }`}
                >
                  {/* Verify toggle */}
                  <button
                    onClick={() => handleVerify(p)}
                    className={`mt-0.5 flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                      p.is_verified
                        ? "bg-emerald-500 border-emerald-500"
                        : "border-neutral-300 hover:border-emerald-400"
                    }`}
                    title={p.is_verified ? "Unverify" : "Verify (make visible)"}
                  >
                    {p.is_verified && <CheckCircle2 className="w-4 h-4 text-white" />}
                  </button>

                  {/* Product info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-neutral-900 text-sm leading-snug">{p.name}</p>
                        <p className="text-xs text-neutral-400 mt-0.5">
                          {p.brand && <span>{p.brand} · </span>}
                          {p.quantity && <span>{p.quantity} · </span>}
                          <span className="capitalize">{p.category}</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        {/* Enrich button */}
                        <button
                          onClick={() => handleEnrich(p)}
                          disabled={enrichingId === p.id}
                          className="text-xs bg-neutral-100 hover:bg-neutral-200 text-neutral-600 px-2 py-1 rounded-lg font-semibold transition-colors disabled:opacity-50"
                          title="Fetch price from web"
                        >
                          {enrichingId === p.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Package className="w-3 h-3" />
                          )}
                        </button>
                        {/* Delete button */}
                        <button
                          onClick={() => handleDelete(p.id)}
                          className="text-xs bg-red-50 hover:bg-red-100 text-red-500 px-2 py-1 rounded-lg font-semibold transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    {/* Price / specs */}
                    {(p.price || p.specs) && (
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {p.price && (
                          <span className="text-xs bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded-full">
                            {p.price}
                          </span>
                        )}
                        {p.specs && (
                          <span className="text-xs text-neutral-500 truncate max-w-[200px]">{p.specs}</span>
                        )}
                      </div>
                    )}
                    {!p.price && (
                      <button
                        onClick={() => handleEnrich(p)}
                        disabled={enrichingId === p.id}
                        className="mt-1.5 text-xs text-emerald-600 hover:underline font-semibold disabled:opacity-50"
                      >
                        {enrichingId === p.id ? "Fetching price…" : "Fetch price →"}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
