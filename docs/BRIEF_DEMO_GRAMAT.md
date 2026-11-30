# Brief — Démo client à Gramat (rendez-vous jeudi 3 décembre, 15 h)

Le gérant de l'**Hostellerie du Causse** (hôtel 3 étoiles à Gramat) a répondu au questionnaire et accepté un rendez-vous. Objectif :
lui montrer **son propre guide**, déjà prérempli, sur son téléphone, avec une cinquantaine de bonnes
adresses autour de Gramat, puis lui proposer un mois d'essai gratuit.

Ce qui l'intéresse le plus : **les bonnes adresses, choisies par quelqu'un du coin**. Il est
sollicité par beaucoup d'outils de livret d'accueil : la différence doit se voir sur la carte.

**Délai : tout doit être en ligne et testé sur téléphone mercredi 2 décembre au soir.**
Avance dans l'ordre ci-dessous. Propose ton plan pour chaque étape avant de modifier le schéma.

---

## Étape 1 — Import d'adresses en masse (priorité 1)

Aujourd'hui les adresses (~30, autour de Gourdon) sont saisies une par une. Il faut pouvoir en
importer 50 d'un coup, et refaire l'opération pour chaque nouveau secteur.

- Script `scripts/import-places.ts` (lancé en local avec la clé service Supabase, jamais côté client)
  qui lit un fichier `data/places/<secteur>.csv`.
- Colonnes du CSV :
  `name, category, commune, address, lat, lng, phone, website, description_fr, description_en,
  opening_mode, hours, closures, hours_verified, source`
  - `category` : valeurs de l'enum `place_category` existant (vérifier si les catégories V2 —
    hiking, groceries, pharmacy, transport… — sont déjà en base ; sinon utiliser les catégories V1).
  - `opening_mode` : schedule | always | appointment | unknown.
  - `hours` : format lisible, ex. `mon 09:00-12:00,14:00-18:00; tue 09:00-12:00; sun closed`.
  - `closures` : périodes de fermeture, ex. `2026-11-03..2027-03-31` (fermeture hivernale).
  - `hours_verified` : true/false. **Si false, l'adresse s'affiche « horaires à vérifier »**,
    jamais « ouvert » par supposition (règle du CLAUDE.md).
  - `lat`/`lng` vides → géocoder l'adresse avec Nominatim (OpenStreetMap), 1 requête par seconde,
    User-Agent identifiant le projet, et afficher dans la console les adresses non trouvées.
- **Idempotent** : relancer le script met à jour au lieu de créer des doublons (clé : nom + commune).
- Mode `--dry-run` qui affiche ce qui serait créé ou modifié, sans écrire.
- Rapport final : créées, mises à jour, erreurs (ligne + raison).
- Tests vitest sur le parsing de `hours` et `closures`.

Le fichier `data/places/gramat.csv` est fourni (54 adresses). Les catégories V2 (hiking,
groceries, pharmacy, transport, kids_leisure, bike_rental) existent déjà en base : utiliser la
colonne `category` ; `category_v1` n'est qu'une solution de repli. Colonnes en plus :
`coup_de_coeur` (true pour les coups de cœur de Rémi sur ce logement), `notes` (pour Rémi,
**jamais affichée** au voyageur). Toutes les lignes sont `hours_verified=false` tant que Rémi
n'a pas vérifié : c'est voulu. Beaucoup d'adresses n'ont que « 46500 Gramat » ou « Place de la
Halle » : le géocodage les placera au centre-ville ; lister ces cas dans le rapport pour que Rémi
corrige leurs coordonnées.

## Étape 2 — Le logement de démo de l'hôtel

- Créer le logement « Hostellerie du Causse » (Gramat) via l'admin si c'est possible, sinon via un
  script `scripts/create-property.ts` réutilisable pour les prochains prospects.
- Slug public non devinable, comme les autres logements.
- Sections préremplies avec les informations publiques de l'hôtel (fournies par Rémi) ; les infos
  inconnues (Wi-Fi, codes, consignes) restent **vides**, donc **non affichées** côté voyageur.
- Rattacher les ~50 adresses de Gramat à ce logement (`property_places`), avec 5 à 8 marquées
  coup de cœur « de Rémi ».
- **Adapter le vocabulaire si le type de logement est un hôtel** : « chambre » plutôt que
  « logement », réception et horaires de réception, petit-déjeuner, parking. Si un champ de type
  d'hébergement n'existe pas, proposer le plus simple (pas de refonte).
- Distances des adresses calculées depuis les coordonnées de l'hôtel.

### Informations publiques de l'hôtel (site hostellerieducausse.com)

- Hostellerie du Causse, hôtel 3 étoiles, 31 chambres, dont une adaptée PMR.
- Route de Cahors, 46500 Gramat · 05 65 10 60 60 · contact@hostellerieducausse.com
- En bordure du village, dans un parc d'un hectare, au calme, loin des grands axes.
- Restaurant sur place (horaires non publiés).
- Piscine ouverte de mi-mai à mi-septembre selon la météo.
- Non publié, à laisser vide : horaires de réception, arrivée/départ, Wi-Fi, parking, animaux,
  petit-déjeuner. Rémi les complétera avec le gérant jeudi.
- Photos : ne pas reprendre celles du site sans accord. Utiliser une photo du territoire en attendant.

## Étape 3 — Carte QR imprimable pour ce logement

- Générer la carte A6 (recto/verso, voir la DA) pour ce logement, en PDF prêt à imprimer.
- Le QR pointe vers le guide de l'hôtel. Tester le scan sur 2 téléphones.

## Étape 4 — Accès hébergeur minimal (seulement si les étapes 1 à 3 sont finies mardi soir)

Rémi veut pouvoir dire « voici votre accès ». Version la plus petite possible :

- Connexion par lien magique (Supabase Auth), invitation créée par Rémi depuis l'admin.
- L'hébergeur ne voit **que son logement** (RLS) et peut modifier : message d'accueil, arrivée,
  Wi-Fi, équipements, départ, contact, et cocher/décocher ses coups de cœur parmi les adresses
  déjà rattachées.
- Il ne peut **pas** créer ni modifier les adresses de la base commune (`places`).
- Si ce n'est pas prêt et testé mercredi soir : on ne le montre pas. Rien de bancal en rendez-vous.

## Étape 5 — Vérifications avant le rendez-vous (mercredi soir)

- Parcours complet sur téléphone : scan du QR, accueil, préparer mon séjour, carte, filtre
  « ouvert pendant votre séjour », fiche d'une adresse, itinéraire.
- Passage en anglais : aucune chaîne en dur, pas de section vide.
- Mode avion après une première visite : le guide reste consultable.
- « Ouvert aujourd'hui » juste sur 10 adresses de Gramat (comparer avec les horaires réels).
- Temps de chargement correct en 4G faible (Chrome DevTools, profil « Slow 4G »).
- Mettre à jour `docs/AVANCEMENT.md`.

## Hors périmètre pour jeudi

Paiement, statistiques, multi-langues au-delà de FR/EN, nouvelles fonctions non listées ici.
