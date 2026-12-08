# Brief — Contenu réel de l'Hostellerie du Causse (livret papier du gérant)

Le gérant de l'Hostellerie du Causse a validé le mois d'essai (puis un an) et a envoyé son **livret
papier** : tout ce qu'il contient doit apparaître dans son guide numérique. Une partie de ces
informations sert à son **classement par étoiles** : rien ne doit manquer.

- Source : `docs/sources/hostellerie-du-causse-livret-papier.txt` (texte extrait du .doc du gérant,
  mise en page approximative ; les tableaux téléphone et télévision y sont un peu décalés, les
  valeurs sont rappelées plus bas).
- Logement : `data/properties/hostellerie-du-causse.json`, script `npm run create:property`
  (voir `docs/AVANCEMENT.md`, Démo Gramat, étape 2). Le logement est déjà publié :
  `/fr/g/kpexqh3m-hostellerie-du-causse`, `properties.kind = hotel`.

**Avant de coder : propose-moi le plan** (quelles infos vont dans quelle section existante, ce qui
demande une nouvelle section ou un nouveau champ, et s'il faut une migration). Attends mon accord.

## Ce qui est hors périmètre pour l'instant

- **Le menu du restaurant** : pas maintenant.
- **Randonnées, vélos et adresses en plus** que le gérant veut ajouter : deuxième temps.
- **Vidéo d'accueil** : fonction déjà codée ; Rémi la tournera plus tard.

## Le contenu, section par section

Le texte français du livret est la référence. **L'anglais du livret papier contient des erreurs** :
ne pas le recopier tel quel. Pour les passages signalés ci-dessous, utiliser les traductions
corrigées fournies ; pour le reste, reprendre l'anglais du gérant s'il est correct, sinon le
corriger sobrement.

### 1. Mot d'accueil (remplace le message d'accueil actuel)

Texte du gérant, FR et EN, signé « Toute l'équipe vous souhaite la bienvenue » /
« The whole team wishes you a warm welcome ». Le reprendre tel quel (l'anglais est correct).

### 2. Tarifs (nouveau bloc : à placer où tu le juges le plus logique, probablement dans L'hôtel)

| | Prix |
| --- | --- |
| Chambre 1 personne | 110 € |
| Chambre 2 personnes | 160 € |
| Chambre familiale | 180 € |
| Petit-déjeuner buffet | 15 € |
| Taxe de séjour | 1,44 € par personne et par nuit |

L'affichage des prix fait partie des obligations d'un hôtel classé : ce bloc doit être facile à trouver.

### 3. Petit-déjeuner (champ « Petit-déjeuner » de la section L'hôtel, déjà prévu)

- FR : Servi de 7 h à 10 h en salle, sous forme de buffet, ou en chambre (service gratuit). Pour un
  départ tôt, possibilité de plateau ; pour un réveil tardif, service au bar jusqu'à midi.
- EN (correct) : Breakfast is served from 7:00 am to 10:00 am in the dining room as a buffet, or in
  your room (complimentary service). For early departures, a breakfast tray can be arranged. For late
  risers, breakfast is available at the bar until noon.

### 4. Restaurant

- FR : Déjeuner de 12 h à 13 h 30, dîner de 19 h à 20 h 30. Sur simple demande, un plateau peut vous
  être servi en chambre (service gratuit).
- EN (correct) : Lunch from 12:00 to 1:30 pm, dinner from 7:00 to 8:30 pm. Upon request, a meal tray
  can be served in your room, free of charge.
- Prévoir la place d'un futur lien « Voir le menu », **sans l'afficher** tant qu'il n'y a pas de menu.

### 5. Wi-Fi (gratuit)

- Réseau : **Hotel-du-Causse** (nom du livret français, le même dans les deux langues ; ignorer
  « Wifi_Hotel-du-Causse » de la version anglaise).
- Pas de mot de passe : connexion par portail, en saisissant son nom et son numéro de chambre.
  Adapter l'écran Wi-Fi : pas de bouton « Copier le mot de passe » quand il n'y a pas de mot de passe ;
  afficher la consigne de connexion à la place.
- EN : Connect to the network, then enter your name and room number on the login page.

### 6. Piscine

- FR : De mai à octobre, ouverte tous les jours de 9 h à 22 h. Des serviettes de bain sont à votre
  disposition gracieusement à la réception ; merci de ne pas utiliser le linge de salle de bain.
- EN (corrigé) : Open daily from May to October, 9:00 am to 10:00 pm. Pool towels are available free
  of charge at reception; please do not use the bathroom towels.
- Le livret dit « mai à octobre », le site internet dit « mi-mai à mi-septembre » : **le livret fait foi**.

### 7. Blanchisserie (service payant)

- FR : Déposez vos vêtements à la réception avant 17 h ; ils vous sont rendus au plus tôt le
  lendemain dans la journée. Lavage et séchage : 5 € par machine. Repassage : 10 € par machine.
  Table et fer à repasser sur simple demande.
- EN (corrigé) : Leave your clothes at reception before 5:00 pm; they will be returned to you the
  following day at the earliest. Washing and drying: €5 per load. Ironing: €10 per load. An iron and
  ironing board are available on request.

### 8. Enfants

- FR : À votre disposition : chauffe-biberon, lit bébé, table à langer, chaise haute, rehausseur.
  N'hésitez pas à demander que l'on réchauffe biberons et repas.
- EN (corrigé) : Available on request: bottle warmer, baby cot, changing table, high chair and
  booster seat. We will gladly warm up bottles and meals for you.

### 9. Services + (petits oublis)

- Kits gratuits à la réception : rasage, dentaire, couture, cirage, protections féminines.
- Linge de toilette supplémentaire sur simple demande à la réception.
- Service de réveil sur demande à la réception.
- EN : reprendre celui du gérant (correct).

### 10. Coffre-fort (dans la chambre : équipement avec mode d'emploi, comme les équipements existants)

- Le coffre doit être ouvert à votre arrivée ; sinon, contactez la réception.
- Fermer : 1. Maintenez la porte fermée. 2. Entrez un code personnel de 4 à 8 chiffres.
  3. Appuyez sur la touche L (le code est mémorisé).
- Ouvrir : entrez votre code personnel.
- Important : à la fin du séjour, laissez la porte ouverte.
- EN : celui du gérant est correct (corriger seulement « Enter your personal code (4 to 8 digits) »).

### 11. Téléphone de la chambre (nouveau bloc, près des contacts)

| | Composer |
| --- | --- |
| Réception, jour et nuit | 9 |
| Ligne extérieure | 0 + numéro |
| De chambre à chambre | 1 + numéro de chambre (ex. : 1 = 101, 10 = 110) |
| International | 0 (ligne extérieure), puis 00 + indicatif du pays + numéro |

Indicatifs : Allemagne 49, Australie 61, Belgique 32, Chine 86, Espagne 34, États-Unis 1, Italie 39,
Japon 81, Maroc 212, Pays-Bas 31, Portugal 351, Royaume-Uni 44, Suisse 41.
Ce tableau peut être replié (« Appeler depuis la chambre ») : il sert peu sur un téléphone, mais il
est dans le livret papier.

### 12. Contacts et urgences

- Réception : 05 65 10 60 60 (déjà saisi) ; e-mail contact@hostellerieducausse.com.
- **Urgence, direction : 06 08 83 92 38** (+33 6 08 83 92 38). C'est le portable du gérant : à
  afficher (validé par Rémi).
- Numéros d'urgence : 112 (Europe), 114 (urgence par SMS), 15 SAMU, 17 police, 18 pompiers
  (vérifier qu'ils sont déjà dans la section urgences commune ; sinon les y ajouter).
- Le fax n'est pas repris.

### 13. Télévision (bloc dans la chambre, repliable)

1 TF1 · 2 France 2 · 3 France 3 · 4 Canal+ (en clair) · 5 France 5 · 6 M6 · 7 Arte · 8 LCP · 9 W9 ·
10 TMC · 11 TFX · 12 Gulli · 13 BFM TV · 14 CNews · 15 LCI · 16 France Info · 17 CStar · 18 T18 ·
19 Novo19 · 20 TF1 Séries Films · 21 L'Équipe · 22 6ter · 23 RMC Story · 24 RMC Découverte ·
25 RMC Life · 29 Ciné+ Premier · 30 Ciné+ Émotion · 31-32 Eurosport · 800 à 806 : chaînes
étrangères (anglais, allemand, espagnol).

- Le livret papier contient des doublons (« 29 » deux fois, « 28 RMC Découverte » en plus du 24) :
  ne garder que la liste ci-dessus et **signaler les doublons à Rémi**.
- **Ne pas publier la ligne « 39. XXL Code 2946 »** (chaîne adulte et son code) : sur une page web,
  ce code n'a rien à faire. Rémi en parle au gérant.

### 14. Nos engagements (nouvelle section : « Ensemble, préservons notre belle région »)

Texte complet FR et EN dans la source (le FR et l'EN du gérant sont corrects) : préserver l'eau,
économiser l'énergie, réduire et trier les déchets, privilégier les produits locaux, découvrir le Lot
autrement. Garder la structure en sous-titres et listes, sans les emojis du document (règle de la DA :
icônes Lucide si besoin, par exemple `droplet`, `lightbulb`, `recycle`, `carrot`, `footprints`).

Dans « Découvrir le Lot autrement », relier aux adresses qui existent déjà dans la base quand c'est
possible :
- GR 6 Gramat → Rocamadour par le Moulin du Saut et les gorges de l'Alzou, environ 13,2 km,
  environ 3 h 30, difficulté modérée → la randonnée existante (compléter sa distance, sa durée et sa
  difficulté avec ces valeurs, source : le livret du gérant).
- GT-LOC, location de vélos électriques, 06 74 71 96 89 → l'adresse existante.
- Ligne de bus 876 Figeac – Gramat – Rocamadour – Padirac, arrêt conseillé à Gramat : Bourg ;
  service estival tous les jours en juillet et août, week-ends de juin et septembre → texte seulement
  pour l'instant (pas d'adresse).

### 15. Photos

Le gérant autorise l'utilisation de **toutes les photos de son site** hostellerieducausse.com
(accord confirmé par Rémi le 8 déc.) : la photo de couverture actuelle est validée, et les sections
peuvent être illustrées avec ces photos (chambres, restaurant, petit-déjeuner, piscine, parc).
Noter la source dans les notes internes. Ne pas utiliser d'autres photos que celles de son site.

## Règles qui s'appliquent

- Tout texte voyageur existe en FR et EN ; une section ou un bloc vide ne s'affiche jamais.
- Pas de texte en dur dans les composants : libellés d'interface dans `messages/*.json`, avec les
  variantes `Hotel` quand c'est utile (`kindKey()`).
- Les blocs propres aux hôtels (tarifs, téléphone de la chambre, télévision, blanchisserie, enfants,
  services) doivent rester **réutilisables pour les prochains hôtels** : pas de code propre à
  l'Hostellerie du Causse, seulement des données.
- Le livret doit rester lisible sur 375 px : préférer les blocs repliables pour les listes longues
  (télévision, indicatifs).

## À vérifier à la fin

- Parcours complet sur 375 px en FR et en EN : chaque information du livret papier se retrouve, et
  rien d'autre que ce qui est listé ici n'a été ajouté.
- Mode avion après une première visite : les nouvelles sections restent consultables.
- Le gîte de démo n'est pas modifié.
- Mettre à jour `docs/AVANCEMENT.md`, avec les points restant à voir avec le gérant : chaîne XXL
  retirée ; doublons de la liste télé.
