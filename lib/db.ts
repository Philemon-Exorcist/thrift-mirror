import { createClient } from "@supabase/supabase-js";

export function dbIfConfigured() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !key || !/^https?:\/\//i.test(url)) return null;

  try {
    new URL(url);
  } catch {
    return null;
  }

  return createClient(url, key);
}

export function db() {
  const client = dbIfConfigured();
  if (!client) throw new Error("Set a valid NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.");
  return client;
}

export const admin = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
export type Item = { id: string; shop_id: string; title: string; price: number; image_url: string; sold: boolean; held_by: string | null; held_until: string | null };
export type ItemStatus = "Sold" | "On hold" | "Available";
export function state(item: Pick<Item, "sold" | "held_until">, now = Date.now()): ItemStatus {
  if (item.sold) return "Sold";
  return item.held_until && Date.parse(item.held_until) > now ? "On hold" : "Available";
}
export async function shrink(file: File): Promise<Blob> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1280 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = img.width * k; c.height = img.height * k;
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error("Unreadable photo"))), "image/jpeg", 0.85));
}
