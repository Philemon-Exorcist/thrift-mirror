import { admin } from "@/lib/db";
export async function POST(req: Request) {
  const { itemId, name, phone } = await req.json();
  const p = String(phone).replace(/\D/g, "").replace(/^0/, "234");
  if (!String(name).trim() || p.length < 11 || p.length > 15) return Response.json({ error: "Enter your name and WhatsApp number." }, { status: 400 });
  const { data, error } = await admin().rpc("hold_item", { p_item: itemId, p_name: String(name).trim().slice(0, 60), p_phone: p });
  if (error) return Response.json({ error: error.message.includes("ACTIVE_HOLD") ? "You already hold another item." : "Someone got there first." }, { status: 409 });
  return Response.json({ until: data });
}
