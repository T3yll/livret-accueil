import { z } from "zod";
import type { Locale } from "@/i18n/routing";
import { localized } from "@/lib/localized";

// Blocs titrés d'une section (guide_sections.data.blocks) : tarifs, piscine, blanchisserie,
// téléphone de la chambre… Génériques, réutilisables par tout logement : seul le contenu change.
// Un bloc peut porter un texte, un tableau « libellé → valeur », une photo, un lien et des liens
// vers des adresses du livret ; il peut être replié (listes longues). Un bloc vide ne s'affiche pas.

// Icônes proposées (noms lucide-react, voir block-icons.ts côté affichage).
export const BLOCK_ICONS = [
  "info",
  "euro",
  "coffee",
  "utensils",
  "waves",
  "shirt",
  "baby",
  "sparkles",
  "phone",
  "tv",
  "lock",
  "droplet",
  "lightbulb",
  "recycle",
  "carrot",
  "footprints",
  "bus",
  "leaf",
  "car",
  "paw",
] as const;
export type BlockIcon = (typeof BLOCK_ICONS)[number];

const text = z.string().trim().optional().catch(undefined);
const https = z
  .string()
  .trim()
  .regex(/^https:\/\//)
  .optional()
  .catch(undefined);

const rowSchema = z.object({
  label_fr: text,
  label_en: text,
  value_fr: text,
  value_en: text,
  tel: z
    .string()
    .trim()
    .regex(/^\+?[\d\s.]{2,20}$/)
    .optional()
    .catch(undefined), // numéro à appeler en touchant la ligne
});

export const blockSchema = z.object({
  title_fr: text,
  title_en: text,
  body_fr: text,
  body_en: text,
  icon: z.enum(BLOCK_ICONS).optional().catch(undefined),
  collapsible: z.boolean().optional().catch(undefined),
  rows: z.array(rowSchema).optional().catch(undefined),
  photo: z
    .object({ path: z.string().min(1), alt_fr: text, alt_en: text })
    .optional()
    .catch(undefined),
  link: z
    .object({ url: https, label_fr: text, label_en: text })
    .optional()
    .catch(undefined),
  place_ids: z.array(z.uuid()).optional().catch(undefined), // adresses du livret liées au bloc
});

export type Block = z.infer<typeof blockSchema>;
export type BlockRow = z.infer<typeof rowSchema>;

// Lecture tolérante : un bloc mal formé est ignoré, les autres restent.
export const blocksSchema = z
  .array(z.unknown())
  .optional()
  .catch(undefined)
  .transform((items) =>
    (items ?? []).flatMap((item) => {
      const parsed = blockSchema.safeParse(item);
      return parsed.success ? [parsed.data] : [];
    }),
  );

const rowHasContent = (row: BlockRow, locale: Locale) =>
  Boolean(localized(row, "label", locale) || localized(row, "value", locale) || row.tel);

export function visibleRows(block: Block, locale: Locale): BlockRow[] {
  return (block.rows ?? []).filter((row) => rowHasContent(row, locale));
}

// Un bloc n'a d'intérêt que s'il dit quelque chose : un titre seul ne s'affiche pas.
export function isBlockEmpty(block: Block, locale: Locale): boolean {
  return !(
    localized(block, "body", locale) ||
    visibleRows(block, locale).length > 0 ||
    block.photo ||
    (block.link?.url && localized(block.link, "label", locale)) ||
    (block.place_ids?.length ?? 0) > 0
  );
}

export function visibleBlocks(blocks: Block[], locale: Locale): Block[] {
  return blocks.filter((block) => !isBlockEmpty(block, locale));
}

// Un texte saisi en français sans son équivalent anglais (signalé dans l'admin).
export function blocksMissingTranslation(blocks: Block[]): boolean {
  const missing = (fr?: string, en?: string) => Boolean(fr?.trim()) && !en?.trim();
  return blocks.some(
    (b) =>
      missing(b.title_fr, b.title_en) ||
      missing(b.body_fr, b.body_en) ||
      (b.rows ?? []).some((r) => missing(r.label_fr, r.label_en) || missing(r.value_fr, r.value_en)) ||
      missing(b.link?.label_fr, b.link?.label_en),
  );
}

// ---------- Saisie simplifiée des tableaux dans l'admin ----------
// Une ligne par rangée : « Libellé | valeur » ; un numéro à appeler en troisième colonne : « Libellé | valeur | 0608… ».

export function rowsToText(rows: BlockRow[] | undefined, lang: "fr" | "en"): string {
  return (rows ?? [])
    .map((r) => [r[`label_${lang}`] ?? "", r[`value_${lang}`] ?? "", r.tel ?? ""].join(" | ").replace(/( \| )+$/, ""))
    .join("\n");
}

export function textToRows(fr: string, en: string): BlockRow[] {
  const split = (s: string) =>
    s
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => line.split("|").map((cell) => cell.trim()));
  const frRows = split(fr);
  const enRows = split(en);
  return Array.from({ length: Math.max(frRows.length, enRows.length) }, (_, i) => {
    const [label_fr, value_fr, tel] = frRows[i] ?? [];
    const [label_en, value_en, telEn] = enRows[i] ?? [];
    return rowSchema.parse({
      label_fr: label_fr || undefined,
      value_fr: value_fr || undefined,
      label_en: label_en || undefined,
      value_en: value_en || undefined,
      tel: tel || telEn || undefined,
    });
  });
}
