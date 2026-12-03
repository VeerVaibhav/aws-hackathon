import Link from "next/link";

export default function StoreNotFound() {
  return (
    <main className="min-h-screen bg-neutral-50 flex items-center justify-center px-6">
      <div className="max-w-md text-center">
        <h1 className="text-3xl font-black text-neutral-950">This store is not available</h1>
        <p className="mt-3 text-neutral-500">
          The shop may still be private, or the link may be incorrect.
        </p>
        <Link
          href="/search"
          className="mt-8 inline-flex rounded-lg bg-neutral-950 px-5 py-3 text-sm font-bold text-white"
        >
          Search shops
        </Link>
      </div>
    </main>
  );
}
