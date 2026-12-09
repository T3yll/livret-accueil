// Import d'adresses en masse depuis un CSV (data/places/<secteur>.csv).
//
//   npm run import:places -- data/places/gramat.csv --dry-run   (affiche, n'écrit rien)
//   npm run import:places -- data/places/gramat.csv             (écrit dans la base)
//
// Tourne en local seulement, avec la clé service Supabase (SUPABASE_SERVICE_ROLE_KEY dans .env.local,
// jamais préfixée NEXT_PUBLIC_). Relancer le script met à jour au lieu de créer des doublons
// (clé : nom + commune). Il protège les corrections faites dans l'admin :
//   - une colonne vide du CSV n'efface jamais une valeur en base ;
//   - une adresse qui a déjà des coordonnées n'est pas regéocodée ;
//   - hours_verified=false n'efface jamais une date de vérification ;
//   - horaires et fermetures ne sont remplacés que si leur colonne est remplie.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { parisDay } from "../src/lib/opening-hours";
import { distanceKm, fullAddress, parseCsv, parsePlaceRow, placeKey, PRECISE_RANK, type ImportedPlace } from "../src/lib/place-import";
import type { Database } from "../src/types/database";

// ---------- Arguments et connexion ----------
const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const file = args.find((a) => !a.startsWith("--"));
if (!file) {
  console.error("Usage : npm run import:places -- data/places/<secteur>.csv [--dry-run]");
  process.exit(1);
}

try {
  process.loadEnvFile(".env.local");
} catch {
  // variables déjà dans l'environnement
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY doivent être dans .env.local.");
  process.exit(1);
}
const db = createClient<Database>(url, serviceKey, { auth: { persistSession: false } });

// ---------- Géocodage Nominatim (1 requête par seconde, résultats gardés en cache) ----------
type Hit = { lat: number; lng: number; rank: number; label: string };
const CACHE_FILE = join(dirname(file), ".geocode-cache.json");
const cache: Record<string, Hit | null> = existsSync(CACHE_FILE) ? JSON.parse(readFileSync(CACHE_FILE, "utf8")) : {};
let lastCall = 0;

async function nominatim(params: Record<string, string>): Promise<Hit | null> {
  const key = JSON.stringify(params);
  if (key in cache) return cache[key];
  const wait = lastCall + 1100 - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCall = Date.now();
  const query = new URLSearchParams({ ...params, format: "jsonv2", limit: "1", countrycodes: "fr" });
  const res = await fetch(`https://nominatim.openstreetmap.org/search?${query}`, {
    headers: { "User-Agent": "livret-accueil-import/1.0", "Accept-Language": "fr" },
  });
  if (!res.ok) throw new Error(`Nominatim a répondu ${res.status}`);
  const [first] = (await res.json()) as { lat: string; lon: string; place_rank: number; display_name: string }[];
  const hit = first ? { lat: Number(first.lat), lng: Number(first.lon), rank: first.place_rank, label: first.display_name } : null;
  cache[key] = hit;
  mkdirSync(dirname(CACHE_FILE), { recursive: true });
  writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 1));
  return hit;
}

// Base Adresse Nationale (IGN, service public) : la référence pour les adresses françaises, y compris
// les lieux-dits de campagne qu'OpenStreetMap ne connaît pas. Type : numéro, rue (sans numéro) ou lieu-dit.
type BanHit = Hit & { type: "housenumber" | "street" | "locality" | "municipality"; city: string };
async function ban(address: string, postcode: string | null): Promise<BanHit | null> {
  const params = { q: address, ...(postcode ? { postcode } : {}) };
  const key = "ban:" + JSON.stringify(params);
  if (key in cache) return cache[key] as BanHit | null;
  const query = new URLSearchParams({ ...params, limit: "1" });
  const res = await fetch(`https://data.geopf.fr/geocodage/search?${query}`);
  if (!res.ok) throw new Error(`Géocodage BAN : réponse ${res.status}`);
  const { features } = (await res.json()) as {
    features: { geometry: { coordinates: [number, number] }; properties: { label: string; score: number; type: BanHit["type"]; city: string } }[];
  };
  const f = features[0];
  const hit =
    f && f.properties.score >= 0.5
      ? { lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], rank: 0, label: f.properties.label, type: f.properties.type, city: f.properties.city }
      : null;
  cache[key] = hit;
  mkdirSync(dirname(CACHE_FILE), { recursive: true });
  writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 1));
  return hit;
}

// Lieu nommé d'abord (« Gouffre de Padirac, Padirac » dans OpenStreetMap), puis l'adresse dans la Base
// Adresse Nationale, puis l'adresse dans OpenStreetMap, et en dernier recours le centre de la commune.
// Un résultat à plus de 15 km du centre de la commune est écarté (homonyme ailleurs).
async function geocode(place: ImportedPlace): Promise<{ hit: Hit; how: "nom" | "adresse" | "rue" | "commune" } | null> {
  const center = await nominatim({ city: place.city, ...(place.postal_code ? { postalcode: place.postal_code } : {}), country: "France" });
  const near = (hit: Hit | null) => hit && (!center || distanceKm(hit, center) <= 15);

  const byName = await nominatim({ q: `${place.name}, ${place.city}` });
  if (near(byName) && byName!.rank >= PRECISE_RANK) return { hit: byName!, how: "nom" };

  // Une adresse réduite au code postal et à la commune ne dit rien de plus que le centre.
  const street = place.address?.replace(/\b\d{5}\b/, "").replace(place.city, "").replace(/[\s,]+/g, "");
  if (place.address && street) {
    const fromBan = await ban(fullAddress(place), place.postal_code);
    if (fromBan && near(fromBan) && fromBan.type !== "municipality") {
      return { hit: fromBan, how: fromBan.type === "street" ? "rue" : "adresse" };
    }
    const byAddress = await nominatim({ q: fullAddress(place) });
    if (near(byAddress) && byAddress!.rank >= PRECISE_RANK) return { hit: byAddress!, how: "adresse" };
  }
  return center ? { hit: center, how: "commune" } : null;
}

// ---------- Import ----------
type Row = Database["public"]["Tables"]["places"]["Row"];
const FIELDS = [
  "category", "city", "postal_code", "address", "lat", "lng", "phone", "website",
  "description_fr", "description_en", "opening_mode", "hours_verified_at", "source", "internal_notes",
] as const;

const report = {
  created: [] as string[],
  updated: [] as string[],
  unchanged: [] as string[],
  errors: [] as string[],
  warnings: [] as string[],
  approximate: [] as string[],
  street: [] as string[],
  notFound: [] as string[],
};

async function main() {
  const records = parseCsv(readFileSync(file!, "utf8"));
  console.log(`${records.length} lignes lues dans ${file}${dryRun ? " (simulation : rien n'est écrit)" : ""}\n`);

  const { data: existing, error } = await db
    .from("places")
    .select("id, name, " + FIELDS.join(", "))
    .returns<(Pick<Row, "id" | "name"> & Pick<Row, (typeof FIELDS)[number]>)[]>();
  if (error) throw new Error(`Lecture des adresses impossible : ${error.message}`);
  const byKey = new Map(existing.map((p) => [placeKey(p.name, p.city), p]));
  const seen = new Set<string>();
  const today = parisDay(new Date()).date;

  for (const { line, values } of records) {
    const label = `ligne ${line} · ${values.name || "(sans nom)"}`;
    try {
      const place = parsePlaceRow(values);
      const key = placeKey(place.name, place.city);
      if (seen.has(key)) throw new Error("doublon dans le fichier (même nom et même commune)");
      seen.add(key);
      for (const w of place.warnings) report.warnings.push(`${label} : ${w}`);

      const current = byKey.get(key);
      let { lat, lng } = place;
      if (lat === null && current) ({ lat, lng } = current);
      if (lat === null) {
        const found = await geocode(place);
        if (!found) {
          report.notFound.push(`${label} (${place.address ?? place.city})`);
          throw new Error("coordonnées introuvables : remplir lat/lng dans le CSV");
        }
        ({ lat, lng } = found.hit);
        if (found.how === "rue") report.street.push(`${label} → ${found.hit.label} (rue trouvée, pas le numéro)`);
        if (found.how === "commune") report.approximate.push(`${label} → centre de ${place.city} (${place.address ?? "pas d'adresse"})`);
      }

      const wanted = {
        name: place.name,
        category: place.category,
        city: place.city,
        postal_code: place.postal_code,
        address: place.address,
        lat: lat!,
        lng: lng!,
        phone: place.phone,
        website: place.website,
        description_fr: place.description_fr,
        description_en: place.description_en,
        opening_mode: place.opening_mode,
        hours_verified_at: place.hours_verified ? (current?.hours_verified_at ?? today) : null,
        source: place.source,
        internal_notes: place.internal_notes,
      };

      if (!current) {
        report.created.push(label);
        if (!dryRun) {
          const { data, error } = await db.from("places").insert(wanted).select("id").single();
          if (error) throw new Error(error.message);
          await replaceSchedule(data.id, place);
        }
        continue;
      }

      // Mise à jour : seulement les valeurs remplies qui diffèrent de la base.
      const changes: Database["public"]["Tables"]["places"]["Update"] = {};
      for (const field of FIELDS) {
        const value = wanted[field];
        if (value !== null && value !== current[field]) (changes as Record<string, unknown>)[field] = value;
      }
      const scheduleChange = [place.hours && "horaires", place.closures && "fermetures"].filter(Boolean);
      if (Object.keys(changes).length === 0 && scheduleChange.length === 0) {
        report.unchanged.push(label);
        continue;
      }
      report.updated.push(`${label} : ${[...Object.keys(changes), ...scheduleChange].join(", ")}`);
      if (!dryRun) {
        if (Object.keys(changes).length > 0) {
          const { error } = await db.from("places").update(changes).eq("id", current.id);
          if (error) throw new Error(error.message);
        }
        await replaceSchedule(current.id, place);
      }
    } catch (e) {
      report.errors.push(`${label} : ${(e as Error).message}`);
    }
  }
}

async function replaceSchedule(placeId: string, place: ImportedPlace) {
  if (place.hours) {
    await check(db.from("place_opening_hours").delete().eq("place_id", placeId));
    if (place.hours.length > 0) await check(db.from("place_opening_hours").insert(place.hours.map((h) => ({ ...h, place_id: placeId }))));
  }
  if (place.closures) {
    await check(db.from("place_closures").delete().eq("place_id", placeId));
    if (place.closures.length > 0) await check(db.from("place_closures").insert(place.closures.map((c) => ({ ...c, place_id: placeId }))));
  }
}

async function check(query: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await query;
  if (error) throw new Error(`horaires ou fermetures non enregistrés : ${error.message}`);
}

function section(title: string, lines: string[]) {
  console.log(`\n${title} (${lines.length})`);
  for (const l of lines) console.log(`  - ${l}`);
}

main()
  .then(() => {
    const verb = dryRun ? "à créer" : "créées";
    section(`Adresses ${verb}`, report.created);
    section(`Adresses ${dryRun ? "à mettre à jour" : "mises à jour"}`, report.updated);
    console.log(`\nInchangées : ${report.unchanged.length}`);
    section("Positions approximatives, à corriger dans l'admin", report.approximate);
    section("Placées sur la bonne rue, sans le numéro : à vérifier", report.street);
    section("Adresses introuvables", report.notFound);
    section("Avertissements", report.warnings);
    section("Erreurs (ligne non importée)", report.errors);
    if (report.errors.length > 0) process.exitCode = 1;
  })
  .catch((e) => {
    console.error(`\nImport interrompu : ${(e as Error).message}`);
    process.exit(1);
  });
