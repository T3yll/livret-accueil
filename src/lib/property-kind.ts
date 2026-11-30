// Type d'hébergement : adapte quelques mots du livret (« L'hôtel », « La réception »…).
// Les textes concernés ont une variante suffixée « Hotel » dans messages/*.json ; les autres
// (Arrivée, Wi-Fi…) restent identiques.

export type PropertyKind = "rental" | "hotel";

const HOTEL_VARIANTS = new Set(["house", "keys", "noWifi", "host", "yourStay", "showStay", "welcome", "contact"]);

export function kindKey<K extends string>(key: K, kind: PropertyKind | null | undefined): K {
  return (kind === "hotel" && HOTEL_VARIANTS.has(key) ? `${key}Hotel` : key) as K;
}
