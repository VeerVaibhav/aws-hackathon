const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:3000";

export async function createShop(params: {
  owner_id: string;
  shop_name: string;
  slug: string;
  template: string;
  location?: string;
}) {
  const res = await fetch(`${BACKEND_URL}/api/shop/create`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });

  return res.json();
}
