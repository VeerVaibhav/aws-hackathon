import { notFound } from "next/navigation";
import GridTemplate from "@/components/templates/GridTemplate";
import ListTemplate from "@/components/templates/ListTemplate";
import DarkTemplate from "@/components/templates/DarkTemplate";
import { supabase } from "@/lib/supabase";

type StorePageProps = {
  params: Promise<{ slug: string }>;
};

export default async function StorefrontPage({ params }: StorePageProps) {
  const { slug: rawSlug } = await params;
  const slug = decodeURIComponent(rawSlug);

  const { data: shop, error: shopError } = await supabase
    .from("shops")
    .select("id, shop_name, slug, template, location, is_published")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();

  if (shopError || !shop) {
    notFound();
  }

  const { data: products, error: productsError } = await supabase
    .from("products")
    .select("id, name, brand, quantity, category, price, specs, image_url")
    .eq("shop_id", shop.id)
    .eq("is_verified", true)
    .order("created_at", { ascending: false });

  if (productsError) {
    notFound();
  }

  const props = { shop, products: products ?? [] };

  if (shop.template === "list") return <ListTemplate {...props} />;
  if (shop.template === "dark") return <DarkTemplate {...props} />;
  return <GridTemplate {...props} />;
}
