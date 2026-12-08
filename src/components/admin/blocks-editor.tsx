"use client";

import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { BLOCK_ICONS, rowsToText, textToRows, type Block, type BlockIcon } from "@/lib/blocks";

// Libellés de l'admin pour les icônes des blocs.
const ICON_LABELS: Record<BlockIcon, string> = {
  info: "Information",
  euro: "Prix",
  coffee: "Petit-déjeuner, café",
  utensils: "Restaurant",
  waves: "Piscine",
  shirt: "Blanchisserie",
  baby: "Enfants",
  sparkles: "Services",
  phone: "Téléphone",
  tv: "Télévision",
  lock: "Coffre-fort",
  droplet: "Eau",
  lightbulb: "Énergie",
  recycle: "Déchets",
  carrot: "Produits locaux",
  footprints: "Balades",
  bus: "Transports",
  leaf: "Nature",
  car: "Voiture, parking",
  paw: "Animaux",
};

// Bloc en cours d'édition : les tableaux sont saisis en texte (« Libellé | valeur | numéro »).
type Draft = Omit<Block, "rows"> & { rows_fr: string; rows_en: string };

const toDraft = (b: Block): Draft => ({ ...b, rows_fr: rowsToText(b.rows, "fr"), rows_en: rowsToText(b.rows, "en") });

function toBlock({ rows_fr, rows_en, ...rest }: Draft): Block {
  const rows = textToRows(rows_fr, rows_en);
  return { ...rest, rows: rows.length > 0 ? rows : undefined };
}

const input = "min-h-11 w-full rounded-xl border border-border bg-surface px-3 py-2";
const labelClass = "text-sm font-semibold";

export function BlocksEditor({ initial }: { initial: Block[] }) {
  const [drafts, setDrafts] = useState<Draft[]>(() => initial.map(toDraft));
  const id = useId();

  const update = (i: number, patch: Partial<Draft>) => setDrafts((d) => d.map((b, j) => (j === i ? { ...b, ...patch } : b)));
  const move = (i: number, by: number) =>
    setDrafts((d) => {
      const next = [...d];
      const [item] = next.splice(i, 1);
      next.splice(i + by, 0, item);
      return next;
    });

  return (
    <fieldset className="flex max-w-3xl flex-col gap-4">
      <legend className="mb-2 font-heading text-2xl">Blocs</legend>
      <p className="text-sm text-muted">
        Petits encadrés titrés sous le texte de la section (ex. Tarifs, Piscine, Téléphone de la chambre). Un bloc
        sans texte, tableau, photo ni lien ne s&apos;affiche pas.
      </p>
      <input type="hidden" name="blocks" value={JSON.stringify(drafts.map(toBlock))} />

      {drafts.map((b, i) => {
        const f = (name: string) => `${id}-${i}-${name}`;
        return (
          <div key={i} className="flex flex-col gap-3 rounded-2xl border border-border p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold">Bloc {i + 1}</p>
              <div className="flex gap-1">
                <Button type="button" variant="secondary" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Monter le bloc">
                  <ArrowUp size={16} aria-hidden />
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={i === drafts.length - 1}
                  onClick={() => move(i, 1)}
                  aria-label="Descendre le bloc"
                >
                  <ArrowDown size={16} aria-hidden />
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setDrafts((d) => d.filter((_, j) => j !== i))}
                  aria-label="Supprimer le bloc"
                >
                  <Trash2 size={16} aria-hidden />
                </Button>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1">
                <span className={labelClass}>Titre (FR)</span>
                <input lang="fr" className={input} value={b.title_fr ?? ""} onChange={(e) => update(i, { title_fr: e.target.value })} />
              </label>
              <label className="flex flex-col gap-1">
                <span className={labelClass}>Title (EN)</span>
                <input lang="en" className={input} value={b.title_en ?? ""} onChange={(e) => update(i, { title_en: e.target.value })} />
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1" htmlFor={f("icon")}>
                <span className={labelClass}>Icône</span>
                <select
                  id={f("icon")}
                  className={input}
                  value={b.icon ?? ""}
                  onChange={(e) => update(i, { icon: (e.target.value || undefined) as BlockIcon | undefined })}
                >
                  <option value="">Aucune</option>
                  {BLOCK_ICONS.map((icon) => (
                    <option key={icon} value={icon}>
                      {ICON_LABELS[icon]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex min-h-11 items-center gap-3 self-end">
                <input
                  type="checkbox"
                  className="size-5 accent-primary"
                  checked={Boolean(b.collapsible)}
                  onChange={(e) => update(i, { collapsible: e.target.checked || undefined })}
                />
                <span>Replié (pour une longue liste)</span>
              </label>
            </div>
            <div className="grid gap-3 lg:grid-cols-2">
              <label className="flex flex-col gap-1">
                <span className={labelClass}>Texte (FR)</span>
                <textarea lang="fr" rows={4} className={input} value={b.body_fr ?? ""} onChange={(e) => update(i, { body_fr: e.target.value })} />
              </label>
              <label className="flex flex-col gap-1">
                <span className={labelClass}>Text (EN)</span>
                <textarea lang="en" rows={4} className={input} value={b.body_en ?? ""} onChange={(e) => update(i, { body_en: e.target.value })} />
              </label>
            </div>
            <div className="grid gap-3 lg:grid-cols-2">
              <label className="flex flex-col gap-1">
                <span className={labelClass}>Tableau (FR)</span>
                <textarea
                  lang="fr"
                  rows={4}
                  className={`${input} font-mono text-sm`}
                  value={b.rows_fr}
                  onChange={(e) => update(i, { rows_fr: e.target.value })}
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className={labelClass}>Table (EN)</span>
                <textarea
                  lang="en"
                  rows={4}
                  className={`${input} font-mono text-sm`}
                  value={b.rows_en}
                  onChange={(e) => update(i, { rows_en: e.target.value })}
                />
              </label>
            </div>
            <p className="text-sm text-muted">
              Tableau : une ligne par rangée, « Libellé | valeur ». Pour un numéro à appeler, ajoutez-le en troisième
              colonne : « Urgence | 06 08 83 92 38 | 0608839238 ».
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="flex flex-col gap-1 sm:col-span-3">
                <span className={labelClass}>Lien (facultatif, https://…)</span>
                <input
                  type="url"
                  className={input}
                  value={b.link?.url ?? ""}
                  onChange={(e) => update(i, { link: { ...b.link, url: e.target.value || undefined } })}
                />
              </label>
              <label className="flex flex-col gap-1 sm:col-span-3 lg:col-span-1">
                <span className={labelClass}>Texte du lien (FR)</span>
                <input lang="fr" className={input} value={b.link?.label_fr ?? ""} onChange={(e) => update(i, { link: { ...b.link, label_fr: e.target.value } })} />
              </label>
              <label className="flex flex-col gap-1 sm:col-span-3 lg:col-span-1">
                <span className={labelClass}>Link text (EN)</span>
                <input lang="en" className={input} value={b.link?.label_en ?? ""} onChange={(e) => update(i, { link: { ...b.link, label_en: e.target.value } })} />
              </label>
            </div>
            {(b.photo || (b.place_ids?.length ?? 0) > 0) && (
              <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
                {b.photo && (
                  <>
                    <span>Photo : {b.photo.alt_fr ?? b.photo.path}</span>
                    <Button type="button" variant="secondary" onClick={() => update(i, { photo: undefined })}>
                      Retirer la photo
                    </Button>
                  </>
                )}
                {(b.place_ids?.length ?? 0) > 0 && <span>{b.place_ids!.length} adresse(s) liée(s)</span>}
              </div>
            )}
          </div>
        );
      })}

      <div>
        <Button type="button" variant="secondary" onClick={() => setDrafts((d) => [...d, { rows_fr: "", rows_en: "" }])}>
          Ajouter un bloc
        </Button>
      </div>
    </fieldset>
  );
}
