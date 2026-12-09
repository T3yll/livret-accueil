"use client";

import { curator } from "@/config/brand";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Select, TextArea } from "@/components/ui/field";
import { formKey, initialFormState, initialValue, type FormState } from "@/lib/forms";
import type { Tables } from "@/types/database";
import { saveProperty } from "./actions";
import { VideoInput } from "@/components/admin/video-input";
import { CoverPhotoInput } from "./cover-photo-input";

type Props = {
  property?: Tables<"properties">;
  hosts: Pick<Tables<"hosts">, "id" | "name">[];
  defaultHostId?: string;
};

export function PropertyForm({ property, hosts, defaultHostId }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveProperty.bind(null, property?.id ?? null),
    initialFormState,
  );
  const e = state.fieldErrors;

  return (
    <form key={formKey(state)} action={action} className="flex flex-col gap-8">
      <fieldset className="flex max-w-2xl flex-col gap-4">
        <legend className="mb-2 font-heading text-2xl">Identité</legend>
        <Select
          label="Hébergeur"
          name="host_id"
          defaultValue={initialValue(state, "host_id", property?.host_id ?? defaultHostId)}
          error={e.host_id}
          required
        >
          <option value="" disabled>
            Choisir…
          </option>
          {hosts.map((host) => (
            <option key={host.id} value={host.id}>
              {host.name}
            </option>
          ))}
        </Select>
        <Select
          label="Type d'hébergement"
          name="kind"
          defaultValue={initialValue(state, "kind", property?.kind ?? "rental")}
          hint="« Hôtel » adapte le livret : « L'hôtel », « La réception », « Clé de la chambre »…"
        >
          <option value="rental">Gîte, location, chambres d&apos;hôtes</option>
          <option value="hotel">Hôtel</option>
        </Select>
        <Field label="Nom du logement" name="name" defaultValue={initialValue(state, "name", property?.name)} error={e.name} required />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Téléphone de contact" name="contact_phone" type="tel" defaultValue={initialValue(state, "contact_phone", property?.contact_phone)} />
          <Field
            label="Email de contact"
            name="contact_email"
            type="email"
            defaultValue={initialValue(state, "contact_email", property?.contact_email)}
            error={e.contact_email}
          />
        </div>
      </fieldset>

      <fieldset className="flex max-w-2xl flex-col gap-4">
        <legend className="mb-2 font-heading text-2xl">Adresse</legend>
        <Field label="Adresse" name="address" defaultValue={initialValue(state, "address", property?.address)} />
        <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
          <Field label="Code postal" name="postal_code" inputMode="numeric" defaultValue={initialValue(state, "postal_code", property?.postal_code)} />
          <Field label="Commune" name="city" defaultValue={initialValue(state, "city", property?.city)} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Latitude"
            name="lat"
            inputMode="decimal"
            defaultValue={initialValue(state, "lat", property?.lat)}
            error={e.lat}
            hint="Ex. 44.7372"
          />
          <Field
            label="Longitude"
            name="lng"
            inputMode="decimal"
            defaultValue={initialValue(state, "lng", property?.lng)}
            error={e.lng}
            hint="Ex. 1.3833"
          />
        </div>
        <p className="text-sm text-muted">
          Coordonnées : sur openstreetmap.org, clic droit sur le logement → « Afficher l&apos;adresse ».
        </p>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 font-heading text-2xl">Message d&apos;accueil</legend>
        <div className="grid gap-4 lg:grid-cols-2">
          <TextArea label="Français" name="welcome_fr" lang="fr" rows={5} defaultValue={initialValue(state, "welcome_fr", property?.welcome_fr)} />
          <TextArea label="English" name="welcome_en" lang="en" rows={5} defaultValue={initialValue(state, "welcome_en", property?.welcome_en)} />
        </div>
        <label className="flex min-h-11 max-w-2xl items-start gap-3">
          <input
            type="checkbox"
            name="curator_intro"
            defaultChecked={state.values ? state.values.curator_intro === "on" : (property?.curator_intro ?? true)}
            className="mt-1 size-5 shrink-0 accent-primary"
          />
          <span>
            Présentation de {curator.name} à l&apos;ouverture du livret (« Bonjour, je suis {curator.name}. » et sa vidéo)
            <span className="block text-sm text-muted">
              Décochée : la fenêtre d&apos;accueil demande seulement les dates du séjour.
            </span>
          </span>
        </label>
      </fieldset>

      {property && (
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-2 font-heading text-2xl">Vidéo d&apos;accueil</legend>
          <div className="flex max-w-2xl flex-col gap-1 text-sm text-muted">
            <p>
              Regardée par le voyageur à la première ouverture du livret. 30 à 60 secondes, filmée en vertical, face caméra.
            </p>
            <p>
              Avant de filmer sur iPhone : Réglages → Appareil photo → Enregistrer une vidéo →{" "}
              <strong className="text-text">720p HD à 30 i/s</strong>, et Formats →{" "}
              <strong className="text-text">Le plus compatible</strong> (sinon certains Android ne la liront pas). 50 Mo
              au maximum. Pas de vidéo hors connexion : sans réseau, le voyageur voit le texte.
            </p>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="flex flex-col gap-4">
              <VideoInput
                name="welcome_video_path_fr"
                label="Vidéo en français"
                initialPath={initialValue(state, "welcome_video_path_fr", property.welcome_video_path_fr)}
                pathPrefix={`properties/${property.id}/welcome-video-fr`}
              />
              <TextArea
                label="Texte de la vidéo en français"
                name="welcome_transcript_fr"
                lang="fr"
                rows={5}
                defaultValue={initialValue(state, "welcome_transcript_fr", property.welcome_transcript_fr)}
                hint="Ce que vous dites dans la vidéo, pour ceux qui ne peuvent pas mettre le son ou n'ont pas de réseau."
              />
            </div>
            <div className="flex flex-col gap-4">
              <VideoInput
                name="welcome_video_path_en"
                label="Vidéo en anglais (facultative)"
                initialPath={initialValue(state, "welcome_video_path_en", property.welcome_video_path_en)}
                pathPrefix={`properties/${property.id}/welcome-video-en`}
              />
              <TextArea
                label="Texte de la vidéo en anglais"
                name="welcome_transcript_en"
                lang="en"
                rows={5}
                defaultValue={initialValue(state, "welcome_transcript_en", property.welcome_transcript_en)}
              />
            </div>
          </div>
        </fieldset>
      )}

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 font-heading text-2xl">Photo principale</legend>
        {property ? (
          <CoverPhotoInput property={property} state={state} />
        ) : (
          <p className="text-sm text-muted">La photo s&apos;ajoute après la création du logement.</p>
        )}
      </fieldset>

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pending}>
          {pending ? "Enregistrement…" : property ? "Enregistrer" : "Créer le logement"}
        </Button>
        {state.saved && !pending && (
          <p role="status" className="text-sm text-open">
            Modifications enregistrées.
          </p>
        )}
        {state.error && (
          <p role="alert" className="text-sm text-favorite">
            {state.error}
          </p>
        )}
      </div>
    </form>
  );
}
