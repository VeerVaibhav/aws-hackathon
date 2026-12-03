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
  specs: string | null;
  image_url: string | null;
};

export default function ListTemplate({ shop, products }: { shop: Shop; products: Product[] }) {
  return (
    <main className="min-h-screen bg-neutral-50">
      <section className="bg-white">
        <div className="mx-auto max-w-5xl px-4 py-8">
          <p className="text-sm font-semibold text-emerald-700">BaazarAI Store</p>
          <h1 className="mt-2 text-3xl font-black text-neutral-950">{shop.shop_name}</h1>
          {shop.location && <p className="mt-1 text-neutral-500">{shop.location}</p>}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-6">
        <div className="divide-y divide-neutral-200 border-y border-neutral-200 bg-white">
          {products.map((product) => (
            <article key={product.id} className="flex gap-4 py-4">
              <div className="h-24 w-24 flex-shrink-0 rounded-md bg-neutral-100">
                {product.image_url && (
                  <img src={product.image_url} alt={product.name} className="h-full w-full rounded-md object-cover" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-wide text-neutral-400">
                  {product.category || "other"}
                </p>
                <h2 className="mt-1 text-lg font-bold text-neutral-950">{product.name}</h2>
                <p className="mt-1 text-sm text-neutral-500">
                  {[product.brand, product.quantity].filter(Boolean).join(" · ") || "Available in store"}
                </p>
                {product.specs && <p className="mt-2 text-sm text-neutral-600">{product.specs}</p>}
              </div>
              <p className="w-24 flex-shrink-0 text-right text-lg font-black text-emerald-700">
                {product.price || "Ask"}
              </p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
