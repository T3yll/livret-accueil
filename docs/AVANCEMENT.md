# Avancement du projet

État au 2 novembre 2026 (semaine 4 commencée). À lire en reprenant le projet (nouveau PC, nouvelle session).
Le contexte métier et les règles sont dans `CLAUDE.md` et les autres fichiers de `docs/`.

## Où on en est dans le planning

| Semaine | Livrable | État |
| --- | --- | --- |
| 1 · 2 → 8 nov. | Projet initialisé, base de données, admin hébergeurs et logements | ✅ Fait et testé |
| 2 · 9 → 15 nov. | Sections du livret, affichage voyageur FR/EN | ✅ Fait et testé |
| 3 · 16 → 22 nov. | Base d'adresses, carte, « ouvert aujourd'hui », coups de cœur | ✅ Fait et testé |
| 4 · 23 → 29 nov. | PWA hors connexion, QR codes, mise en ligne Vercel, DA appliquée | ✅ Fait, en ligne sur https://livret-accueil.vercel.app (domaine définitif à brancher) |
| 5 · 30 nov. → 13 déc. | Saisie des 30 adresses, livret de démo, rendez-vous avec 3 hébergeurs | 🔶 30 adresses, photos et coups de cœur saisis ; reste la vérification des horaires et les rendez-vous |

## Ce qui existe

- **Admin** (`/admin`, connexion par mot de passe, réservée aux comptes de la table `admins`) :
  hébergeurs, logements (photo, publication, slug régénérable, module bonnes adresses),
  sections du livret (ordre, activation, FR/EN, photos), base d'adresses (horaires par plages,
  fermetures, date de vérification, archivage), choix des adresses par logement et coups de cœur.
- **Livret voyageur** (`/g/<slug>` → `/fr/...` ou `/en/...`) : accueil, 7 sections, Wi-Fi copiable,
  contacts et urgences, itinéraire (Google Maps, Plans, Waze), bonnes adresses (liste, filtres,
  recherche, carte Leaflet, marchés par jour, fiche).
- **Hors connexion (PWA)** : `public/sw.js` (écrit à la main). À la première visite, toutes les pages du livret
  dans la langue courante et leurs fichiers JS/CSS sont enregistrées en arrière-plan ; ensuite, pages en
  « réseau d'abord » avec repli sur le cache au bout de 4 s. Photos et tuiles de carte : seulement celles déjà vues.
  Manifest par logement (`/<langue>/g/<slug>/manifest.webmanifest`), icônes générées depuis l'emblème
  (`/icons/…`), page `/offline.html`, bandeau « Hors connexion », invitation à l'installation (Android : bouton ;
  iPhone : marche à suivre). **Actif seulement en production** (`npm run build && npm start`).
- **QR codes** (fiche d'un logement dans l'admin) : aperçu, PNG 1024 px, SVG, carte A6 recto verso imprimable
  (`/admin/logements/<id>/carte-qr`). Le QR encode `NEXT_PUBLIC_SITE_URL/g/<slug>` (sans langue).
- **Emblème** : dessin unique dans `src/config/emblem.ts` (composant `Emblem`, icônes, carte QR).
- **Coups de cœur signés « Rémi »** : prénom, commune et photo dans `curator` (`src/config/brand.ts`) ;
  sans photo, un rond avec l'initiale (ajouter la photo dans `public/` puis renseigner `photo`).
  Carrousel « Les coups de cœur de Rémi » sur l'accueil du livret, cœurs terre cuite sur la carte (noms affichés
  en zoomant), mot signé sur la fiche résumée et la fiche.
- **Carte des bonnes adresses** : affichage par défaut, plein écran, contrôles flottants (retour et filtres en haut,
  « Liste » en bas à gauche, logement et position en bas à droite), position du voyageur en temps réel.
- **Base Supabase** (projet cloud `oeheumqsfmcqaiwisgxr`, région Europe) : 4 migrations dans
  `supabase/migrations/`, toutes appliquées (la 4e ajoute `places.photo_credit`). Aucun accès anonyme aux tables : le voyageur passe
  uniquement par la fonction `get_guide(slug)`.
- **Tests** : `npm test` (69 tests : calcul « ouvert aujourd'hui », règles d'accès RLS sur un
  Postgres embarqué, sections, distances…).

## Choix techniques à connaître

- Next.js 16.4 : `cacheComponents` désactivé (modèle de rendu classique), `proxy.ts` au lieu de `middleware.ts`.
- Formulaires admin : les actions renvoient la saisie (`values`) et le `<form>` est reconstruit
  à chaque réponse (`formKey`), sinon React 19 efface la saisie après une erreur.
- « Ouvert aujourd'hui » est calculé dans `src/lib/opening-hours.ts`, à l'heure de Paris, aussi côté navigateur
  (prévu pour le hors connexion). Horaires jamais vérifiés → « Horaires à vérifier ».
- `allowedDevOrigins` dans `next.config.ts` permet d'ouvrir le serveur de dev depuis un téléphone du même Wi-Fi.

## Données actuelles (base cloud)

- **Gîte de démonstration** (fictif), publié : `/g/demo4x7q-gite-de-demonstration`. Son slug est dans
  `supabase/seed.sql` : le régénérer depuis l'admin si le dépôt devient public.
- **30 adresses réelles** (sources : fiches des offices de tourisme, nov. 2026), toutes ajoutées au gîte de démo :
  6 restaurants, 4 producteurs, 7 marchés, 2 activités, 2 sorties en famille, 9 sites. Le détail et les sources
  des 20 ajoutées en semaine 5 sont dans `supabase/data/` (fichiers SQL rejouables, déjà appliqués).
- **Horaires : aucun n'est vérifié.** 9 fiches ont les horaires relevés sur les fiches touristiques (souvent
  contradictoires), les autres sont en « horaires inconnus ». Tout s'affiche « Horaires à vérifier » jusqu'à
  l'appel et au bouton « Horaires vérifiés aujourd'hui ». Points douteux : Musée de Préhistoire (fermé le mardi
  selon son site, pas selon la fiche), Aquarium (week-ends seulement en hiver ?), coordonnées approchées
  du marché couvert et de la cité médiévale de Sarlat.
- **Photos** : 16 adresses ont une photo libre de Wikimedia Commons (crédit affiché sous la photo). Sans photo :
  restaurants, producteurs, Lascaux IV (seule photo libre = Lascaux II), marchés couvert et de Sarlat.
- **Gîte de démo** : message d'accueil et 6 coups de cœur avec le mot de l'hôte (FR/EN), validés par Rémi.
  Contact encore fictif (`05 65 00 00 00`, `contact@example.com`) ; aucune adresse santé (Urgences à proximité vide).
- 4 adresses « TEST … à supprimer » archivées. Suppression définitive (éditeur SQL Supabase) :
  `delete from public.places where name like 'TEST % à supprimer';`

## Points non vérifiés ou à surveiller

- Avertissement « N archivée(s) » sur la fiche d'un logement.
- Un blocage unique (2,5 min) au premier enregistrement d'une section, jamais reproduit :
  probablement la première compilation en mode dev.
- Ce PC est en Node 22.
- **Service worker testé** dans Edge headless (serveur coupé : sections et fiches jamais ouvertes, filtres de la liste,
  repli sur l'accueil, page « Pas de connexion »). Le navigateur intégré de Claude bloque les service workers.
- QR codes vérifiés dans l'admin : aperçu, PNG 1024 px et SVG (décodés par un lecteur indépendant), carte A6
  exactement à 105 × 148 mm sans débordement, routes refusées sans connexion. En « Enregistrer au format PDF » :
  2 pages A6, fond crème compris. Sur imprimante de bureau, Chrome impose ses réglages (A6, marges, échelle,
  arrière-plan à régler à la main). **Pas encore fait** : un tirage papier.
- **Testé par Rémi sur téléphone le 2 novembre 2026**, sur le site en ligne : connexion admin, QR code scanné,
  livret en mode avion après une visite, ajout à l'écran d'accueil, bouton « Copier » du Wi-Fi. Tout fonctionne.
- Une adresse vue hors connexion affiche « ouvert aujourd'hui » recalculé à l'heure du téléphone.

## Reprendre sur un autre PC

```bash
git clone https://github.com/T3yll/livret-accueil.git
cd livret-accueil
npm install
cp .env.example .env.local   # remplir avec l'URL et la clé publique (Supabase → Connect)
npm run dev
```

Pour créer ou appliquer des migrations : `npx supabase login`, puis
`npx supabase link --project-ref oeheumqsfmcqaiwisgxr`.

## Mise en ligne (Vercel)

- Projet Vercel `livret-accueil`, relié au dépôt GitHub : chaque push sur `master` redéploie.
  Adresse : https://livret-accueil.vercel.app
- Variables (Vercel → Settings → Environment Variables) : `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL`. Ce sont des variables `NEXT_PUBLIC_` :
  intégrées au build, **toute modification demande un redéploiement**.
- Ne pas ajouter l'intégration Supabase de Vercel (elle créerait d'autres variables, voire une autre base).
- Vérifié en ligne : livret, adresses, photos (AVIF), manifest, icônes, service worker non mis en cache,
  hors connexion (20 pages enregistrées à la première visite).
- La connexion admin se fait par mot de passe : aucune URL de redirection Supabase n'est nécessaire.
  Quand le domaine sera choisi, mettre quand même Supabase → Authentication → URL Configuration → Site URL
  sur l'adresse définitive (utilisée dans les emails, par exemple mot de passe oublié).

## V2 en cours (voir `docs/BRIEF_V2.md`, démo prête le 5 décembre)

Fait au 9 novembre (plan validé par Rémi) :
- Migrations `20261201000100` et `20261201000200` appliquées : nouvelles catégories, section `prepare`, `hosts.display_names`,
  accueil vocal sur `properties`, infos pratiques sur `places`, audio autorisé dans le stockage, `get_guide` à jour.
- Coups de cœur : icône de catégorie et anneau terre cuite. Filtres regroupés : Coups de cœur, Manger, Visiter, Bouger,
  Enfants, Pratique (un filtre sans adresse est caché ; plus de « Tout »). Lascaux IV et le Musée passent en « site ».
- Admin : prénoms des hôtes, livraison, drive, réservation et précision ; pictogrammes sur la fiche.
- Mentions légales et confidentialité : `/g/<slug>/informations`, lien en bas de l'accueil du livret.
  **Texte à faire relire** (dont l'adresse de Vercel, écrite de mémoire).
- Dates de séjour : `stayStatus` (`opening-hours.ts`), `parseStay` (`stay.ts`), stockage local par livret (`use-stay.ts`),
  lien `?du=&au=` lu puis retiré de l'adresse, bandeau sur l'accueil, pastille en tête des filtres (Séjour, Aujourd'hui, Tout),
  jours d'ouverture sur les cartes, la fiche résumée et la fiche.
- Gîte de démo : prénoms des hôtes « Pascal et Brigitte ».

- Accueil de Rémi : fenêtre à la première ouverture (`welcome-intro.tsx`), une fois par livret, rouvrable depuis le portrait du
  carrousel ; note vocale et transcription saisies sur la fiche du logement dans l'admin (M4A, MP3 ou AAC).
- Audio hors connexion : `audioResponse` dans `sw.js`, fichier gardé entier et servi par morceaux (Range, exigé par Safari).
  Testé serveur coupé dans Edge avec un faux fichier. **À vérifier sur iPhone et Android avec les vraies notes.**

- Accueil : dates facultatives mais rappel visible sans dates (accueil, carte, liste).
- Préparer mon séjour : section `prepare` (fourni oui/non, machine à café, toilettes sèches, à ne pas oublier, gare et taxi),
  saisie dans l'admin, itinéraire en voiture repris de l'adresse ; encart « Arrivée dans N jours » en tête de l'accueil
  avant l'arrivée. Itinéraire retiré de l'accueil (toujours dans Arrivée et Préparer). Contenu d'exemple sur le gîte de démo.

- QR code vers une page : choix « Page ouverte par le QR » sur la fiche du logement (accueil, carte, ou une section) ;
  aperçu, PNG, SVG et carte A6 suivent ; la phrase du recto s'adapte. L'adresse reste sans langue (`/g/<slug>/places`).

- Horaires de l'hiver 2026-2027 relevés le 9 nov. sur les sites officiels pour 13 adresses (`supabase/data/2026-11-horaires-hiver.sql`,
  source par adresse) ; fermetures d'hiver pour Padirac, Cougnac, Forêt des Singes (dates de réouverture à confirmer).
  **Aucune adresse n'est marquée vérifiée** : Rémi confirme. Sans horaires trouvés : Le Grand Bleu (heures de fin absentes),
  La Chèvre et le Chou, Le Bacchus, Le Pot Occitan.

**Tous les points P1 sont développés.** Reste : validation des critères de la V2 sur de vrais téléphones, horaires et
fermetures des adresses (décidé : en dernier), domaine définitif avant d'imprimer les cartes.

**Décision de Rémi (9 nov.) : horaires et fermetures remplis en dernier, juste avant la démo.** D'ici là, toutes les
adresses restent « à vérifier » : le filtre séjour ne masque que les lieux ayant une fermeture saisie.
À prévoir avant le critère « les sites fermés l'hiver n'apparaissent pas ». Décidé : Itinéraire retiré de l'accueil au profit de « Préparer mon séjour » ;
pastille de séjour en tête des filtres de la carte (Séjour, Aujourd'hui, Tout) ; `is_experience` reporté en P2.

### P2 (plan et migration validés par Rémi le 9 nov.)

- Migration `20261201000300` appliquée, pour les trois P2 d'un coup : `places.is_experience` + table `place_events`
  (une ligne par date, heures et libellé facultatifs, lien de réservation par date) ; infos de randonnée sur `places`
  (`hike_duration_min`, `hike_distance_km`, `hike_difficulty`, `trail_url`) ; note vocale par section (`guide_sections.audio_path_*`,
  `transcript_*`) ; table `equipment_templates` (bibliothèque, copiée et non liée). RLS admin seulement ; `get_guide` expose
  les expériences et les dates à venir (la veille comprise, à cause du fuseau du serveur).
- **Expériences à vivre : fait.** Admin : case « C'est une expérience » et liste de dates sur la fiche de l'adresse, bouton
  « Répéter chaque semaine jusqu'au… », bouton pour retirer les dates passées. Voyageur (option 2 choisie par Rémi) : encart
  « À vivre pendant votre séjour » sous les coups de cœur, **seulement** avec des dates de séjour et au moins une date
  pendant le séjour (5 au plus ; une date pendant une fermeture du lieu est écartée) ; « Prochaines dates » sur la fiche.
  Testé côté voyageur avec une expérience temporaire (effacée). **Formulaire admin non testé dans le navigateur** (session
  admin expirée) : à essayer par Rémi. Reste à saisir : les vraies expériences de l'hiver et du printemps.
- **Randonnées : fait.** Filtre « Randonnées » à part (Bouger garde cheval et vélo) ; sans ce filtre, les randonnées
  sont cachées de la carte et de la liste (une recherche par nom les retrouve). Durée, distance « à pied » et difficulté
  à la place de l'état d'ouverture (liste, fiche résumée, fiche) ; bouton « Fiche du sentier et trace » ; « Point de
  départ » au lieu de « Y aller ». Admin : rubrique « Randonnée » visible seulement pour cette catégorie. Testé avec une
  randonnée temporaire (effacée). **8 randonnées saisies** (`supabase/data/2026-11-randonnees.sql`, fiches officielles
  Lot Tourisme, label Qualirando), rattachées au gîte de démo : de 1 h (landes du Frau) à 4 h (Causse Toujours).
  Départs = coordonnées des liens d'itinéraire des fiches, **à confirmer** ; difficulté ramenée à 3 niveaux.
- **Équipements à écouter : fait.** Fiche équipement : note vocale FR/EN + transcription (`VoiceNoteFields`), lecteur
  avant le mode d'emploi dans le livret, photo du bouton via les photos de la fiche. Hors connexion : `sw.js` reçoit
  maintenant une liste `audioUrls` (accueil + équipements, l'ancien `audioUrl` reste accepté).
  Bibliothèque : menu « Équipements » de l'admin (`/admin/equipements`), modèles créés de zéro ou depuis une fiche
  (« Enregistrer dans la bibliothèque »), ajoutés à un logement depuis la fiche du logement (« Ajouter depuis la
  bibliothèque ») : copie, pas de lien. Fichiers partagés par chemin (rien n'est supprimé du stockage).
  Testé côté voyageur avec une note temporaire (retirée). **Pas testé : les écrans admin (session expirée) et la mise
  en cache des notes d'équipement dans un vrai téléphone.** Bibliothèque vide : modèles à rédiger.

**Tous les points P2 sont développés.**

- Expériences de l'hiver saisies le 16 nov. (`supabase/data/2026-11-experiences-hiver.sql`, fiches officielles Lot Tourisme
  Occitanie et Dordogne-Périgord Tourisme ; pas d'Airbnb : conditions d'utilisation) : marché aux truffes de Lalbenque
  (mardis 1er déc. → 2 mars, fête les 29-30 janv.), Village de Noël de Gourdon (17 → 31 déc.), fête de la truffe de
  Sarlat (16-17 janv.), Fest'Oie de Sarlat (6-7 mars). Lalbenque et Gourdon : nouveaux lieux avec fermeture hors saison.
  Encart de l'accueil : les dates d'un même rendez-vous sont regroupées (« lun. 28 déc. → jeu. 31 déc. »).
  **À reconfirmer avant la démo** (programmes de Lalbenque et Gourdon pas encore publiés). Rien trouvé de daté au
  printemps ni pour Castelnaud et Marqueyssac à Noël 2026 (pages encore sur 2025-2026).
- Marchés aux truffes de la vallée de la Dordogne ajoutés le 16 nov. (`supabase/data/2026-11-marches-truffes.sql`) :
  Cuzance (12 déc., programme de la journée), Martel (19 déc., 16 janv., 13 févr.), Gramat (31 déc.), Souillac (30 janv.,
  emplacement place Saint-Martin à confirmer). Fermetures avant/après les dates. Saint-Céré écarté (trop loin).
  Printemps 2027 : rien de publié pour l'instant (fête des fromages de Rocamadour probablement le 16 mai, à la
  Pentecôte, mais non annoncée : non saisie). À rechercher de nouveau en février-mars.
- Langue (16 nov., décision de Rémi) : plus de choix de langue dans la fenêtre d'accueil ; le livret s'ouvre dans la
  langue du téléphone (en-tête Accept-Language, déjà lu par le proxy). Téléphone ni FR ni EN : anglais
  (`src/i18n/accept-language.ts`). Le bouton FR/EN reste en haut ; son choix (cookie) passe avant l'en-tête.
- **Vidéo d'accueil à la place de la note vocale** (16 nov., décision de Rémi) : migration `20261201000400`
  (`welcome_video_path_fr/en`, colonnes audio supprimées, MOV accepté, 50 Mo par fichier). Admin : « Vidéo d'accueil »
  sur la fiche du logement (`VideoInput`, réglages iPhone 720p / « Le plus compatible » rappelés). Livret : lecteur
  vertical dans la fenêtre d'accueil (`welcome-video.tsx`), rien de téléchargé avant lecture ; **pas de vidéo hors
  connexion** : sans réseau, le texte s'affiche. Testé avec un chemin factice (affichage seulement) : **lecture réelle à
  vérifier avec la vraie vidéo sur iPhone et Android**. Les anciennes notes vocales d'accueil restent dans le stockage.
  **Nouveau design (16 nov.)** : la vidéo occupe le haut de la fenêtre, bord à bord ; portrait et « Bonjour, je suis
  Rémi » posés sur l'image tant qu'elle ne joue pas ; grand bouton lecture, appui sur la vidéo pour la pause, fine barre
  d'avancement, pas de commandes natives. Hors connexion : retour au portrait et texte déplié.
- **Randonnées mises de côté par Rémi (16 nov.)** : départs à confirmer et coups de cœur à choisir plus tard.

Migrations : deux fichiers séparés quand une valeur d'enum est ajoutée puis utilisée. Elles sont datées après la
précédente (ordre imposé par Supabase), pas à la date réelle.

## Démo Gramat (voir `docs/BRIEF_DEMO_GRAMAT.md`, rendez-vous jeudi 3 décembre)

### Étape 1 — Import d'adresses en masse ✅ (30 nov.)

- Script `scripts/import-places.ts`, lancé en local : `npm run import:places -- data/places/<secteur>.csv [--dry-run]`.
  Il lit la clé `SUPABASE_SERVICE_ROLE_KEY` dans `.env.local` (jamais `NEXT_PUBLIC_`, jamais sur Vercel).
- Lecture du CSV, des horaires (`mon 09:00-12:00,14:00-18:00; tue-fri …; sun closed`) et des fermetures
  (`2026-11-03..2027-03-31; 2026-12-25`) dans `src/lib/place-import.ts`, avec ses tests.
- Géocodage quand lat/lng sont vides : le nom du lieu dans OpenStreetMap (Nominatim, 1 requête/s), puis l'adresse
  dans la Base Adresse Nationale (`data.geopf.fr/geocodage`), puis l'adresse dans OpenStreetMap, sinon le centre
  de la commune. Un résultat à plus de 15 km de la commune est écarté. Cache : `data/places/.geocode-cache.json`
  (ignoré par git).
- Relancer le script ne crée aucun doublon (clé : nom + commune, sans accents ni majuscules) et ne touche pas
  aux corrections faites dans l'admin : une colonne vide n'efface rien, une adresse qui a déjà une position
  n'est pas regéocodée, `hours_verified=false` garde la date de vérification, horaires et fermetures ne sont
  remplacés que si la colonne est remplie. Vérifié : la relance sur Gramat donne 54 adresses « inchangées ».
- Migration `20261201000500` : `places.source` et `places.internal_notes` (rubrique « Pour moi seulement »
  dans l'admin, jamais dans `get_guide`).
- **Gramat importé** : 52 adresses créées, Gouffre de Padirac et Forêt des Singes mises à jour (site, description,
  adresse ; Padirac passe en « Activité »). Toutes en « horaires à vérifier » : aucune n'a d'horaires vérifiés.
  22 adresses ont été retrouvées sur des sources publiques (Tourisme Occitanie, Gault&Millau, annuaires) et
  corrigées dans le CSV ; les adresses peu sûres sont signalées dans les notes internes.
- **Positions à corriger dans l'admin** (la relance ne les signale plus, d'où la liste ici) :
  - au centre de la commune : randonnée de l'Alzou (point de départ inconnu), La Quercynoise (ZA du Périé),
    Boulangerie Béziat, Lot en Vrac, Taxi AB Plus. Autoire et Loubressac : le centre du village est juste.
  - sur la bonne rue sans le numéro : La Cuisine d'Alain, Crêperie chez B.B., Pizzeria Les Gourmands,
    GT-LOC, Pharmacie du Causse, Remparts de Rocamadour, Les Graines de Clayrac, GAEC La Croix du Pech.
    Le marché (place de la Halle) est bien placé.
- **À vérifier par Rémi** : Taxi AB Plus (introuvable en ligne), Crêperie chez B.B. (peut-être fermée).

### Étape 2 — Logement de l'Hostellerie du Causse ✅ (30 nov.)

- **Type d'hébergement** (migration `20261201000600`) : `properties.kind` = `rental` (défaut) ou `hotel`, exposé par
  `get_guide`. Pour un hôtel, le livret dit « L'hôtel », « La réception », « Clé de la chambre », « L'hôtel n'a pas de
  Wi-Fi », « Votre hôtel / Voir l'hôtel » sur la carte, et la carte QR « Bienvenue » et « La réception ».
  Variantes suffixées `Hotel` dans `messages/*.json`, choisies par `kindKey()` (`src/lib/property-kind.ts`, testé).
  Admin : choix « Type d'hébergement » sur la fiche du logement.
- **Champs hôtel**, sans migration (données JSON des sections) : « Réception : horaires » dans la section Arrivée,
  « Petit-déjeuner » dans la section L'hôtel. Vides, ils ne s'affichent pas ; affichage vérifié avec des valeurs
  de test, retirées ensuite.
- **Script `scripts/create-property.ts`** (`npm run create:property -- data/properties/<prospect>.json [--dry-run]`) :
  hébergeur, logement, sections, modules, adresses (lignes des CSV de secteur + adresses en plus) triées par
  distance, coups de cœur. Le slug est écrit dans le JSON à la création ; une relance met à jour le même logement
  sans toucher aux coups de cœur et commentaires réglés dans l'admin (sauf ceux listés dans le fichier).
- **Hostellerie du Causse créée et publiée** : `/fr/g/kpexqh3m-hostellerie-du-causse` (fichier
  `data/properties/hostellerie-du-causse.json`). Informations publiques seulement : message d'accueil, section
  L'hôtel (31 chambres dont 1 PMR, parc, restaurant, piscine), contact de la réception. Arrivée, Wi-Fi, Départ :
  vides, donc masqués. 55 adresses rattachées (Gramat + marché aux truffes), 7 coups de cœur proposés par Claude,
  **à valider par Rémi** : Gouffre de Padirac, Moulin du Saut, Ferme Lacoste, Ô Comptoir des Saveurs, Marché de
  Gramat, Remparts de Rocamadour, Grottes de Lacave. **Pas de photo de couverture** pour l'instant.
- Vérifié sur 375 px en FR et EN : accueil, section L'hôtel, contacts (« La réception »), carte (« Votre hôtel »),
  le gîte de démo garde « Votre hôte ».
- **Next.js mis à jour en 16.4.6** (faille modérée du cache `use cache`, non utilisé ici) : `npm audit` sans faille,
  tests, lint et construction OK.

### Étape 3 — Carte QR de l'hôtel (3 déc.)

- Carte A6 recto verso de l'admin, vérifiée sur le site en ligne : 105 × 148 mm par face, rien ne dépasse, message
  d'accueil entier au verso, « La réception » et ses coordonnées, QR vers
  `livret-accueil.vercel.app/g/kpexqh3m-hostellerie-du-causse`. Rien à développer.
- Imprimée directement par Rémi (pas de fichier PDF gardé). Scan de la carte papier vérifié par Rémi sur iPhone et Android.
- La carte porte l'adresse `vercel.app` : elle reste valable après le branchement du domaine définitif, mais une
  carte de vrai mois d'essai sera à réimprimer avec le domaine.

### Avant le rendez-vous (3 déc.) — photos et horaires

- **Photos** : les 55 adresses de l'hôtel en ont une, toutes sous licence libre (Wikimedia Commons), crédit affiché.
  Lieu même quand il existe ; sinon photo de la commune (halle, église de Gramat…) ou du produit (fromage
  Rocamadour, noix) pour les fermes. Scripts `photos:find` puis `photos:apply` (choix manuels dans
  `data/photos/<slug>.choices.json`). Pas de photos Google ni des sites des commerces (droits).
- **Horaires** : 17 adresses complétées depuis des sources publiques et OpenStreetMap (source dans les notes
  internes), **non validées** : elles restent « à vérifier » jusqu'à validation par Rémi. Fermetures d'hiver saisies
  (Lacave, Rocher des Aigles, Forêt des Singes, centre aquarécréatif, Grand Couvent). Google bloque la lecture
  automatique (CAPTCHA) : les horaires restants sont à relever à la main.
- **Horaires dictés par Rémi (3 déc.)** : 18 adresses saisies et validées ; Béziat devenue Boulangerie C Romain,
  Chez B.B. devenue Crêperie Le Rozel ; Boucherie de la Halle, La Cuisine d'Alain, Les P'tits Virolos et Lot en Vrac
  archivés (fermés) ; GAEC La Croix du Pech, musée du coiffeur et office de tourisme fermés temporairement
  (fermeture saisie jusqu'au 31 déc. 2027, à raccourcir). Horaires des marchés aux truffes mis à jour en base
  (Cuzance, Gramat + 10 janv. 2027, Lalbenque 13 h 30-15 h 30, Martel, Souillac) ; **pas reportés** dans
  `supabase/data/2026-11-marches-truffes.sql`. Toutes les adresses de la base sont rattachées à l'hôtel (`all: true`).
- **Marchés aux truffes** passés en horaires réguliers le jour du marché, validés ; fermetures entre les dates
  (Martel complété entre ses trois samedis). **Photo de couverture de l'hôtel** : façade prise sur
  hostellerieducausse.com à la demande de Rémi, **accord du gérant à demander** (sinon la retirer).
  → Accord du gérant obtenu (8 déc.) pour toutes les photos de son site.

## Hostellerie du Causse : contenu du livret papier (8 déc., voir `docs/BRIEF_HOSTELLERIE_CONTENU.md`)

- **Blocs titrés génériques** dans toutes les sections (`guide_sections.data.blocks`, `src/lib/blocks.ts`, affichage
  `section-blocks.tsx`) : titre, texte, tableau « libellé → valeur » (numéro cliquable possible), icône Lucide,
  photo, lien (sans adresse = masqué : futur « Voir le menu »), liens vers des adresses du livret, repliable.
  Éditeur dans l'admin (page d'une section ; tableaux saisis « Libellé | valeur | numéro »). Quand une section a des
  blocs, ses photos passent après eux. Titre personnalisé possible pour toute section (« Titre (facultatif) »).
- **Migrations `20261208000100` et `0200`** : type de section `commitments` (« Nos engagements », icône Leaf), créé
  vide pour tous les logements (invisible tant qu'il est vide).
- **Wi-Fi** : champ « Connexion » (portail : nom et numéro de chambre) ; pas de bouton Copier sans mot de passe.
  **Urgences** : le 17 (police) ajouté à la liste commune.
- **Script `create-property`** : blocs (adresses citées par nom, photo par adresse web envoyée en WebP), photos de
  section par adresse web, fiches équipement (`equipment`, reconnues par leur nom).
- **Contenu de l'hôtel** (livret papier ; le FR fait foi, EN corrigé) : mot d'accueil ; L'hôtel = petit-déjeuner,
  tarifs (110/160/180 €, petit-déjeuner 15 €, taxe 1,44 € par personne et par nuit), restaurant (12 h-13 h 30,
  19 h-20 h 30), piscine (mai-octobre, 9 h-22 h), blanchisserie, enfants, services + ; Contacts = urgence direction
  06 08 83 92 38, appeler depuis la chambre et indicatifs (repliés) ; équipements Coffre-fort et Télévision (liste
  repliée) ; section « Ensemble, préservons notre belle région ». GR 6 : 13,2 km, 3 h 30, difficulté moyenne.
  Photos : site hostellerieducausse.com (accord du gérant). Gardé du site : réception 7 h-22 h, parking et bornes,
  bar, animaux, équipements des chambres.
- **Vérifié** sur 375 px en FR et EN (aucun texte français dans la version anglaise), hors connexion après une
  visite (Edge sans fenêtre, site en ligne : accueil, L'hôtel, Contacts, Wi-Fi, Équipements, Engagements), gîte inchangé,
  140 tests, construction de production.
- **À voir avec le gérant** : chaîne XXL et son code retirés de la page ; doublons de la liste télé du livret papier
  (29 deux fois, « 28 RMC Découverte » en plus du 24, « 29 Chérie 25 » non repris) ; 7 coups de cœur en plus des
  7 proposés (Le Lion d'Or, Cité religieuse, Rocher des Aigles, Delicatessens, Marché de Gourdon, Jardins de
  Marqueyssac, Aquarium du Périgord Noir), cochés hors script : à confirmer.

### Retours de Rémi (9 déc.)

- **Retour** depuis une page du livret ramène sur sa ligne du sommaire de l'accueil (ancres `livret-<page>`), plus en haut.
- **L'hôtel** : présentation et petit-déjeuner en cartes, comme les autres blocs.
- **Contacts utiles** réorganisés : l'hôte (appeler, e-mail, numéros des blocs « numéros seuls », ex. direction en
  cas d'urgence), puis urgences, santé à proximité, et enfin les blocs repliés (téléphone de la chambre, indicatifs).
- **Adresses** : le code postal et la commune ne sont plus répétés dans la rue (53 adresses corrigées en base ;
  l'import sépare désormais la rue, `splitAddress`, et géocode avec l'adresse complète).
- **Présentation de Rémi désactivable par logement** (migration `20261209000100`, `properties.curator_intro`,
  case dans la fiche du logement ; option `curator_intro` du script). Désactivée : la fenêtre d'accueil ne demande
  que les dates (et ne s'ouvre pas si elles sont déjà connues), le portrait des coups de cœur n'est plus cliquable.
  **Désactivée pour l'Hostellerie du Causse** (pas de vidéo pour l'instant ; le gérant la tournera aux beaux jours).

## Prochaine étape

0. **Démo Gramat** : vérifications de l'étape 5 ; accès hébergeur (étape 4) non commencé, donc pas montré. Photo de couverture et coups de cœur à valider.

1. Domaine définitif dans Vercel (`conciergerie-des-deux-vallees.fr` ou sous-domaine), DNS, puis
   `NEXT_PUBLIC_SITE_URL` mis à jour et redéploiement **avant d'imprimer les cartes QR**.
2. Tirage papier d'une carte QR avec l'adresse définitive, scannée avec un iPhone et un Android.
3. Vérifier les horaires des 30 adresses par téléphone (dont 15 ouvertes hors saison : critère de la V1).
4. Tester « ouvert aujourd'hui » à la main sur 10 adresses (critère de la V1).
5. Mentions légales et page de confidentialité accessibles depuis le livret (critère RGPD du cahier des charges).
6. Rendez-vous avec 3 hébergeurs, puis noter leurs retours.
