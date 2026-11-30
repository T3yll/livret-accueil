-- Import d'adresses en masse (scripts/import-places.ts) : provenance de l'information et notes de Rémi.
-- Ces deux colonnes ne sont pas ajoutées à get_guide : le voyageur ne les voit jamais.
alter table public.places
  add column source         text,
  add column internal_notes text;

comment on column public.places.source is 'Provenance de l''information (site, office de tourisme…). Admin seulement.';
comment on column public.places.internal_notes is 'Notes de Rémi, jamais affichées au voyageur.';
