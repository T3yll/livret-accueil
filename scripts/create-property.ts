// Crée ou met à jour le livret d'un prospect à partir d'un fichier JSON (data/properties/<prospect>.json) :
// hébergeur, logement, sections préremplies, modules, adresses rattachées et coups de cœur.
//
//   npm run create:property -- data/properties/hostellerie-du-causse.json --dry-run   (affiche, n'écrit rien)
//   npm run create:property -- data/properties/hostellerie-du-causse.json             (écrit dans la base)
//
// Local seulement, avec la clé service (SUPABASE_SERVICE_ROLE_KEY dans .env.local).
// À la première création, le slug public (non devinable) est écrit dans le fichier JSON : les relances
// mettent à jour le même logement. Comme pour l'import d'adresses, les corrections faites dans l'admin
// sont protégées : une valeur absente du JSON n'efface rien, et une adresse déjà rattachée garde son
// coup de cœur et son commentaire (seules les adresses listées dans « favorites » sont cochées).

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { distanceKm } from "../src/lib/distance";
import { parseCsv, placeKey } from "../src/lib/place-import";
import { sectionDataSchemas, type SectionType } from "../src/lib/sections";
import { generateSlug, SLUG_PATTERN } from "../src/lib/slug";
import { Constants, type Database } from "../src/types/database";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const file = args.find((a) => !a.startsWith("--"));
if (!file) {
  console.error("Usage : npm run create:property -- data/properties/<prospect>.json [--dry-run]");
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

// ---------- Fichier du prospect ----------
const text = z.string().trim().min(1).optional();
const sectionType = z.enum(Constants.public.Enums.section_type).exclude(["equipment"]);
// Contenu d'une section. Dans data.blocks, un bloc peut citer des adresses par nom (« places ») et une
// photo par adresse web (« photo_url ») : le script les traduit en identifiants et en fichiers envoyés.
// Les photos de section (« media ») se donnent aussi par adresse web.
const mediaSpec = z.object({ url: z.url(), alt_fr: text, alt_en: text });
const sectionSpec = z.object({
  title_fr: text,
  title_en: text,
  body_fr: text,
  body_en: text,
  data: z.record(z.string(), z.unknown()).optional(),
  media: z.array(mediaSpec).optional(),
});
const placeRef = z.object({ name: z.string().min(1), city: z.string().min(1), comment_fr: text, comment_en: text });

const specSchema = z.object({
  slug: z.string().regex(SLUG_PATTERN).nullable(),
  host: z.object({ name: z.string().min(1), contact_name: text, phone: text, email: text, notes: text, display_names: text }),
  property: z.object({
    name: z.string().min(1),
    kind: z.enum(Constants.public.Enums.property_kind),
    curator_intro: z.boolean().optional(), // false : pas de « Bonjour, je suis Rémi » à l'ouverture
    address: text,
    postal_code: text,
    city: text,
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    contact_phone: text,
    contact_email: z.email().optional(),
    welcome_fr: text,
    welcome_en: text,
    cover_photo_path: text,
    cover_photo_alt_fr: text,
    cover_photo_alt_en: text,
    status: z.enum(Constants.public.Enums.property_status),
  }),
  sections: z.partialRecord(sectionType, sectionSpec).default({}),
  // Fiches équipement (plusieurs) : reconnues par leur nom français.
  equipment: z.array(sectionSpec.extend({ title_fr: z.string().min(1) })).default([]),
  modules: z.array(z.string()).default([]),
  // all : toute la base d'adresses (archivées exceptées), en plus des CSV et des adresses listées.
  places: z.object({ all: z.boolean().default(false), csv: z.array(z.string()).default([]), extra: z.array(placeRef).default([]) }),
  favorites: z.array(placeRef).default([]),
});

// Les valeurs absentes (undefined) ne sont pas envoyées : elles n'effacent rien en base.
const defined = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;

async function main() {
  const raw = JSON.parse(readFileSync(file!, "utf8"));
  const spec = specSchema.parse(raw);
  const log = (line: string) => console.log(`${dryRun ? "[simulation] " : ""}${line}`);

  // ---------- Hébergeur ----------
  const { data: hosts, error: hostsError } = await db.from("hosts").select("id, name").ilike("name", spec.host.name);
  if (hostsError) throw new Error(hostsError.message);
  let hostId = hosts[0]?.id;
  const hostFields = defined({ ...spec.host });
  if (hostId) {
    log(`Hébergeur « ${spec.host.name} » : mis à jour`);
    if (!dryRun) await check(db.from("hosts").update(hostFields).eq("id", hostId));
  } else {
    log(`Hébergeur « ${spec.host.name} » : créé`);
    if (!dryRun) {
      const { data, error } = await db.from("hosts").insert({ name: spec.host.name, ...hostFields }).select("id").single();
      if (error) throw new Error(error.message);
      hostId = data.id;
    }
  }

  // ---------- Logement ----------
  const propertyFields = {
    ...defined({ ...spec.property }),
    published_at: spec.property.status === "published" ? new Date().toISOString() : null,
  };
  let propertyId: string | undefined;
  let slug = spec.slug;
  if (slug) {
    const { data, error } = await db.from("properties").select("id, published_at").eq("slug", slug).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new Error(`Aucun logement avec le slug ${slug} : retirez-le du fichier pour en créer un nouveau.`);
    propertyId = data.id;
    // Garde la date de première publication.
    if (data.published_at && spec.property.status === "published") propertyFields.published_at = data.published_at;
    log(`Logement « ${spec.property.name} » (${slug}) : mis à jour`);
    if (!dryRun) await check(db.from("properties").update({ ...propertyFields, host_id: hostId! }).eq("id", propertyId));
  } else {
    slug = generateSlug(spec.property.name);
    log(`Logement « ${spec.property.name} » : créé avec le slug ${slug}`);
    if (!dryRun) {
      const { data, error } = await db
        .from("properties")
        .insert({ ...propertyFields, name: spec.property.name, slug, host_id: hostId! })
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      propertyId = data.id;
      // Le slug est noté dans le fichier tout de suite : une relance mettra à jour ce logement.
      writeFileSync(file!, JSON.stringify({ ...raw, slug }, null, 2) + "\n");
    }
  }

  // ---------- Adresses de la base (pour les blocs qui en citent, puis pour la sélection) ----------
  const { data: places, error: placesError } = await db.from("places").select("id, name, city, lat, lng").is("archived_at", null);
  if (placesError) throw new Error(placesError.message);
  const byKey = new Map(places.map((p) => [placeKey(p.name, p.city), p]));

  // Photo donnée par adresse web → WebP 1600 px envoyé une fois (chemin tiré de l'adresse : relancer ne duplique rien).
  async function photoFromUrl(url: string): Promise<string> {
    const path = `properties/${propertyId}/content/${createHash("sha1").update(url).digest("hex").slice(0, 16)}.webp`;
    if (dryRun) return path;
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (livret-accueil)" } });
    if (!res.ok) throw new Error(`Photo introuvable (${res.status}) : ${url}`);
    const webp = await sharp(Buffer.from(await res.arrayBuffer())).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
    const { error } = await db.storage.from("media").upload(path, webp, { contentType: "image/webp", cacheControl: "31536000", upsert: true });
    if (error) throw new Error(`Envoi de la photo impossible : ${error.message}`);
    return path;
  }

  // Blocs : adresses citées par nom → identifiants ; photo_url → photo envoyée.
  async function resolveData(data: Record<string, unknown> | undefined) {
    if (!data || !Array.isArray(data.blocks)) return data;
    const blocks = [];
    for (const raw of data.blocks as Record<string, unknown>[]) {
      const { places: refs, photo_url, photo_alt_fr, photo_alt_en, ...block } = raw as Record<string, unknown> & {
        places?: { name: string; city: string }[];
        photo_url?: string;
        photo_alt_fr?: string;
        photo_alt_en?: string;
      };
      if (refs) {
        block.place_ids = refs.map((r) => {
          const place = byKey.get(placeKey(r.name, r.city));
          if (!place) throw new Error(`Adresse citée introuvable : ${r.name} (${r.city})`);
          return place.id;
        });
      }
      if (photo_url) block.photo = { path: await photoFromUrl(photo_url), alt_fr: photo_alt_fr, alt_en: photo_alt_en };
      blocks.push(block);
    }
    return { ...data, blocks };
  }

  async function resolveMedia(media: z.infer<typeof mediaSpec>[] | undefined) {
    if (!media) return undefined;
    const out = [];
    for (const m of media) out.push(defined({ path: await photoFromUrl(m.url), alt_fr: m.alt_fr, alt_en: m.alt_en }));
    return out;
  }

  // ---------- Sections (créées vides par la base à la création du logement) ----------
  type SectionSpec = z.infer<typeof sectionSpec>;
  for (const [type, content] of Object.entries(spec.sections) as [Exclude<SectionType, "equipment">, SectionSpec][]) {
    const fields = defined({ title_fr: content.title_fr, title_en: content.title_en, body_fr: content.body_fr, body_en: content.body_en });
    log(`Section ${type} : ${[...Object.keys(fields), ...Object.keys(content.data ?? {}), ...(content.media ? ["photos"] : [])].join(", ")}`);
    const resolved = await resolveData(content.data);
    const media = await resolveMedia(content.media);
    if (dryRun || !propertyId) continue;
    const { data: section, error } = await db
      .from("guide_sections")
      .select("id, data")
      .eq("property_id", propertyId)
      .eq("type", type)
      .maybeSingle();
    if (error || !section) throw new Error(`Section ${type} introuvable : ${error?.message ?? "absente"}`);
    // Données propres au type : fusionnées avec l'existant, puis validées comme dans l'admin.
    const data = sectionDataSchemas[type].parse({ ...(section.data as object), ...(resolved ?? {}) });
    await check(db.from("guide_sections").update({ ...fields, data, ...(media ? { media } : {}) }).eq("id", section.id));
  }

  // ---------- Fiches équipement (mises à jour par leur nom, sinon créées à la suite) ----------
  for (const item of spec.equipment) {
    const fields = defined({ title_fr: item.title_fr, title_en: item.title_en, body_fr: item.body_fr, body_en: item.body_en });
    const resolved = await resolveData(item.data);
    const media = await resolveMedia(item.media);
    if (dryRun || !propertyId) {
      log(`Équipement « ${item.title_fr} »`);
      continue;
    }
    const { data: existing } = await db
      .from("guide_sections")
      .select("id, position")
      .eq("property_id", propertyId)
      .eq("type", "equipment")
      .eq("title_fr", item.title_fr)
      .maybeSingle();
    const data = sectionDataSchemas.equipment.parse(resolved ?? {});
    if (existing) {
      log(`Équipement « ${item.title_fr} » : mis à jour`);
      await check(db.from("guide_sections").update({ ...fields, data, ...(media ? { media } : {}) }).eq("id", existing.id));
    } else {
      const { count } = await db.from("guide_sections").select("id", { count: "exact", head: true }).eq("property_id", propertyId);
      log(`Équipement « ${item.title_fr} » : créé`);
      await check(
        db.from("guide_sections").insert({ property_id: propertyId, type: "equipment", position: count ?? 0, ...fields, data, media: media ?? [] }),
      );
    }
  }

  // ---------- Modules ----------
  for (const key of spec.modules) {
    log(`Module « ${key} » activé`);
    if (!dryRun && propertyId) {
      await check(db.from("property_modules").upsert({ property_id: propertyId, module_key: key, is_active: true }));
    }
  }

  // ---------- Adresses ----------
  const wanted = [
    ...spec.places.csv.flatMap((csv) => parseCsv(readFileSync(csv, "utf8")).map((r) => ({ name: r.values.name, city: r.values.commune }))),
    ...spec.places.extra,
    ...spec.favorites,
  ];
  const missing: string[] = [];
  const selected = new Map<string, (typeof places)[number]>();
  for (const ref of wanted) {
    const place = byKey.get(placeKey(ref.name, ref.city));
    if (place) selected.set(place.id, place);
    else missing.push(`${ref.name} (${ref.city})`);
  }
  if (spec.places.all) for (const place of places) selected.set(place.id, place);
  const favorites = new Map(
    spec.favorites.flatMap((f) => {
      const place = byKey.get(placeKey(f.name, f.city));
      return place ? [[place.id, f] as const] : [];
    }),
  );

  // Ordre : du plus proche au plus loin du logement (les coups de cœur passent devant dans le livret).
  const origin = { lat: spec.property.lat, lng: spec.property.lng };
  const ordered = [...selected.values()].sort((a, b) => distanceKm(origin, a) - distanceKm(origin, b));
  const { data: linked } = propertyId
    ? await db.from("property_places").select("place_id").eq("property_id", propertyId)
    : { data: [] as { place_id: string }[] };
  const already = new Set((linked ?? []).map((l) => l.place_id));

  log(`Adresses : ${ordered.length} rattachées (${ordered.filter((p) => !already.has(p.id)).length} nouvelles), ${favorites.size} coups de cœur`);
  for (const f of favorites.values()) log(`  ♥ ${f.name}`);
  if (!dryRun && propertyId) {
    const rows = ordered.map((place, index) => {
      const favorite = favorites.get(place.id);
      return {
        property_id: propertyId!,
        place_id: place.id,
        position: index,
        ...(favorite ? defined({ is_favorite: true, comment_fr: favorite.comment_fr, comment_en: favorite.comment_en }) : {}),
      };
    });
    // Upsert par lots homogènes : les adresses sans coup de cœur gardent ce qui a été réglé dans l'admin.
    await check(db.from("property_places").upsert(rows.filter((r) => !("is_favorite" in r))));
    await check(db.from("property_places").upsert(rows.filter((r) => "is_favorite" in r)));
  }

  if (missing.length > 0) {
    console.log(`\nAdresses introuvables dans la base (${missing.length}) : lancez d'abord l'import du secteur.`);
    for (const m of missing) console.log(`  - ${m}`);
    process.exitCode = 1;
  }
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  console.log(`\nLivret : ${site}/fr/g/${slug}`);
}

async function check(query: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await query;
  if (error) throw new Error(error.message);
}

main().catch((e) => {
  console.error(`\nInterrompu : ${(e as Error).message}`);
  process.exit(1);
});
