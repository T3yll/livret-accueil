// Cherche des photos sous licence libre (Wikimedia Commons) pour les adresses d'un logement qui n'en ont pas.
//
//   npm run photos:find -- <slug du logement>
//
// Écrit data/photos/<slug>.json : pour chaque adresse, jusqu'à 4 photos candidates (lieu même, puis
// photos prises à proximité). Rien n'est envoyé : on choisit, puis scripts/apply-place-photos.ts envoie.

import { mkdirSync, writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/types/database";

const slug = process.argv[2];
if (!slug) {
  console.error("Usage : npm run photos:find -- <slug>");
  process.exit(1);
}
try {
  process.loadEnvFile(".env.local");
} catch {
  // variables déjà dans l'environnement
}
const db = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false },
});

const UA = "livret-accueil-dev/1.0";
const FREE = /^(cc[- ]by|cc0|public domain|pd|attribution|gfdl)/i;
type Candidate = { title: string; url: string; page: string; license: string; artist: string; width: number; height: number; how: string };

const strip = (html: string | undefined) => (html ?? "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

async function commons(params: Record<string, string>): Promise<Candidate[]> {
  const query = new URLSearchParams({
    action: "query",
    format: "json",
    prop: "imageinfo",
    iiprop: "url|extmetadata|size",
    iiurlwidth: "1280",
    ...params,
  });
  // Wikimedia limite le débit : une requête toutes les 2 s, et on patiente puis réessaie en cas de 429.
  let res: Response | null = null;
  for (let attempt = 0; attempt < 5; attempt++) {
    await new Promise((r) => setTimeout(r, 2000 + attempt * 5000));
    res = await fetch(`https://commons.wikimedia.org/w/api.php?${query}`, { headers: { "User-Agent": UA } });
    if (res.status !== 429) break;
  }
  if (!res || !res.ok) {
    console.warn(`  Commons : réponse ${res?.status}`);
    return [];
  }
  const json = (await res.json()) as { query?: { pages?: Record<string, { title: string; index?: number; imageinfo?: Record<string, unknown>[] }> } };
  const pages = Object.values(json.query?.pages ?? {}).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
  return pages.flatMap((p) => {
    const info = p.imageinfo?.[0] as
      | { thumburl: string; descriptionurl: string; width: number; height: number; extmetadata?: Record<string, { value: string }> }
      | undefined;
    if (!info) return [];
    const meta = info.extmetadata ?? {};
    const license = strip(meta.LicenseShortName?.value);
    const mime = /\.(jpe?g|png|webp)$/i.test(p.title);
    // Paysage ou carré, assez grand, licence libre : sinon on passe.
    if (!mime || !FREE.test(license) || info.width < 800 || info.width < info.height * 0.9) return [];
    return [
      {
        title: p.title.replace(/^File:/, ""),
        url: info.thumburl.split("?")[0],
        page: info.descriptionurl,
        license,
        artist: strip(meta.Artist?.value).slice(0, 80) || "auteur inconnu",
        width: info.width,
        height: info.height,
        how: "",
      },
    ];
  });
}

async function main() {
  const { data, error } = await db
    .from("property_places")
    .select("places!inner(id, name, city, category, lat, lng, photo_path), properties!inner(slug)")
    .eq("properties.slug", slug);
  if (error) throw new Error(error.message);
  const places = data.map((r) => r.places).filter((p) => !p.photo_path);
  console.log(`${places.length} adresses sans photo`);

  const out: Record<string, { id: string; name: string; city: string | null; category: string; candidates: Candidate[] }> = {};
  for (const place of places) {
    const found: Candidate[] = [];
    const add = (list: Candidate[], how: string) => {
      for (const c of list) if (!found.some((f) => f.url === c.url)) found.push({ ...c, how });
    };
    // 1. Le lieu lui-même, par son nom.
    add(await commons({ generator: "search", gsrnamespace: "6", gsrsearch: `${place.name} ${place.city ?? ""}`, gsrlimit: "6" }), "nom");
    // 2. Sinon la commune (ville, village) : photo d'ambiance, signalée comme telle.
    if (found.length < 3 && place.city) {
      add(await commons({ generator: "search", gsrnamespace: "6", gsrsearch: place.city, gsrlimit: "8" }), "commune");
    }
    out[place.id] = { id: place.id, name: place.name, city: place.city, category: place.category, candidates: found.slice(0, 6) };
    console.log(`${place.name} : ${found.slice(0, 4).map((c) => `[${c.how}] ${c.title}`).join(" | ") || "rien"}`);
  }
  mkdirSync("data/photos", { recursive: true });
  writeFileSync(`data/photos/${slug}.json`, JSON.stringify(out, null, 2) + "\n");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
