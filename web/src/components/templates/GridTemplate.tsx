type Shop = {
  shop_name: string;
  location: string | null;
};

type Product = {
  id: string;
  name: string;
  brand: string | null;
  quantity: string | null;
  category: string | null;
  price: string | null;
  image_url: string | null;
};

export default function GridTemplate({ shop, products }: { shop: Shop; products: Product[] }) {
  return (
    <main className="min-h-screen bg-white">
      <section className="border-b border-neutral-200">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <p className="text-sm font-semibold text-emerald-700">BaazarAI Store</p>
          <h1 className="mt-2 text-3xl font-black text-neutral-950">{shop.shop_name}</h1>
          {shop.location && <p className="mt-1 text-neutral-500">{shop.location}</p>}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl grid-cols-1 gap-4 px-4 py-8 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((product) => (
          <article key={product.id} className="rounded-lg border border-neutral-200 bg-white p-4 shadow-sm">
            <div className="flex aspect-[4/3] items-center justify-center rounded-md bg-neutral-100">
              {product.image_url ? (
                <img src={product.image_url} alt={product.name} className="h-full w-full rounded-md object-cover" />
              ) : (
                <span className="text-sm font-semibold text-neutral-400">Product image</span>
              )}
            </div>
            <div className="mt-4">
              <p className="text-xs font-bold uppercase tracking-wide text-neutral-400">
                {product.category || "other"}
              </p>
              <h2 className="mt-1 text-lg font-bold text-neutral-950">{product.name}</h2>
              <p className="mt-1 text-sm text-neutral-500">
                {[product.brand, product.quantity].filter(Boolean).join(" · ") || "Available in store"}
              </p>
              <p className="mt-3 text-xl font-black text-emerald-700">{product.price || "Ask at shop"}</p>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
