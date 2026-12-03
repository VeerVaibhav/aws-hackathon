"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, ChevronRight, Lock, Mail, MapPin, Rocket, Store } from "lucide-react";
import { createShop } from "@/lib/api";
import { supabase } from "@/lib/supabase";

const templates = [
  { id: "grid", name: "Grid View", description: "Card-based product browsing", color: "bg-emerald-500" },
  { id: "list", name: "List View", description: "Dense catalogue rows", color: "bg-sky-500" },
  { id: "dark", name: "Dark Mode", description: "Dark storefront with green accents", color: "bg-neutral-900" },
];

function slugify(value: string) {
  return value.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
}

export default function Onboarding() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [ownerId, setOwnerId] = useState("");
  const [shopName, setShopName] = useState("");
  const [location, setLocation] = useState("");
  const [template, setTemplate] = useState("grid");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [liveSlug, setLiveSlug] = useState("");

  const slug = useMemo(() => slugify(shopName), [shopName]);
  const inputClass =
    "w-full rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-4 pl-12 text-base text-neutral-900 outline-none transition-all focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100";

  const handleSignUp = async () => {
    setLoading(true);
    setMessage("");
    try {
      // Try to sign in first
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password.trim(),
      });

      if (signInError) {
        // If not found or invalid credentials, try to sign up
        if (signInError.message.includes("Invalid login credentials") || signInError.message.includes("not found")) {
          const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
            email: email.trim(),
            password: password.trim(),
          });

          if (signUpError) throw signUpError;
          if (!signUpData.user) throw new Error("Could not create account.");
          
          setOwnerId(signUpData.user.id);
          setStep(2);
          return;
        }
        throw signInError;
      }

      if (!signInData.user) throw new Error("Could not sign in.");
      setOwnerId(signInData.user.id);
      setStep(2);
    } catch (err: any) {
      setMessage(err.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  const launchShop = async () => {
    setLoading(true);
    setMessage("");
    try {
      const result = await createShop({
        owner_id: ownerId,
        shop_name: shopName.trim(),
        slug,
        template,
        location: location.trim() || undefined,
      });

      if (!result.success) throw new Error(result.error || "Could not create shop.");
      setLiveSlug(result.shop.slug);
      setStep(5);
    } catch (err: any) {
      setMessage(err.message || "Could not create shop.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-50 p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <span className="text-2xl font-black text-emerald-700">BaazarAI</span>
          <p className="mt-1 text-sm text-neutral-500">Set up your shop, then scan products in the app</p>
        </div>

        <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
          <div className="mb-8 flex gap-2">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className={`h-1.5 flex-1 rounded-full ${step >= item ? "bg-emerald-600" : "bg-neutral-200"}`} />
            ))}
          </div>

          {message && <p className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{message}</p>}

          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-black text-neutral-950">Create Account</h1>
                <p className="mt-1 text-neutral-500">Use your email and a password to get started.</p>
              </div>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-neutral-400" />
                <input className={inputClass} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" type="email" />
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-neutral-400" />
                <input className={inputClass} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Password (min 6 chars)" type="password" />
              </div>
              <button disabled={!email.trim() || !password.trim() || password.trim().length < 6 || loading} onClick={handleSignUp} className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 py-4 font-bold text-white disabled:bg-neutral-300">
                {loading ? "Creating account..." : "Continue"} <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-black text-neutral-950">Name Your Shop</h1>
                <p className="mt-1 text-neutral-500">This becomes your public store URL.</p>
              </div>
              <div className="relative">
                <Store className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-neutral-400" />
                <input className={inputClass} value={shopName} onChange={(event) => setShopName(event.target.value)} placeholder="Ramesh Kirana" />
              </div>
              {slug && <p className="rounded-lg bg-emerald-50 p-3 text-sm font-semibold text-emerald-700">/store/{slug}</p>}
              <button disabled={!slug} onClick={() => setStep(3)} className="w-full rounded-lg bg-emerald-600 py-4 font-bold text-white disabled:bg-neutral-300">Continue</button>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-black text-neutral-950">Add Location</h1>
                <p className="mt-1 text-neutral-500">Help customers find the shop.</p>
              </div>
              <div className="relative">
                <MapPin className="absolute left-4 top-5 h-5 w-5 text-neutral-400" />
                <textarea className="min-h-28 w-full resize-none rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-4 pl-12 text-base text-neutral-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" value={location} onChange={(event) => setLocation(event.target.value)} placeholder="LPU Main Gate, Phagwara" />
              </div>
              <button onClick={() => setStep(4)} className="w-full rounded-lg bg-emerald-600 py-4 font-bold text-white">Choose Template</button>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-black text-neutral-950">Choose Template</h1>
                <p className="mt-1 text-neutral-500">The app will publish products into this style.</p>
              </div>
              <div className="space-y-3">
                {templates.map((item) => (
                  <button key={item.id} onClick={() => setTemplate(item.id)} className={`flex w-full items-center gap-4 rounded-lg border p-4 text-left ${template === item.id ? "border-emerald-600 bg-emerald-50" : "border-neutral-200"}`}>
                    <span className={`h-10 w-10 rounded-md ${item.color}`} />
                    <span className="flex-1">
                      <span className="block font-bold text-neutral-950">{item.name}</span>
                      <span className="text-sm text-neutral-500">{item.description}</span>
                    </span>
                    {template === item.id && <CheckCircle2 className="h-5 w-5 text-emerald-700" />}
                  </button>
                ))}
              </div>
              <button disabled={loading} onClick={launchShop} className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 py-4 font-bold text-white disabled:bg-neutral-300">
                {loading ? "Creating..." : "Create Shop"} <Rocket className="h-5 w-5" />
              </button>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-5 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-700" />
              <h1 className="text-2xl font-black text-neutral-950">Shop Created</h1>
              <p className="text-neutral-500">Now open the Android app, scan your shelves, review products, and publish.</p>
              <p className="rounded-lg bg-neutral-50 p-3 text-sm font-semibold text-neutral-700">/store/{liveSlug}</p>
              <a href="#" className="inline-flex w-full justify-center rounded-lg bg-neutral-950 py-4 font-bold text-white">
                Android APK link coming from Expo EAS
              </a>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
