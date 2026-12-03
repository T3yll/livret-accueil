// Envoie les photos choisies (data/photos/<slug>.json, produit par find-place-photos.ts) vers Supabase Storage
// et renseigne photo_path, texte alternatif et crédit (affiché sur la fiche, obligatoire pour une licence libre).
//
//   npm run photos:apply -- <slug> [--dry-run]
//
// Choix : la première photo du lieu lui-même ; à défaut, une photo de la commune, en alternant pour que
// deux adresses voisines n'aient pas la même. Un fichier data/photos/<slug>.choices.json peut imposer un
// choix ({ "<nom de l'adresse>": <numéro de candidate, à partir de 0> }, un fichier Commons « File:… », ou null).
// Une adresse qui a déjà une photo n'est jamais modifiée.

import { existsSync, readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import type { Database } from "../src/types/database";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const slug = args.find((a) => !a.startsWith("--"));
if (!slug) {
  console.error("Usage : npm run photos:apply -- <slug> [--dry-run]");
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

type Candidate = { title: string; url: string; page: string; license: string; artist: string; how: string };
type Entry = { id: string; name: string; city: string | null; candidates: Candidate[] };

const found: Record<string, Entry> = JSON.parse(readFileSync(`data/photos/${slug}.json`, "utf8"));
const choicesFile = `data/photos/${slug}.choices.json`;
const choices: Record<string, number | string | null> = existsSync(choicesFile) ? JSON.parse(readFileSync(choicesFile, "utf8")) : {};

// Un fichier précis de Commons, avec sa licence et son auteur.
async function commonsFile(title: string): Promise<Candidate | undefined> {
  const query = new URLSearchParams({ action: "query", format: "json", titles: title, prop: "imageinfo", iiprop: "url|extmetadata", iiurlwidth: "1280" });
  const res = await fetch(`https://commons.wikimedia.org/w/api.php?${query}`, { headers: { "User-Agent": "livret-accueil-dev/1.0" } });
  const page = Object.values(((await res.json()) as { query: { pages: Record<string, { imageinfo?: { thumburl: string; descriptionurl: string; extmetadata?: Record<string, { value: string }> }[] }> } }).query.pages)[0];
  const info = page?.imageinfo?.[0];
  if (!info) return undefined;
  const strip = (h?: string) => (h ?? "").replace(/<[^>]+>/g, "").replace(/s+/g, " ").trim();
  return {
    title: title.replace(/^File:/, ""),
    url: info.thumburl.split("?")[0],
    page: info.descriptionurl,
    license: strip(info.extmetadata?.LicenseShortName?.value),
    artist: strip(info.extmetadata?.Artist?.value).slice(0, 80) || "auteur inconnu",
    how: "choisie",
  };
}

// « Gramat - Halle - 04.jpg » → « Gramat - Halle »
const caption = (title: string) =>
  title
    .replace(/\.[a-z]+$/i, "")
    .replace(/[\s_-]+\d+$/g, "")
    .replace(/[\s_-]+\d{8}[\s_]\d{6}$/, "")
    .replace(/_/g, " ")
    .trim();

async function main() {
  const turn = new Map<string, number>(); // rotation des photos de commune
  for (const entry of Object.values(found)) {
    const { data: place } = await db.from("places").select("photo_path").eq("id", entry.id).single();
    if (place?.photo_path) continue;

    let pick: Candidate | undefined;
    if (entry.name in choices) {
      const choice = choices[entry.name];
      pick = choice === null ? undefined : typeof choice === "string" ? await commonsFile(choice) : entry.candidates[choice];
    } else {
      pick = entry.candidates.find((c) => c.how === "nom");
      if (!pick) {
        const commune = entry.candidates.filter((c) => c.how === "commune");
        if (commune.length > 0) {
          const n = turn.get(entry.city ?? "") ?? 0;
          pick = commune[n % commune.length];
          turn.set(entry.city ?? "", n + 1);
        }
      }
    }
    if (!pick) {
      console.log(`- ${entry.name} : pas de photo`);
      continue;
    }

    const alt = caption(pick.title);
    const credit = `Photo : ${pick.artist}, ${pick.license}, Wikimedia Commons`;
    console.log(`${dryRun ? "[simulation] " : ""}${entry.name} ← ${pick.title} (${pick.how})`);
    if (dryRun) continue;

    const res = await fetch(pick.url, { headers: { "User-Agent": "livret-accueil-dev/1.0" } });
    if (!res.ok) {
      console.warn(`  téléchargement impossible (${res.status})`);
      continue;
    }
    // WebP 1280 px de large : léger pour la 4G de campagne.
    const webp = await sharp(Buffer.from(await res.arrayBuffer())).rotate().resize({ width: 1280, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
    const path = `places/${entry.id}/photo-${Date.now()}.webp`;
    const upload = await db.storage.from("media").upload(path, webp, { contentType: "image/webp", cacheControl: "31536000" });
    if (upload.error) {
      console.warn(`  envoi impossible : ${upload.error.message}`);
      continue;
    }
    const { error } = await db
      .from("places")
      .update({ photo_path: path, photo_alt_fr: alt, photo_alt_en: alt, photo_credit: credit })
      .eq("id", entry.id);
    if (error) console.warn(`  enregistrement impossible : ${error.message}`);
    await new Promise((r) => setTimeout(r, 1000));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
