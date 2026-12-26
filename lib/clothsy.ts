export async function clothsy(path: string, init: RequestInit = {}) {
  const r = await fetch("https://api.clothsyai.fabricvton.com/api/v1" + path, {
    ...init, cache: "no-store",
    headers: { Authorization: `Bearer ${process.env.CLOTHSY_API_KEY}`, ...init.headers },
  });
  if (!r.ok) throw new Error(`Clothsy ${r.status}: ${await r.text()}`);
  return r.json();
}
