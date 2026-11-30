"use client";

import { useActionState, useState } from "react";
import { CATEGORY_LABELS, HIKE_DIFFICULTY_LABELS, OPENING_MODE_LABELS } from "@/components/admin/place-labels";
import { SinglePhotoInput } from "@/components/admin/single-photo-input";
import { Button } from "@/components/ui/button";
import { Field, Select, TextArea } from "@/components/ui/field";
import { formKey, initialFormState, initialValue, type FormState } from "@/lib/forms";
import { parseJsonField, type ClosuresInput, type EventsInput, type HoursInput } from "@/lib/place-schedule";
import type { Enums, Tables } from "@/types/database";
import { savePlace } from "./actions";
import { ClosuresEditor, EventsEditor, HoursEditor } from "./schedule-editor";

type Props = {
  place?: Tables<"places">;
  hours: HoursInput;
  closures: ClosuresInput;
  events: EventsInput;
  today: string; // date du jour à Paris, pour le bouton « vérifié aujourd'hui »
};

export function PlaceForm({ place, hours, closures, events, today }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    savePlace.bind(null, place?.id ?? null),
    initialFormState,
  );
  const e = state.fieldErrors;
  const v = (name: keyof Tables<"places">) => initialValue(state, name, place?.[name] as string | number | null);

  return (
    <form key={formKey(state)} action={action} className="flex flex-col gap-8">
      <PlaceFields state={state} place={place} hours={hours} closures={closures} events={events} today={today} v={v} e={e} />

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pending}>
          {pending ? "Enregistrement…" : place ? "Enregistrer" : "Créer l'adresse"}
        </Button>
        {state.saved && !pending && (
          <p role="status" className="text-sm text-open">
            Modifications enregistrées.
          </p>
        )}
        {(state.error || Object.keys(e).length > 0) && (
          <p role="alert" className="text-sm text-favorite">
            {state.error ?? "Certains champs sont à corriger."}
          </p>
        )}
      </div>
    </form>
  );
}

function PlaceFields({
  state,
  place,
  hours,
  closures,
  events,
  today,
  v,
  e,
}: Props & { state: FormState; v: (name: keyof Tables<"places">) => string; e: Record<string, string> }) {
  const [mode, setMode] = useState(v("opening_mode") || "schedule");
  const [verifiedAt, setVerifiedAt] = useState(v("hours_verified_at"));
  const [category, setCategory] = useState(v("category"));

  // Après une erreur, les horaires repartent de la dernière saisie, pas de la base.
  const initialHours = state.values?.hours ? ((parseJsonField(state.values.hours) as HoursInput) ?? hours) : hours;
  const initialClosures = state.values?.closures
    ? ((parseJsonField(state.values.closures) as ClosuresInput) ?? closures)
    : closures;
  const initialEvents = state.values?.events ? ((parseJsonField(state.values.events) as EventsInput) ?? events) : events;

  return (
    <>
      <fieldset className="flex max-w-2xl flex-col gap-4">
        <legend className="mb-2 font-heading text-2xl">Identité</legend>
        <Field label="Nom" name="name" defaultValue={v("name")} error={e.name} required />
        <Select
          label="Catégorie"
          name="category"
          defaultValue={v("category")}
          onChange={(event) => setCategory(event.target.value)}
          error={e.category}
          required
        >
          <option value="" disabled>
            Choisir…
          </option>
          {(Object.keys(CATEGORY_LABELS) as Enums<"place_category">[]).map((key) => (
            <option key={key} value={key}>
              {CATEGORY_LABELS[key]}
            </option>
          ))}
        </Select>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Téléphone" name="phone" type="tel" defaultValue={v("phone")} />
          <Field label="Site web" name="website" type="url" defaultValue={v("website")} error={e.website} />
        </div>
        <Field
          label="Lien « Réserver » (facultatif)"
          name="booking_url"
          type="url"
          defaultValue={v("booking_url")}
          error={e.booking_url}
        />
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 font-heading text-2xl">Description</legend>
        <div className="grid gap-4 lg:grid-cols-2">
          <TextArea label="Français" name="description_fr" lang="fr" rows={4} defaultValue={v("description_fr")} />
          <TextArea label="English" name="description_en" lang="en" rows={4} defaultValue={v("description_en")} />
        </div>
      </fieldset>

      {category === "hiking" && (
        <fieldset className="flex max-w-2xl flex-col gap-4">
          <legend className="mb-2 font-heading text-2xl">Randonnée</legend>
          <p className="text-sm text-muted">
            Les randonnées n&apos;apparaissent pas sur la carte par défaut : le voyageur les trouve avec le filtre
            « Randonnées ». L&apos;adresse et les coordonnées ci-dessous sont celles du point de départ.
          </p>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field
              label="Durée (minutes)"
              name="hike_duration_min"
              inputMode="numeric"
              defaultValue={v("hike_duration_min")}
              error={e.hike_duration_min}
              hint="Ex. 150 pour 2 h 30"
            />
            <Field
              label="Distance (km)"
              name="hike_distance_km"
              inputMode="decimal"
              defaultValue={v("hike_distance_km")}
              error={e.hike_distance_km}
              hint="Ex. 8,5"
            />
            <Select label="Difficulté" name="hike_difficulty" defaultValue={v("hike_difficulty")} error={e.hike_difficulty}>
              <option value="">Non précisée</option>
              {(Object.keys(HIKE_DIFFICULTY_LABELS) as Enums<"hike_difficulty">[]).map((key) => (
                <option key={key} value={key}>
                  {HIKE_DIFFICULTY_LABELS[key]}
                </option>
              ))}
            </Select>
          </div>
          <Field
            label="Fiche officielle ou trace GPX"
            name="trail_url"
            type="url"
            defaultValue={v("trail_url")}
            error={e.trail_url}
            hint="Lien vers la fiche de l'office de tourisme, Visorando, ou un fichier GPX."
          />
        </fieldset>
      )}

      <fieldset className="flex max-w-2xl flex-col gap-4">
        <legend className="mb-2 font-heading text-2xl">Adresse</legend>
        <Field label="Adresse" name="address" defaultValue={v("address")} />
        <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
          <Field label="Code postal" name="postal_code" inputMode="numeric" defaultValue={v("postal_code")} />
          <Field label="Commune" name="city" defaultValue={v("city")} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Latitude" name="lat" inputMode="decimal" defaultValue={v("lat")} error={e.lat} required hint="Ex. 44.7372" />
          <Field label="Longitude" name="lng" inputMode="decimal" defaultValue={v("lng")} error={e.lng} required hint="Ex. 1.3833" />
        </div>
        <p className="text-sm text-muted">
          Coordonnées : sur openstreetmap.org, clic droit sur le lieu → « Afficher l&apos;adresse ».
        </p>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 font-heading text-2xl">Horaires</legend>
        <div className="max-w-md">
          <Select label="Type d'horaires" name="opening_mode" value={mode} onChange={(event) => setMode(event.target.value)}>
            {(Object.keys(OPENING_MODE_LABELS) as Enums<"opening_mode">[]).map((key) => (
              <option key={key} value={key}>
                {OPENING_MODE_LABELS[key]}
              </option>
            ))}
          </Select>
        </div>
        {mode === "schedule" ? (
          <HoursEditor initial={initialHours} error={e.hours} />
        ) : (
          // Les plages saisies restent dans le formulaire mais ne sont pas enregistrées hors mode « horaires ».
          <input type="hidden" name="hours" value={JSON.stringify(initialHours)} />
        )}
        <div className="flex max-w-md flex-wrap items-end gap-3">
          <div className="flex-1">
            <Field
              label="Horaires vérifiés le"
              name="hours_verified_at"
              type="date"
              value={verifiedAt}
              onChange={(event) => setVerifiedAt(event.target.value)}
              error={e.hours_verified_at}
              hint="Sans date, le livret affiche « horaires à vérifier »."
            />
          </div>
          <Button type="button" variant="secondary" onClick={() => setVerifiedAt(today)}>
            Aujourd&apos;hui
          </Button>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 font-heading text-2xl">Fermetures</legend>
        <ClosuresEditor initial={initialClosures} error={e.closures} />
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 font-heading text-2xl">Expérience à vivre</legend>
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            name="is_experience"
            defaultChecked={state.values ? state.values.is_experience === "on" : Boolean(place?.is_experience)}
            className="size-5 accent-primary"
          />
          <span>C&apos;est une expérience (soirée, atelier, visite spéciale…)</span>
        </label>
        <p className="max-w-2xl text-sm text-muted">
          Quand le voyageur a donné ses dates, l&apos;accueil du livret lui montre les expériences qui ont une date
          pendant son séjour. Les dates passées ne sont plus montrées.
        </p>
        <EventsEditor initial={initialEvents} error={e.events} today={today} />
      </fieldset>

      <fieldset className="flex max-w-2xl flex-col gap-2">
        <legend className="mb-2 font-heading text-2xl">Infos pratiques</legend>
        {(
          [
            ["delivers", "Livre à domicile"],
            ["has_drive", "Drive"],
            ["booking_required", "Sur réservation"],
          ] as const
        ).map(([name, label]) => (
          <label key={name} className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              name={name}
              defaultChecked={state.values ? state.values[name] === "on" : Boolean(place?.[name])}
              className="size-5 accent-primary"
            />
            <span>{label}</span>
          </label>
        ))}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Précision (FR)" name="practical_note_fr" defaultValue={v("practical_note_fr")} hint="Ex. : Livraison 7 €, le soir même" />
          <Field label="Précision (EN)" name="practical_note_en" lang="en" defaultValue={v("practical_note_en")} hint="Ex. : Delivery €7, same evening" />
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 font-heading text-2xl">Photo</legend>
        {place ? (
          <>
            <SinglePhotoInput
              name="photo_path"
              altNames={{ fr: "photo_alt_fr", en: "photo_alt_en" }}
              initialPath={v("photo_path")}
              initialAlt={{ fr: v("photo_alt_fr"), en: v("photo_alt_en") }}
              pathPrefix={`places/${place.id}/photo`}
            />
            <Field
              label="Crédit photo"
              name="photo_credit"
              defaultValue={v("photo_credit")}
              hint="Obligatoire pour une photo sous licence libre. Ex. : Photo : Jean Dupont, CC BY-SA 4.0, Wikimedia Commons"
            />
          </>
        ) : (
          <p className="text-sm text-muted">La photo s&apos;ajoute après la création de l&apos;adresse.</p>
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 font-heading text-2xl">Pour moi seulement</legend>
        <p className="text-sm text-muted">Jamais affiché au voyageur.</p>
        <Field label="Source" name="source" defaultValue={v("source")} hint="D'où vient l'information. Ex. : tourisme-occitanie.com" />
        <TextArea label="Notes internes" name="internal_notes" rows={3} defaultValue={v("internal_notes")} />
      </fieldset>
    </>
  );
}
