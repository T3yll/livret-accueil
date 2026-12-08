-- Section « Nos engagements » (démarche responsable d'un hébergement). Fichier à part :
-- Postgres n'autorise pas l'usage d'une nouvelle valeur d'enum dans la transaction qui la crée.
-- Les blocs titrés (tarifs, piscine, téléphone de la chambre…) vivent dans guide_sections.data : pas de colonne.
alter type public.section_type add value 'commitments';
