// Lecture des fichiers d'import d'adresses (data/places/<secteur>.csv), utilisée par
// scripts/import-places.ts. Fonctions pures, sans accès réseau ni base : testées avec vitest.

import { closuresSchema, hoursSchema, type ClosuresInput, type HoursInput } from "./place-schedule";
import { Constants } from "../types/database";

export { distanceKm } from "./distance";

// ============ CSV ============

export type CsvRecord = { line: number; values: Record<string, string> };

// CSV à virgules, guillemets doubles (« "" » pour un guillemet), retours à la ligne permis entre
// guillemets. `line` est la ligne du fichier où commence l'enregistrement, pour le rapport.
export function parseCsv(text: string): CsvRecord[] {
  const rows: { line: number; cells: string[] }[] = [];
  let cells: string[] = [];
  let cell = "";
  let quoted = false;
  let line = 1;
  let rowLine = 1;
  const src = text.replace(/^﻿/, "");

  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else {
        if (c === "\n") line++;
        cell += c;
      }
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      cells.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      cells.push(cell);
      rows.push({ line: rowLine, cells });
      cells = [];
      cell = "";
      line++;
      rowLine = line;
    } else cell += c;
  }
  if (cell !== "" || cells.length > 0) {
    cells.push(cell);
    rows.push({ line: rowLine, cells });
  }

  const nonEmpty = rows.filter((r) => r.cells.some((c) => c.trim() !== ""));
  const [header, ...data] = nonEmpty;
  if (!header) return [];
  const keys = header.cells.map((k) => k.trim());
  return data.map((r) => ({
    line: r.line,
    values: Object.fromEntries(keys.map((k, i) => [k, (r.cells[i] ?? "").trim()])),
  }));
}

// ============ Horaires ============

const DAYS: Record<string, number> = {
  mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6, sun: 7,
  lun: 1, mar: 2, mer: 3, jeu: 4, ven: 5, sam: 6, dim: 7,
};

function day(token: string): number {
  const d = DAYS[token.toLowerCase().slice(0, 3)];
  if (!d) throw new Error(`jour inconnu « ${token} »`);
  return d;
}

function hhmm(token: string): string {
  const m = /^(\d{1,2})[:h](\d{2})$/.exec(token.trim());
  if (!m) throw new Error(`heure invalide « ${token} »`);
  return `${m[1].padStart(2, "0")}:${m[2]}`;
}

// « mon 09:00-12:00,14:00-18:00; tue-fri 09:00-12:00; sun closed » → plages ISO (1 = lundi).
// Un jour absent est fermé. Les plages sont ensuite vérifiées comme dans l'admin (chevauchements…).
export function parseHours(text: string): HoursInput {
  const ranges: HoursInput = [];
  for (const part of text.split(";").map((p) => p.trim()).filter(Boolean)) {
    const m = /^([a-zéû]+)(?:\s*-\s*([a-zéû]+))?\s+(.+)$/i.exec(part);
    if (!m) throw new Error(`« ${part} » : attendu « jour 09:00-12:00 »`);
    const from = day(m[1]);
    const to = m[2] ? day(m[2]) : from;
    if (to < from) throw new Error(`« ${part} » : jours dans le désordre`);
    const spec = m[3].trim().toLowerCase();
    if (spec === "closed" || spec === "fermé" || spec === "ferme") continue;
    for (const range of spec.split(",").map((r) => r.trim()).filter(Boolean)) {
      const [opens, closes, extra] = range.split("-");
      if (!closes || extra !== undefined) throw new Error(`plage invalide « ${range} »`);
      for (let weekday = from; weekday <= to; weekday++) {
        ranges.push({ weekday, opens_at: hhmm(opens), closes_at: hhmm(closes) });
      }
    }
  }
  const checked = hoursSchema.safeParse(ranges);
  if (!checked.success) throw new Error(checked.error.issues[0]?.message ?? "horaires invalides");
  return checked.data;
}

// ============ Fermetures ============

// « 2026-11-03..2027-03-31; 2026-12-25 » → périodes (une date seule = un jour).
export function parseClosures(text: string): ClosuresInput {
  const closures = text
    .split(/[;,]/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((part) => {
      const [starts_on, ends_on = starts_on, extra] = part.split("..").map((d) => d.trim());
      if (extra !== undefined) throw new Error(`période invalide « ${part} »`);
      return { starts_on, ends_on, reason_fr: null, reason_en: null };
    });
  const checked = closuresSchema.safeParse(closures);
  if (!checked.success) throw new Error(checked.error.issues[0]?.message ?? "fermetures invalides");
  return checked.data;
}

// ============ Ligne d'adresse ============

const CATEGORIES = Constants.public.Enums.place_category;
const MODES = Constants.public.Enums.opening_mode;
type Category = (typeof CATEGORIES)[number];
type Mode = (typeof MODES)[number];

export type ImportedPlace = {
  name: string;
  category: Category;
  city: string;
  postal_code: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  phone: string | null;
  website: string | null;
  description_fr: string | null;
  description_en: string | null;
  opening_mode: Mode;
  hours: HoursInput | null; // null : colonne vide, on ne touche pas aux horaires existants
  closures: ClosuresInput | null;
  hours_verified: boolean;
  coup_de_coeur: boolean;
  source: string | null;
  internal_notes: string | null;
  warnings: string[];
};

const orNull = (v: string | undefined) => (v && v.trim() ? v.trim() : null);

function bool(v: string | undefined, column: string): boolean {
  const s = (v ?? "").trim().toLowerCase();
  if (["true", "1", "oui", "yes", "x"].includes(s)) return true;
  if (["false", "0", "non", "no", ""].includes(s)) return false;
  throw new Error(`${column} : « ${v} » au lieu de true/false`);
}

function coordinate(v: string | undefined, min: number, max: number, column: string): number | null {
  const s = orNull(v);
  if (s === null) return null;
  const n = Number(s.replace(",", "."));
  if (!Number.isFinite(n) || n < min || n > max) throw new Error(`${column} invalide « ${s} »`);
  return n;
}

// « Place de la Halle, 46500 Gramat » → rue « Place de la Halle » et code postal « 46500 ». Le livret affiche
// déjà « code postal commune » après la rue : les garder dans l'adresse les ferait apparaître deux fois.
export function splitAddress(raw: string | null): { address: string | null; postal_code: string | null } {
  if (!raw) return { address: null, postal_code: null };
  const postal_code = raw.match(/\b\d{5}\b/)?.[0] ?? null;
  const address = raw
    .replace(/,?\s*\b\d{5}\b.*$/, "")
    .replace(/[\s,]+$/, "")
    .trim();
  return { address: address || null, postal_code };
}

// Adresse complète, pour le géocodage : « Place de la Halle, 46500 Gramat ».
export function fullAddress(place: { address: string | null; postal_code: string | null; city: string | null }): string {
  return [place.address, [place.postal_code, place.city].filter(Boolean).join(" ")].filter(Boolean).join(", ");
}

// Une ligne du CSV → adresse prête à importer. Lève une erreur lisible si la ligne est inutilisable.
export function parsePlaceRow(values: Record<string, string>): ImportedPlace {
  const warnings: string[] = [];
  const name = orNull(values.name);
  if (!name) throw new Error("nom manquant");
  const city = orNull(values.commune);
  if (!city) throw new Error("commune manquante");

  // Catégorie V2 d'abord ; la colonne category_v1 ne sert qu'en secours.
  let category = values.category?.trim() as Category;
  if (!CATEGORIES.includes(category)) {
    const fallback = values.category_v1?.trim() as Category;
    if (!CATEGORIES.includes(fallback)) throw new Error(`catégorie inconnue « ${values.category} »`);
    warnings.push(`catégorie « ${values.category} » inconnue, « ${fallback} » utilisée`);
    category = fallback;
  }

  const mode = (values.opening_mode?.trim() || "unknown") as Mode;
  if (!MODES.includes(mode)) throw new Error(`opening_mode inconnu « ${values.opening_mode} »`);

  const lat = coordinate(values.lat, -90, 90, "lat");
  const lng = coordinate(values.lng, -180, 180, "lng");
  if ((lat === null) !== (lng === null)) throw new Error("lat et lng doivent être remplies ensemble");

  let website = orNull(values.website);
  if (website && !/^https?:\/\//.test(website)) {
    warnings.push(`site ignoré (doit commencer par https://) : ${website}`);
    website = null;
  }

  let hours: HoursInput | null = null;
  if (orNull(values.hours)) {
    try {
      hours = parseHours(values.hours);
    } catch (e) {
      throw new Error(`hours : ${(e as Error).message}`);
    }
  }
  let closures: ClosuresInput | null = null;
  if (orNull(values.closures)) {
    try {
      closures = parseClosures(values.closures);
    } catch (e) {
      throw new Error(`closures : ${(e as Error).message}`);
    }
  }
  if (hours && mode !== "schedule") warnings.push(`horaires ignorés : opening_mode vaut « ${mode} »`);

  const { address, postal_code } = splitAddress(orNull(values.address));
  return {
    name,
    category,
    city,
    postal_code,
    address,
    lat,
    lng,
    phone: orNull(values.phone),
    website,
    description_fr: orNull(values.description_fr),
    description_en: orNull(values.description_en),
    opening_mode: mode,
    hours: mode === "schedule" ? hours : null,
    closures,
    hours_verified: bool(values.hours_verified, "hours_verified"),
    coup_de_coeur: bool(values.coup_de_coeur, "coup_de_coeur"),
    source: orNull(values.source),
    internal_notes: orNull(values.notes),
    warnings,
  };
}

// Clé d'unicité : nom + commune, sans majuscules, accents, tirets ni espaces superflus.
export function placeKey(name: string, city: string | null): string {
  const norm = (s: string) =>
    s
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  return `${norm(name)}|${norm(city ?? "")}`;
}

// ============ Géocodage ============

// Rang Nominatim (place_rank) : 30 = bâtiment ou lieu nommé, 26-27 = rue, 16-20 = commune.
// En dessous de 26, le point est au centre de la commune : à corriger à la main.
export const PRECISE_RANK = 26;
