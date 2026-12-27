# Agnyra — Contexte du projet

## Qu'est-ce que c'est

Agnyra est une refonte multi-tenant de l'application de gestion de tournée de
calendriers utilisée par les amicales de sapeurs-pompiers volontaires en
France. Elle est dérivée du code d'une application mono-tenant déjà en
production pour l'Amicale des Sapeurs-Pompiers de Pacy-sur-Eure.

**Objectif final** : un seul site, une seule base Firebase, plusieurs
casernes cloisonnées par organisation (au lieu d'une installation séparée
par caserne comme aujourd'hui).

## Identité de marque

### Le nom

**AGNYRA** est un nom créé autour de la racine **Agni**, divinité du feu dans
la tradition védique. Le feu constitue le point de départ symbolique de
l'identité de l'application : il fait écho à l'univers des sapeurs-pompiers,
tout en représentant la transmission, la tradition et le lien entre les
personnes. Le nom a volontairement été adapté pour obtenir une identité
moderne et distinctive, adaptée à une application numérique.

### Le logo

Trois éléments principaux :
- **Le casque de sapeur-pompier** — protection, engagement, identité des
  femmes et des hommes auxquels l'application est destinée.
- **La flamme rouge** — rappelle l'origine du nom, symbolise le feu,
  l'énergie et la tradition des sapeurs-pompiers.
- **Le calendrier** — la fonction première de l'application : organiser et
  suivre les campagnes de calendriers, les tournées et leur gestion.

### Les couleurs

- **Rouge** : le feu, l'action, l'univers des sapeurs-pompiers.
- **Anthracite** : la fiabilité, la sobriété, le professionnalisme.
- **Blanc** : la simplicité, la lisibilité, la modernité.

### Accroche

> **AGNYRA — Pilotez vos campagnes calendriers.**

### Statut au 04/09/2026

Le renommage **Belenos → Agnyra** a été fait dans tout le code, les textes et
la configuration (voir liste de fichiers dans "Historique des chantiers"
ci-dessous). **Le nouveau logo est intégré** : `LOGO_AGNYRA` dans `js/app.js`
et les 15 icônes de `icons/` ont été régénérées à partir du fichier fourni
(casque + flamme + calendrier, fond blanc). `sw.js` : `CACHE_STATIC` a été
incrémenté (`sp-static-3` → `sp-static-4`) pour que les installations PWA
existantes récupèrent les nouvelles icônes.

**Nettoyage cosmétique complet** (04/09) : couleur rouge harmonisée sur le
rouge exact du logo Agnyra (`#E50410`, remplace `#CC1D1D` dans
`css/style.css`, `manifest.json`, `index.html`/`build.py`, `js/pdf.js`,
fiche secteur imprimable et carte) ; tous les textes UI qui affichaient
encore "SP Pacy"/"Pacy-sur-Eure" en dur ont été rendus dynamiques
(`APP.organisationNom`) ; en-têtes de commentaires des modules restants
alignés sur "Agnyra".

**Logo de caserne enfin dynamique par organisation** (04/09) : le logo
affiché après connexion n'est plus le même pour toutes les casernes.
`APP.organisationLogo`/`APP.organisationCouleur` sont alimentés à chaque
connexion/changement de caserne (`appliquerOrganisation()`), à partir de
`organisations/{slug}.logoBase64`/`.couleur`. Une caserne sans logo affiche
ses propres initiales sur fond coloré (`logoCaserneHTML()`) au lieu
d'hériter à tort du logo de Pacy. `organisations/pacy.logoBase64` a depuis
été renseigné en base (via un script one-off, exécuté puis supprimé) :
`LOGO_CASERNE_ACTUELLE` et son cas particulier dans
`resoudreLogoOrganisation()` ont été retirés du code, plus aucune caserne
n'a de logo figé en dur.

## Décisions déjà prises (ne pas remettre en question sans discussion)

- **Architecture** : multi-tenant single-site, isolation des données par
  `organisationId` dans Firestore (pas d'instance séparée par caserne).
- **Logique de marque** :
  - Le logo **Agnyra** s'affiche sur l'écran de connexion, fixe, comme
    identité du produit (indépendant de la caserne).
  - Une fois connecté, chaque utilisateur voit le logo **de sa caserne**
    (choix du membre, sidebar admin, exports PDF, fiches, notifications).
- **Migration** : les données de production actuelles (une seule caserne,
  Pacy-sur-Eure) ont été copiées vers `belenos-611bd` avec `organisationId:
  "pacy"` (voir chantier 6) ; `calendrier-pacy` reste l'unique source de
  vérité utilisée par les vrais équipiers tant que le cutover n'est pas
  décidé.
- **Projet Firebase de développement/test** : `belenos-611bd`, distinct du
  projet de production `calendrier-pacy`. Le nom du projet Firebase n'a pas
  été renommé suite au rebranding Agnyra (renommer un projet Firebase
  existant n'est pas trivial) — c'est un identifiant technique, sans
  visibilité utilisateur.

## Les six chantiers du multi-tenant

1. **Collection `organisations`** (nom, logo, couleur par caserne) —
   ✅ **fait**. `creerOrganisation`/`obtenirOrganisation`/`listerOrganisations`
   dans `js/firebase.js`. 3 casernes créées : `pacy`, `ezy`, `saint-andre`.
2. **Rattacher `secteurs` / `équipes` / `passages` à un `organisationId`** —
   ✅ **fait**, câblé de bout en bout (pas juste tagué à la création : les
   lectures sont filtrées par caserne courante via `fsGetAllOrg`/
   `fsListenOrg`, voir "Cloisonnement des lectures" ci-dessous).
3. **Identification de la caserne à la connexion** — ✅ **fait**. Décision
   tranchée : code caserne explicite (pas de PIN global). Équipier et admin
   choisissent leur caserne via une **grille de logos** cliquables
   (`rendreTuileCaserne`, alimentée par `listerOrganisations()`). Un
   super-admin (voir plus bas) choisit sa caserne à chaque session ; un
   admin de caserne classique n'a rien à choisir (`organisationId` fixé sur
   son document `admins/{email}`).
4. **Règles de sécurité Firestore cloisonnant les données par organisation**
   — ⚠️ **fait côté admin, volontairement ouvert côté équipier**.
   - Admin : un admin ne lit/écrit que les données de sa caserne
     (`peutAdministrerOrganisation()` dans `firestore.rules`), avec un rôle
     **super-admin** (`superAdmin:true` sur `admins/{email}`) qui peut
     créer/gérer n'importe quelle caserne.
   - Équipier (session Firebase anonyme via code PIN) : **accès ouvert sans
     vérification de caserne** sur `equipes`/`secteurs`/`passages`/`pins`
     (get/list/create/update, + delete sur `passages` depuis le 13/11). Une session anonyme ne porte aucune info de
     caserne dans son jeton — un cloisonnement robuste demande une **Cloud
     Function** qui vérifie le PIN côté serveur et délivre un jeton avec
     `organisationId`/`equipeId` en claims. Le code de cette fonction existe
     (`functions/verifierCodeEquipe`) mais n'est **pas déployé** : ça exige
     le plan Blaze (payant, même si l'usage réel resterait gratuit), écarté
     tant qu'une seule caserne est réellement active. **À refermer avant
     d'onboarder une vraie 2ᵉ caserne active** (voir marqueur ⚠️ dans
     `firestore.rules`).
   - `historique_saisons` fait exception : cloisonné dès le départ, sans
     compromis (voir chantier archivage plus bas).
5. **Bascule de logo (Agnyra → logo caserne) après connexion** —
   ✅ **fait** (voir détail ci-dessous).
6. **Migration des données Pacy vers une organisation "Pacy"** —
   ✅ **fait pour `equipes`/`secteurs`/`passages`/`pins`/`journal`/`config`**
   (script `scripts/migration-pacy-vers-belenos.html`, lecture seule sur
   `calendrier-pacy`, écriture vers `belenos-611bd`, ID préservés, pins
   re-clés au format `<organisationId>_<pin>`). **`historique_saisons` n'a
   pas été migré.** Ceci reste une préparation/test : `calendrier-pacy`
   continue de servir les vrais équipiers, aucun cutover réel n'a eu lieu.

Chantiers encore ouverts, chacun avec une condition de déclenchement claire
(pas de raison de s'y attaquer avant) :
- **Cloud Function équipier** : avant d'onboarder une vraie 2ᵉ caserne active
  en parallèle de Pacy.
- **Cutover réel** (rebrancher l'app utilisée par les vrais équipiers sur
  `belenos-611bd`) : décision produit séparée, hors du scope de ce dépôt de
  code.
- **Migration de `historique_saisons`** : au moment où ce cutover est décidé.

## Cloisonnement des lectures (au-delà des règles Firestore)

Point distinct des règles de sécurité : même quand les règles autorisent un
accès, le code lui-même doit filtrer par caserne pour que changer de caserne
change ce qui s'affiche. `APP.organisationId` (dans `app.js`) ne suffit pas
à lui seul — un état miroir `organisationCourante()` dans `js/firebase.js`
(mis à jour via `definirOrganisationApp()`) permet à `secteurs.js`/
`tournee.js`/`historique.js` de filtrer leurs lectures sans dépendre de
`APP` :
- `fsGetAllOrg(col)` / `fsListenOrg(col, cb)` : variantes de
  `fsGetAll`/`fsListen` filtrées sur la caserne courante.
- Utilisées partout où l'app lisait une collection entière sans filtre
  (tableau de bord, classement, statistiques, export CSV/PDF).
- **Deux bugs de sécurité des données trouvés et corrigés** en construisant
  ce filtrage : `effacerTousLesPassages()` et `reinitialiserSaison()`
  supprimaient des données de **toutes** les casernes, pas seulement celle
  de l'admin connecté.
- Requêtes déjà scopées par une clé plus précise (`equipeId`, `secteurId`)
  laissées telles quelles — pas de fuite possible, une équipe/secteur
  appartient déjà à une seule caserne par construction.

## État détaillé du chantier 5 (fait)

Dans `js/app.js` :
- `const LOGO_AGNYRA` (ex-`LOGO_BELENOS`) — logo produit fixe, utilisé
  **uniquement** dans `renderLogin()` et `afficherChoixCaserneAdmin()`.
- `APP.organisationLogo`/`APP.organisationCouleur` — logo/couleur de la
  caserne connectée, alimentés par `appliquerOrganisation(org)` à chaque
  connexion/changement de caserne (admin, équipier PIN, choix du
  super-admin), utilisés partout après authentification : choix du membre
  (`afficherChoixMembre`), sidebar admin (`layoutAdmin`), export PDF
  (`pdf.js` / `logoBase64`), fiche secteur, notifications de résumé
  quotidien. `logoCaserneHTML(style)` rend soit l'`<img>` du logo, soit un
  repli en initiales colorées si `organisations/{slug}.logoBase64` est
  vide (même logique que la grille de choix de caserne).
- **Tous les textes** UI qui affichaient "SP Pacy"/"Pacy-sur-Eure" en dur
  (en-tête terrain équipier, export PDF du bilan, fiche secteur
  imprimable, écran de choix du membre) ont été corrigés pour utiliser
  `APP.organisationNom` — y compris pour l'équipier connecté par PIN, dont
  la session ne portait pas encore ce nom (ajout d'une clé
  `sessionStorage.organisationInfo`, alimentée à la connexion et
  restaurée/nettoyée comme `equipe`/`membre`).
- Le nom/logo de la caserne **est** déjà dynamique dans la barre latérale
  admin (`APP.organisationNom`, mis à jour à la connexion/au changement de
  caserne) et dans la grille de choix de caserne (logo ou initiales de
  repli si `logoBase64` est vide).

Bug corrigé au passage (avant le rebranding) : les 15 fichiers d'icônes
(`icons/*.png`) étaient en réalité du **JPEG renommé en `.png`**, sans
transparence, à des dimensions ne correspondant pas à leur nom de fichier.
Réencodés en vrai PNG aux tailles exactes annoncées.

## Bug corrigé : installation PWA cassée hors de l'ancien chemin (04/09)

`manifest.json` avait `start_url`/`scope`/`id`/URLs des raccourcis codés en
dur sur `/calendriers-sp-pacy-v2/` (hérité de l'ancien dépôt mono-tenant).
Chrome exige que `start_url` soit dans `scope`, qui doit lui-même englober
l'URL réelle de la page — servir l'appli ailleurs (ex. `localhost` à la
racine, ou tout futur domaine Agnyra) rendait l'installation impossible,
sans aucun message d'erreur visible (juste pas d'icône d'installation).
Corrigé en passant ces champs en chemins relatifs (`"./"`,
`"./#terrain"`, `"./#dashboard"`) : ça fonctionne quel que soit l'endroit
où l'appli est servie, donc plus besoin de trancher un chemin/domaine à
l'avance.

## Changelog produit (14/09)

Ajout d'un lien **"Nouveautés"** dans le pied de la barre latérale admin
(`layoutAdmin`, à côté de "Déconnexion"), qui ouvre une modale listant les
changements notables (`CHANGELOG` dans `js/app.js`, entrée la plus récente
en premier). Chaque entrée porte un **numéro de version produit** (`1.0`,
`1.1`, ...) — mineur pour un changement notable, majeur pour une refonte
importante. Ce numéro est **indépendant** du `VERSION` technique de
`sw.js` (celui-ci est régénéré automatiquement à chaque déploiement pour
invalider le cache PWA, même sans changement visible). La version actuelle
(`CHANGELOG[0].version`) s'affiche à la fois sur le bouton "Nouveautés" et
en titre de la modale. Maintenu à la main — penser à ajouter une entrée
(avec numéro incrémenté) à chaque changement visible pour l'utilisateur
(pas pour du réglage interne/bug technique). Présent aussi côté équipier
depuis la v1.17 (voir « Activité des équipes… » plus bas).

## Design pass sur les écrans admin restants (01/10)

Suite à la revue de design (Design Canvas "Revue Design Agnyra", écrans
Équipes/Historique/Classement/Statistiques/Choix du membre/Export PDF/Fiche
de route explorés en plus des 4 premiers), le style a été porté dans le
vrai code pour ces écrans, **sans retirer aucune fonctionnalité réelle** :
- **Équipes** (`renderEquipes`/`renderEquipesList`) : la table est devenue
  une grille de cartes (`.equipes-grid`/`.equipe-carte`) — avatar à
  initiales colorées (couleur dérivée de `PALETTE_EQUIPES`, même logique
  que la légende de la carte), PIN en badge monospace, nombre de secteurs
  affectés (compté depuis `lireSecteurs()`), montant collecté (depuis
  `statsGlobalesTournee().parEquipe`, distinct du montant *remis* qui
  reste affiché via le bouton existant quand il y a des remises).
- **Historique** (`chargerHistorique`) : ajout d'un graphique en barres CSS
  "Évolution de la collecte" au-dessus de l'outil de comparaison existant
  (inchangé) ; le tableau "Saisons archivées" est devenu une grille de
  cartes (`.saisons-grid`/`.saison-carte`), actions Détail/Suppression
  conservées.
- **Classement** (`renderClassement`/`renderPodiumPlace`) : podium et
  cartes de classement existants conservés tels quels (médailles,
  paliers, badges de gamification) — ajout d'un avatar à initiales
  colorées par équipe (même palette que Équipes/Historique), typographie
  des montants alignée sur `--font-h`.
- **Statistiques** (`renderStatistiques`) : les 3 cartes de chiffres clés,
  le graphique par créneaux horaires et les montants fréquents existaient
  déjà dans ce style ; ajout d'une section **"Moyens de paiement"**
  (répartition espèces/chèque/carte, calculée à partir de
  `modePaiement` sur les passages — donnée déjà en base mais pas encore
  affichée ici).
- **Choix du membre** (`afficherChoixMembre`) : chaque membre a désormais
  un avatar à initiales colorées ; ajout d'un lien discret "← Changer de
  caserne" qui renvoie vers `#login`.
- **Export PDF du bilan** (`pdf.js`) et **fiche de route imprimable**
  (`window.ficheDeRoute`) : déjà alignés sur l'identité Agnyra (rouge
  `#E50410`, même structure d'en-tête/tableaux/pied de page) — vérifiés,
  pas de changement nécessaire.
- Helpers partagés ajoutés dans `js/app.js` : `initialesEquipe(nom)` et
  `formatMontantCourt(val)` (affichage compact `4,8k €` pour les
  graphiques), réutilisés par plusieurs écrans.
- Entrée `CHANGELOG` v1.6 ajoutée en conséquence.

## Numéro de passage à un foyer (02/10)

Un foyer n'a toujours **qu'un seul document `passages`** (pas d'historique de
visites en base) : une relance met à jour ce même document plutôt que d'en
créer un nouveau. Pour que l'équipier voie quand même combien de fois un
foyer a été visité, un compteur `nbPassages` (1 par défaut) a été ajouté sur
le document, incrémenté **uniquement lors d'une vraie revisite** :
- `ajouterPassage()` (`tournee.js`) pose `nbPassages:1` à la création.
- `traiterRelance()` (résolution depuis le tableau de bord équipier,
  toujours une revisite) incrémente systématiquement.
- `corrigerPassage(passageId, secteurId, estRelance)` (`js/app.js`) a gagné
  un 3ᵉ paramètre : `true` quand il est appelé depuis le bloc "À relancer"
  (une revisite), `false`/omis depuis le bouton ✏️ de correction libre (pas
  une revisite — ne doit pas gonfler le compteur pour une simple
  correction de montant ou de faute de frappe).
- Libellé centralisé : `libellePassage(n)` → "1er passage" / "2ème passage"...
- Affiché côté équipier uniquement (terrain) : liste des passages du
  secteur, bloc "À relancer sur ce secteur", widget "Mes foyers à relancer"
  du tableau de bord (en exposant, discret), et en-tête des deux modales de
  relance/correction. Rien côté admin pour l'instant (pas demandé).

## Carte des secteurs : zones sans chevauchement (11/11)

Sur la carte du tableau de bord, un secteur sans polygone précalculé
(`POLYGONES_SECTEURS`, ancien découpage de Pacy/Ménilles) voyait sa zone
tirée d'un seul point géocodé par rue : les zones se recouvraient, et un
secteur sans rue reconnue (ex. liste « À définir ») était peint sur toute la
commune. Désormais (`afficherSecteursSurCarte`, `js/carte.js`) :
- `pointsSecteur(secteur)` (`js/geoloc.js`) renvoie les coordonnées de toutes
  les adresses des rues du secteur (numéros autorisés compris), à partir de la
  base d'adresses embarquée — aucun appel réseau.
- `zoneDepuisAdresses` en tire une enveloppe concave (tampon de 30 m).
- Dans une commune découpée, les petits secteurs sont tracés d'abord et les
  plus grands se creusent autour d'eux (`turf.difference`) : aucun
  recouvrement (vérifié : 0 m² sur Pacy, Ménilles, Saint-Vincent).
- Un secteur d'une commune découpée dont aucune rue n'est reconnue n'est plus
  tracé (avant : contour de toute la commune).
- Chaque adresse d'un secteur (commune découpée, sans polygone précalculé) est
  aussi dessinée en point de la couleur du secteur (rendu canvas) : c'est ce
  qui distingue les secteurs entre eux, même quand leurs rues s'entremêlent.
  La zone n'est plus qu'un fond léger.
- Un secteur d'une commune découpée sans zone ni adresse connue (rues vides,
  « À définir », rues introuvables) n'est pas tracé du tout.
- La légende de la carte (`refreshCarte`, `js/app.js`) liste les secteurs avec
  la couleur réellement utilisée (couleur du secteur, sinon celle de son
  équipe), et non plus une couleur par équipe.
- `build.py` nettoie maintenant les `import` de `carte.js` comme ceux des
  autres modules (nécessaire depuis que `carte.js` importe `geoloc.js`).
- Penser à donner une `couleur` distincte aux secteurs importés par CSV : le
  repli est le rouge `#EF4444`, la carte utilise la couleur du secteur avant
  celle de l'équipe.

## Communes déléguées dans la base d'adresses (12/11)

`GEO_ADRESSES` (`js/geoloc.js`) n'a pas d'entrée pour Saint-Aquilin-de-Pacy :
ses voies sont rangées sous Pacy-sur-Eure. Un secteur de cette commune avait
donc 0 boîte et 0 rue reconnue. `COMMUNES_ALIAS` (`geoloc.js`) renvoie vers la
commune englobante via `donneesCommune()`, utilisée par toutes les fonctions de
lecture d'adresses. Un secteur d'une commune aliasée ne compte que les rues
qu'il liste explicitement (sans rues → 0 boîte, pas toute la commune englobante).
À étendre dans `COMMUNES_ALIAS` si une autre commune déléguée pose le même problème.

## Revue de code et corrections (12/11)

- **XSS** : popup de la carte (`carte.js`, helper local `esc`), fenêtre de saisie
  d'un numéro et infobulle « Saisi par » (`app.js`) échappent désormais les
  données Firestore (`h()`/`ja()`).
- **Dates** : `datePassage` est stocké en UTC. Helpers partagés dans `tournee.js`
  (`dateLocaleISO`, `jourLocal`, `heureLocale`) — ne plus faire `slice(0,10)` /
  `slice(11,16)` sur `datePassage` (décalage de 1-2 h, passage de minuit mal classé).
- **Monofichier** : une déclaration dupliquée de `dateLocaleISO` le rendait invalide
  sans que la CI ne le voie ; la CI et le déploiement font maintenant aussi un
  `node --check` du script du monofichier.
- **Service worker** : `geoloc.js`/`carte.js` ne sont plus en cache figé
  (`STATIQUES`) mais suivent les mises à jour comme le reste du code ;
  `CACHE_STATIC` → `sp-static-5`.
- **Sauvegarde complète** : chaque partie est lue séparément (`partiesNonLues`).
- Reste ouvert (décisions) : règles Firestore ouvertes côté équipier (voir
  chantier 4), totaux de secteur recalculés par lecture-écriture (course possible),
  écritures hors ligne attendues jusqu'à l'accusé serveur, coût en lectures Firestore.

## Import CSV des secteurs : colonne « equipe » (12/11)

Le CSV d'import des secteurs accepte une colonne facultative `equipe` (nom d'une
équipe existante, même normalisation que « Affecter par nom » : minuscules, sans
accents, sans « équipe » en tête). Elle rattache le secteur à l'équipe après
création/mise à jour — utile quand plusieurs secteurs (communes) partagent une
même équipe de tournée, ce que « Affecter par nom » ne sait pas faire. Les secteurs
« en cours » ou « terminés » ne sont pas réaffectés. Colonnes : nom, commune,
description, rues, couleur, objectif, equipe.

## Migration des passages : non nécessaire (13/11)

Personne n'a saisi de passage sur `calendrier-pacy` pour la campagne 2026-27, donc il n'y a
rien à migrer. L'outil dédié (`scripts/migration-passages-vers-agnyra.html`, rattachement par
adresse) a été supprimé ; il reste dans l'historique git (commit `86d86c7`) si une migration
devenait un jour utile. L'ancien script de migration complète (`migration-pacy-vers-belenos`)
a lui aussi disparu : le relancer écraserait les nouveaux secteurs, équipes, PIN et réglages.
`historique_saisons` n'est toujours pas migré. Le script `import-quotas-tournee-2026-27.html`
(quotas 2026-27, écrivait secteurs/équipes/PIN) a aussi été supprimé : les quotas, rues et
rattachements d'équipes passent maintenant par l'import CSV des secteurs.

## Vue équipier : carte du secteur et rues hors base (13/11)

- `afficherSecteurUnique` (`carte.js`) ne surligne plus le contour de toute la commune pour un
  secteur sans polygone précalculé : zone légère + un point par adresse du secteur
  (`pointsSecteur`). Le contour communal n'est plus qu'un dernier recours (aucune adresse connue).
- `secteurALaPosition` repère d'abord le secteur dont une adresse est à moins de 150 m
  (méthode `adresses`), avant les contours communaux.
- `ruesTerrain(secteur)` (`app.js`) ajoute au sélecteur de rues les rues saisies dans le
  secteur mais absentes de la base d'adresses (« hors base ») ; la grille de numéros s'ouvre
  même sans numéro connu, avec « Ajouter un numéro ou un nom ».

## Carte du tableau de bord : adresses sans secteur (13/11)

Dans les communes découpées en plusieurs secteurs (Pacy, Ménilles, Houlbec-Cocherel,
Breuilpont), `afficherSecteursSurCarte` dessine en gris toutes les adresses de la base
qu'aucun secteur ne couvre (`adressesCommune`/`cleBaseCommune` dans `geoloc.js`), sous les
points colorés des secteurs ; clic = numéro, rue, « Aucun secteur ». La légende affiche leur
nombre (`couches.nbSansSecteur`). Saint-Aquilin (commune déléguée) est rapproché de Pacy par
`cleBaseCommune` : ses adresses ne comptent pas comme « sans secteur ».

## Contours communaux : panne de geo.api.gouv.fr (13/11)

`geo.api.gouv.fr` (contours des communes, `fetchContourCommune` dans `carte.js`) a répondu 504
sans en-tête CORS : la carte ne dessinait que les communes découpées. Désormais : contour gardé
dans `localStorage` (`agnyra_contour_<code INSEE>`), délai de 6 s et une seule nouvelle tentative,
échec mémorisé pour la session, contours demandés en parallèle avant la boucle des secteurs, et —
si le contour reste indisponible — repli sur la zone et les points des adresses du secteur
(`viaAdresses`). Le service lui-même est hors de notre contrôle.

## Couleurs par tournée, Saint-Aquilin rendu comme Pacy (13/11)

- Les secteurs d'une même tournée (même équipe) partagent la même `couleur` (à poser dans le CSV
  d'import) ; la légende du tableau de bord les regroupe en une seule entrée (nom de l'équipe).
- `afficherSecteursSurCarte` compte les secteurs **par base d'adresses** (`cleBaseCommune`) :
  Saint-Aquilin-de-Pacy est donc traité comme une commune découpée avec Pacy (zone et points
  d'adresses, zones sans chevauchement). Son ancien polygone précalculé a été retiré de
  `POLYGONES_SECTEURS`.

## Ventes hors secteur (13/11)

Un équipier peut enregistrer un calendrier remis à quelqu'un qui n'habite aucun secteur
(famille, collègue, passant). Modèle : un passage ordinaire avec `horsSecteur:true` et
`secteurId:null` — **pas de secteur factice** (rien à filtrer dans les listes de secteurs,
l'avancement ni `recalculerTotauxSecteur`). Seuls `don` et `offert` ont un sens.
- `ajouterVenteHorsSecteur` (`tournee.js`, aussi accessible via `ajouterPassage({horsSecteur:true,…})`) :
  la caserne vient de l'équipe (`equipes/{id}.organisationId`), comme un passage vient de son secteur.
  `ventesHorsSecteurEquipe(equipeId)`, `supprimerVenteHorsSecteur(id)` (pas de totaux de secteur à refaire).
- `statsGlobalesTournee` : ces ventes comptent dans `totalCollecte`, les totaux par mode, `nbDons`/`nbOfferts`/
  `nbCalendriers` et le montant par équipe (classement, bilan équipier, exports), mais **pas** dans `nbPassages`
  (« foyers visités », global et par équipe). Détail dans `stats.horsSecteur {nbDons, nbOfferts, nbCalendriers, montant}`,
  repris dans le PDF du bilan et l'archive de saison (`historique_saisons.horsSecteur`).
- `archiverSaison` ignore ces passages dans l'historique par adresse (pas un foyer de la tournée).
- Équipier (`app.js`) : carte « 🧭 Vente hors secteur » sous la liste des secteurs (`chargerHorsSecteurEquipe`,
  visible même sans secteur), fenêtre `modal-hs` (`ouvrirVenteHorsSecteur`, `hs*`) : don/offert, montant, mode,
  nom et lieu facultatifs (`nomDonateur`/`adresse`), liste de ses ventes avec suppression.
- Admin : Passages → filtre « 🧭 Ventes hors secteur », colonne Secteur = « Hors secteur », bouton 🗑️ par ligne ;
  le tableau de bord affiche leur nombre et montant sous « Foyers visités » ; l'export CSV indique « Hors secteur ».
- **Objectifs** (décision 16/11, « compteur séparé ») : l'objectif en euros (Config → `config.objectif`, utilisé
  seulement dans le PDF du bilan) est calculé sur `totalCollecte`, donc **inclut** les ventes hors secteur. L'objectif de
  calendriers d'un secteur (`objectifCalendriers`, affiché « X / N » sur la page du secteur côté équipier) **ne les inclut
  pas** : X = dons + offerts des passages du secteur, et une vente hors secteur n'a pas de secteur. Sous cette ligne,
  `afficherCompteurHorsSecteur()` (`app.js`, appelée par `majStatsTerrain`) affiche en plus « 🧭 + N hors secteur » (ventes
  de l'équipe, non comptées dans l'objectif) ; valeur gardée 20 s (`APP._hsCompteur`), invalidée à la saisie/suppression
  d'une vente. Le palier de progression (Débutant → Champion) ne dépend que des secteurs terminés. Le compteur
  « calendriers en poche » (stock, `localStorage`) ne déduit pas non plus les ventes hors secteur.
- La suppression d'une vente par l'équipier suppose la règle `delete` ouverte sur `passages` (voir « Suppression
  d'un passage par un équipier » plus bas) ; tant que les règles ne sont pas republiées, il reçoit un refus explicite
  et l'admin peut la supprimer depuis Passages.
- Testé avec un Firestore simulé en mémoire (stats, caserne, CSV, suppression) ; pas testé dans un navigateur.

## Carte du tableau de bord : points lisibles à la vue d'ensemble (13/11)

Constat : à un zoom d'ensemble trop éloigné (≈ 9–10), les points d'adresse (rayon fixe 3,5 px) fusionnent
en taches de couleur — on ne « voit plus les points ». Reproduit avec les vrais secteurs dans un navigateur de
test (conteneur 420 px comme le tableau de bord) : au zoom 11 et au-delà, les points sont bien dessinés.
`afficherSecteursSurCarte` (`js/carte.js`) :
- `ZOOM_MIN_VUE_INITIALE = 11` : si l'emprise des secteurs (contours communaux, secteur éloigné) pousse
  `fitBounds` en dessous, la vue est recentrée sur les adresses à ce zoom (le reste s'atteint en dézoomant) ;
- `rayonPoint(zoom)` : points plus petits de loin (1,8 px à z ≤ 9 → 4,5 px à z ≥ 13), mis à jour à chaque
  `zoomend` (`map._pointsAdresses`, un seul écouteur par carte) ; les points gris « sans secteur » sont à 85 %.
- Cause exacte du zoom trop lointain sur le site réel non établie (non reproduit avec les secteurs seuls ; piste :
  contours communaux de `geo.api.gouv.fr` qui élargissent l'emprise — ils ne sont plus demandés pour un secteur
  normal, voir la section suivante).

## Carte du tableau de bord : tous les secteurs rendus comme Pacy/Ménilles (13/11)

Avant, seuls les secteurs d'une commune découpée en plusieurs secteurs (Pacy, Ménilles…) avaient zone d'adresses
+ points ; un secteur seul dans sa commune (Chaignes, Croisy…) était peint avec le **contour de toute la commune**
(`geo.api.gouv.fr`), sans point. Désormais `afficherSecteursSurCarte` (`js/carte.js`) applique le même rendu partout :
- tout secteur avec des rues connues de la base d'adresses : zone concave légère (tampon 30 m, sans chevauchement
  avec les autres secteurs de la commune) + un point par adresse ;
- secteur avec 1–2 adresses seulement : points sans zone ; commune absente de `COMMUNES_INSEE` : dessinée quand même ;
- points gris « sans secteur » pour toutes les communes qui ont un secteur (plus seulement les communes découpées) ;
- le contour communal ne sert plus qu'en **dernier recours** (secteur sans aucune adresse connue, commune non découpée) :
  `geo.api.gouv.fr` n'est plus sollicité pour un secteur normal (moins de dépendance au service, et son contour
  n'élargit plus l'emprise du `fitBounds` — probable cause du zoom d'ouverture trop lointain constaté sur le site).
- `viaAdresses` (repli quand le contour est indisponible) disparaît : devenu inutile.
Vérifié dans un navigateur de test avec les 39 secteurs réels et un faux service de contours : 0 appel au service
(23 avant), 9 991 points colorés (4 915 avant), 855 points gris (400 avant), zoom d'ouverture 11.

## Points ouverts / non tranchés

(aucun pour l'instant)

## Suppression d'un passage par un équipier (13/11)

`supprimerPassage` est appelé côté équipier par le bouton « Supprimer » de la fenêtre d'un numéro, par « Annuler la
dernière saisie » et par les ventes hors secteur. Les règles réservaient `delete` à l'admin de la caserne → refus
« Missing or insufficient permissions ». **Décision (13/11) : ouvrir `delete` sur `passages` à toute session
authentifiée** (`firestore.rules`), comme get/list/create/update. Limite assumée : une session anonyme ne porte ni
caserne ni équipe, donc la règle ne peut pas se restreindre aux passages de SON équipe — l'app ne propose que les
siens, mais n'importe quelle session peut en théorie supprimer n'importe quel passage (c'était déjà le cas pour les
modifier). `equipes`/`secteurs`/`pins` gardent `delete` réservé à l'admin. À refermer avec le reste du bloc équipier
(Cloud Function) avant d'onboarder une 2ᵉ caserne active. **Les règles ne sont pas déployées par la CI** : il faut
republier `firestore.rules` dans la console Firebase pour que ce soit effectif.

## Absent / à relancer : liste vide à tort (13/11)

`ajouterPassage` posait `aRelancer` seulement pour le statut `absent`. Or le formulaire de saisie enregistre
`relance` quand la case « À relancer » est cochée (et la dictée « absent à relancer » la coche) : ces foyers étaient
comptés comme absents (secteur, tableau de bord) mais **n'apparaissaient dans aucune liste de relances** (accueil
équipier, secteur, page admin Relances, feuille de relance PDF/CSV, qui filtrent tous sur `aRelancer`). Corrigé :
`aRelancer` vaut vrai pour `absent` **et** `relance`. Les passages déjà créés ainsi restent invisibles tant qu'on ne les
corrige pas (crayon → « À relancer »). Rappel du comportement : `absent` = non « traité » (reste dans les boîtes
restantes), compté dans `nbFoyersAbsents`, ajouté aux relances ; la relance met à jour le même document
(`nbPassages` + 1).

## Journal des modifications : écriture réservée à l'admin (décision 13/11)

`journal` reste en lecture/écriture admin seulement (`firestore.rules`). Conséquence connue et acceptée : `tracer()`
(`js/journal.js`) avale l'erreur de permission quand l'appelant est un équipier (session anonyme), donc **les
corrections et suppressions faites par les équipiers ne sont pas journalisées** ; seules celles de l'admin le sont.
Option étudiée puis écartée par l'utilisateur : `allow create: if request.auth != null` (équipiers en écriture seule) —
ne pas la reproposer sans nouvelle demande. À revoir si des corrections de montants sur le terrain posent problème,
ou avec la séparation du journal par caserne (il ne porte pas encore d'`organisationId`).

## Rues jumelles : la base d'adresses dédoublonnée (13/11)

La base d'adresses embarquée (`GEO_ADRESSES`, `js/geoloc.js`) range parfois les mêmes maisons sous deux noms de rue
(« Clos des Lilas » / « Residence le Clos des Lilas », « Clos des Vallons » / « Rue Clos des Vallons »…) : il fallait
lister les deux noms dans un secteur et chaque maison comptait deux fois (boîtes gonflées, points gris restants).
`donneesCommune()` renvoie désormais une version **dédoublonnée** (`dedoublonner`, calculée une fois par commune) :
- deux rues sont **jumelles** si leurs noms ont le même « cœur » (`coeurRue` : sans accents, sans mots vides
  rue/résidence/le/la/les/de/du/des/d/aux/au/et) à une lettre près, ET si leurs numéros se superposent (≥ 2 numéros
  communs à moins de 60 m, ≥ 60 % de la plus petite rue) ;
- le nom de l'une ou de l'autre désigne la même rue (`indicesRue`, utilisé par `nbFoyersSecteur`, `pointsSecteur`,
  `ruesDuSecteur`, `numerosDeRue`, `coordsRue`) ; un numéro présent dans la rue de référence (la plus fournie, à égalité
  le nom le plus court) n'est pas recompté sous l'autre nom ; les numéros propres à l'alias sont gardés ;
- résultat : 22 groupes, **213 adresses en double retirées** sur 10 007 (Houlbec-Cocherel surtout : tous les « Clos »).
  Sur la v6 des secteurs : total des boîtes 9 199 → 9 025 (Houlbec-Cocherel 592 → 472, Ménilles 1 297 → 285,
  Ménilles 2 475 → 454), adresses grises 792 → 757.
- Limites : les paires dont les noms diffèrent trop (« Route de Pacy » / « Rue de Pacy », « Chemin des Nouettes » /
  « Les Nouettes », « Res du Chp de la Cour » / « Residence du Champ de la Cour ») ne sont pas fusionnées. Le nom affiché
  dans la grille est celui de la rue de référence ; un passage déjà enregistré sous l'autre nom ne s'afficherait plus
  comme visité (aucun passage réel en base au 13/11). Les objectifs de calendriers déjà posés dans les secteurs ne sont
  pas recalculés.

## Formulaire secteur : diagnostic des rues saisies (13/11)

Les noms de rue saisis dans « Rues / zones » doivent correspondre à ceux de la base d'adresses (comparaison du nom
entier, insensible à la casse/aux accents/à la ponctuation) ; le fond de carte OpenStreetMap en utilise souvent d'autres
(« La Maison Coquerel » sur la carte, « Lieu Dit la Maison Coquerel » dans la base ; « Rue du Clos d'Ivry » sur la carte,
« Rue du Clos » dans la base). Une ligne approchante était acceptée sans erreur mais ne couvrait aucune adresse.
- `analyserRuesSecteur(commune, lignes)` (`js/geoloc.js`) : pour chaque ligne → `ok` (avec son nombre d'adresses),
  `inconnue` (avec jusqu'à 3 rues proches de la commune, `suggestions`), `doublon` (même rue qu'une ligne précédente,
  y compris sous un autre nom via les rues jumelles ; une même rue scindée en lignes à numéros restreints n'est pas un
  doublon), `vide` ou `sans_base` (commune absente de la base). Total des boîtes via `nbFoyersSecteur`.
  Rapprochement par mots du « cœur » du nom (`coeurRue`, mots proches à une lettre près, bonus si l'un contient l'autre,
  score > 0,5) ; les rues déjà couvertes par une autre ligne ne sont pas reproposées.
- `brancherDiagnosticRues()` (`js/app.js`, appelée par `showSecteurModal`) : encart `#s-rues-diag` sous le champ, mis à
  jour à la frappe (200 ms) et au changement de commune ; boutons « Remplacer par … » (les numéros `[…]` de la ligne
  sont conservés) et « Retirer cette ligne ». Une rue hors base reste autorisée (message explicatif) : elle est
  saisissable sur le terrain mais sans points sur la carte. Toutes les données affichées passent par `h()`.
- Testé : logique sur la base réelle (cas Maison Coquerel, Clos d'Ivry à La Heunière et à Houlbec, faute de frappe,
  restriction de numéros, jumelles, commune inconnue, ligne piégée) et formulaire réel dans un navigateur de test.
  Pas vérifié dans l'application déployée.
- Non traité : l'import CSV des secteurs n'affiche pas ce diagnostic.

## Saisie hors réseau et totaux de secteur atomiques (16/11)

Deux défauts connus (« écritures hors ligne attendues jusqu'à l'accusé serveur », « totaux de secteur recalculés par
lecture-écriture ») corrigés. **Mesuré avec le vrai SDK Firestore, serveur injoignable** : `addDoc` non résolu après 8 s,
`getDoc` d'un document hors cache non résolu après 12 s, `getDocs` résolu après ~8 s (cache), lecture du cache en 4 ms ;
les écouteurs voient l'écriture aussitôt (`hasPendingWrites`). L'interface attendait pourtant l'accusé : bouton bloqué sur
« … », doublons si on retapait.
- **`js/firebase.js`** : `ecritureLocale(promesse)` rend la main à l'accusé du serveur, ou après 2 s (tout de suite si
  `navigator.onLine` est faux) ; l'écriture reste suivie par le SDK (cache persistant, rejouée à la reconnexion) et comptée
  (`nbEcrituresEnAttente`, `surEcrituresEnAttente`). `surEcritureLente` (aucun accusé tout de suite) et `surEchecEcriture`
  (refus du serveur **après** que l'écran ait confirmé : règles, document supprimé…) alimentent des toasts dans `app.js`.
  `fsAdd/fsSet/fsUpdate/fsDelete` passent par là ; `fsAdd` crée l'identifiant côté client (`doc(collection)` + `setDoc`) ;
  `fsLot()` = lot atomique (`ajouter/modifier/supprimer/valider`). `fsGet/fsQuery/fsGetAll` lisent le cache directement quand
  le navigateur est hors ligne. `fsGetRapide/fsQueryRapide` (`lireAvecRepli`) : serveur d'abord, cache après 1 s —
  **réservées aux recherches faites avant une écriture** (secteur, passage existant, anti-doublon), jamais aux lectures
  d'affichage en bloc (un cache partiel fausserait les totaux). `lireSecteur(id,{rapide})` et `passagesDuSecteur(id,{rapide})`
  les utilisent sur les écrans équipier ; les pages admin gardent la lecture complète.
- **`js/tournee.js` — totaux par incréments atomiques** : `ajouterPassage`, `modifierPassage`, `supprimerPassage` (et
  `marquerRelance`) écrivent le passage **et** `increment(écart)` sur le secteur dans un même lot (`contributionPassage` :
  collecte = dons, foyers traités = don/offert/refus, absents = absent/relance, calendriers = don/offert, nb de passages).
  Plus de lecture avant d'écrire : pas de course entre deux équipiers, et rien à recalculer à partir d'un cache incomplet hors
  ligne. La caserne d'un nouveau passage est celle de la session (`organisationCourante()`), à défaut celle du secteur/équipe.
  Suppression d'un passage déjà supprimé : pas de second décompte. Si l'état précédent est introuvable : écriture simple +
  `recalculerTotauxSecteur` en arrière-plan (jamais hors ligne), la réconciliation corrigera le reste.
- **Réconciliation** : `statsGlobalesTournee()` renvoie `ecartsTotaux` (`ecartsTotauxSecteurs`, recomptage depuis les
  passages déjà chargés) ; le tableau de bord appelle `corrigerTotauxSecteurs` (au plus 1×/min) qui attend 3 s, **relit**
  chaque secteur et ses passages et ne réécrit que si l'écart persiste (un décalage entre les deux lectures de stats peut
  imiter un écart). Un même passage modifié par deux personnes au même instant peut encore faire dériver un total
  (états précédents identiques) : détecté et corrigé à la visite suivante du tableau de bord.
- **Pastille réseau** : « 🟢 En ligne » / « 🔴 Hors-ligne » + « · ⏳ N » (saisies sur l'appareil, pas encore confirmées),
  infobulle explicative.
- **Latences mesurées (vrai SDK)** : serveur injoignable mais navigateur « en ligne » : enregistrer un passage 2,0 s,
  modifier 3,0 s (jamais auparavant) ; navigateur hors ligne : 3 à 15 ms, anti-doublon 7 ms ; totaux locaux justes après
  ajout/modification/suppression hors ligne. Tests : Firestore simulé (ajouts, modifications, suppression ×2, 140 opérations
  simultanées sans écart, même passage en parallèle, faux écart, hors secteur, lot atomique) + SDK réel dans Chromium.
- Non vérifié : comportement avec un vrai serveur Firestore (règles, reconnexion), et refus tardif du serveur (signalé par
  `surEchecEcriture`, non simulable sans serveur). Les écritures admin passent aussi par `ecritureLocale` : un import long
  sur réseau lent peut afficher le toast « Enregistré sur cet appareil ».

## Activité des équipes, adresses sans secteur, Nouveautés équipier, contrôle de l'import CSV (17/11)

Quatre petits chantiers livrés ensemble (v1.17).
- **Dernière activité par équipe** (page Équipes) : `statsGlobalesTournee().parEquipe[]` expose `derniereSaisie` (plus grande
  `datePassage`, ventes hors secteur comprises) et `nbSaisiesAujourdhui` ; les cartes affichent « Dernière saisie » (en vert sous
  30 min) et « Saisies aujourd'hui » (`htmlActiviteEquipe`, `libelleDepuis` dans `tournee.js` : « il y a 12 min (14:32) »,
  « aujourd'hui à… », « hier à… », « le 13/11 à… »). Une relance ou une correction met à jour le passage sans changer sa date :
  elle ne compte pas comme saisie. **Rechargement manuel** (bouton « ↻ Actualiser ») et à chaque changement des équipes, pas
  d'intervalle : relire tous les passages à intervalle régulier coûterait des lectures Firestore (déjà un point sensible). Le
  nombre de saisies *en attente d'envoi* n'est pas visible côté admin : il vit dans le cache du téléphone de l'équipier.
- **Export CSV des adresses sans secteur** : lien « ⬇️ CSV » dans la légende de la carte du tableau de bord, à côté de « Adresses
  sans secteur (N) ». `adressesSansSecteur(secteurs)` (`geoloc.js`) est désormais **la** source des points gris de la carte
  (`afficherSecteursSurCarte`) et de l'export : mêmes 718 adresses sur la v7, vérifié identique avant/après dans le navigateur.
  `ruesSansSecteur` regroupe par rue ; une ligne par rue : commune, rue, adresses sans secteur, adresses de la rue dans la base,
  numéros, et « Ligne à coller dans Rues / zones » (nom de la base d'adresses, avec `[numéros]` quand le reste de la rue est déjà
  dans un secteur). Propriété testée : coller ces lignes dans un secteur couvre exactement les adresses listées (173 rues, 0 écart),
  et après ajout de toutes les lignes il ne reste aucune adresse grise.
- **« Nouveautés » côté équipier** : lien en bas de l'accueil terrain (`btn-changelog-terrain`, `.terrain-pied`), même modale que
  l'admin. `CHANGELOG` : les entrées propres à l'espace admin portent `admin: true` (1.2, 1.3, 1.5, 1.6, 1.10, 1.12, 1.13, 1.14) et sont
  masquées quand `APP.role === "equipier"` ; à poser sur toute future entrée qui ne concerne pas le terrain. L'écran de connexion
  (pas de rôle) montre tout.
- **Contrôle des rues à l'import CSV des secteurs** : avant d'écrire quoi que ce soit, `diagnostiquerImportSecteurs` (`geoloc.js`, mêmes
  statuts que le formulaire : inconnue / doublon / commune absente de la base) alimente la fenêtre `confirmerImportSecteurs` (`app.js`) :
  « Importer quand même », « Annuler l'import » (rien n'est modifié) ou « Rapport CSV ». **Seules les lignes nouvelles sont signalées** :
  celles déjà enregistrées dans le secteur (même nom + commune, champ `deja`) sont ignorées, sinon le fichier v7 déclencherait à chaque
  réimport 136 lignes « hors base » (HLM, lieux-dits) pourtant voulues. Sur un premier import de la v7 : 32 secteurs / 136 lignes ; en
  réimport à l'identique : aucune fenêtre. Liste plafonnée à 40 lignes dans la fenêtre (le reste dans le rapport).
- Testé : fonctions pures sur la vraie base d'adresses (Node), fonctions réelles de `app.js` extraites dans une page de test
  (Chromium : cartes Équipes avec XSS dans un nom d'équipe, export CSV, filtre du changelog, fenêtre d'import et son rapport, plafond de
  40 lignes, texte piégé échappé), carte avant/après identique. **Non testé dans l'application déployée** (écran terrain réel, import
  CSV avec un vrai Firestore).

## Regroupements d'adresses « Même boîte que… » : choix dans une liste, décompte juste, deux secteurs (25/11)

Constat de l'utilisateur : un foyer peut occuper 3 numéros répartis sur 2 rues (2 + 1). Le regroupement existait déjà
(`secteur.fusions`, voir `fusionnerAdresses`), mais deux défauts mesurés sur des secteurs réels de la v7 : une adresse d'une rue
d'un **autre secteur**, ou **mal saisie**, retranchait quand même une boîte au secteur d'origine (−2 au lieu de −1) ; et les adresses
se **tapaient à la main** (`prompt`), d'où les fautes de nom de rue.
- **Décompte** : `adresseComptee(secteur, "12 Rue X")` (`geoloc.js`) applique exactement la règle de `nbFoyersSecteur` + les
  compléments ajoutés à la main (vérifié : mêmes totaux sur les 39 secteurs de la v7). `nbBoitesReelles` (`app.js`) ne retranche plus
  que les adresses regroupées qui sont réellement des boîtes de CE secteur (`nbSecondairesComptees`, sans doublon).
- **Deux secteurs** : une adresse regroupée qui se trouve dans un autre secteur de la même commune (même `cleBaseCommune`) y est reprise
  par une fusion **miroir** (`{ principale, secondaires, miroir:true }` dans `fusions` de ce secteur) : elle n'y est plus comptée ni
  proposée dans la grille, la boîte n'est visitée que depuis le secteur d'origine. `planifierFusion` / `planifierAnnulationFusion`
  (`geoloc.js`, fonctions pures) calculent les fusions à écrire ; `fusionnerAdresses` / `annulerFusion` (`secteurs.js`) les écrivent en
  **un lot atomique** (`fsLot`), y compris hors ligne. Les voisins sont lus par `lireSecteursVoisins` (`fsQueryRapide` : serveur, cache
  après 1 s). Refaire un regroupement avec la même adresse principale retire les anciens miroirs ; « séparer » les retire tous ; refaire
  le même regroupement ne change rien. Une adresse d'une **autre commune** n'est jamais touchée.
- **Choix des adresses** : `mnFusionner` ouvre la fenêtre `#modal-fusion` : rues du secteur proposées d'emblée, puis suggestions dès les
  premières lettres (`suggererRues` : rues contenant tous les mots saisis, à défaut rues proches à une lettre près), pastille « ce
  secteur » / nom d'un autre secteur / « aucun secteur » ; on touche ensuite les numéros de la base (+ numéros ajoutés à la main) ; adresses
  choisies en pastilles retirables ; l'adresse de départ n'est pas sélectionnable ; note quand une adresse est dans un autre secteur.
  Seule la liste des rues est redessinée à la frappe (le champ garde le focus et le clavier du téléphone). Un numéro absent de la base se
  crée d'abord avec « Ajouter un numéro ou un nom ». Toutes les données affichées passent par `h()`.
- Testé : logique sur la vraie base (Node + Firestore simulé : même secteur, deux secteurs, ré-regroupement, annulation, adresse
  inexistante, idempotence, autre commune) et fenêtre réelle de `app.js` dans Chromium (suggestions, faute de frappe, focus conservé,
  texte piégé échappé, échec serveur, succès). **Non testé dans l'application déployée.**
- Limites : un foyer dont une adresse n'est dans aucun secteur reste « regroupé » mais cette adresse ne retranche rien nulle part ;
  `inhabitees` n'a pas reçu le même traitement (une adresse marquée inhabitée est toujours choisie dans la grille d'un secteur).

## Avancement des équipes aux boîtes traitées, secteur « En cours » automatique (25/11)

Constat de l'utilisateur sur la page Classement : une équipe qui a commencé son secteur reste à « 0 % des secteurs terminés ». Le
pourcentage était (secteurs clôturés ÷ secteurs de l'équipe) : pour les équipes à **un seul secteur** (24 sur 31 dans la v7) il ne
valait que 0 % ou 100 % (jamais 🥉/🥈/🥇, saut direct à 🏆), et le statut « En cours » n'était posé par rien (`demarrerSecteur` n'a
jamais été appelée) : un secteur travaillé restait « Affecté » jusqu'au bouton « ✅ Clôturer » de l'admin.
- **Avancement** (`avancementEquipe`, `gamification.js`) : boîtes traitées ÷ boîtes des secteurs de l'équipe. Traitées = `nbFoyersVisites`
  du secteur (dons, offerts, refus — pas les absents, comme « boîtes restantes » de l'accueil équipier), plafonnées au nombre de boîtes
  du secteur ; un secteur **clôturé** compte pour toutes ses boîtes ; boîtes = `nbBoitesReelles`. Plafonné à **99 %** tant que tout
  n'est pas traité, **jamais 0 %** dès qu'une boîte l'est ; secteurs sans boîtes connues (rues non renseignées) : repli sur la part de
  secteurs terminés. Rend `{ pct, nbSecteurs, nbTermines, boitesTotal, boitesTraitees }`. Les paliers (0/25/50/75/100) sont inchangés mais
  mesurent désormais l'avancement. Utilisé par la page Classement, son podium, le widget classement du tableau de bord et « Ma progression »
  de l'accueil équipier ; texte : `libelleAvancement` (« 40% des boîtes traitées · 1/3 secteurs terminés »).
- **Badges** : 🏁 Mission accomplie et 🔥 Série de 3 restent liés à la clôture réelle (`pourcentCompletionEquipe` = part de secteurs
  clôturés, conservée) : 100 % des boîtes sans clôture ne donne pas 🏁.
- `nbBoitesReelles` (et la règle « seules les adresses regroupées réellement comptées dans le secteur sont retranchées ») a été **déplacée de
  `app.js` vers `secteurs.js`** pour être partagée avec `gamification.js` ; `app.js` l'importe.
- **« En cours » automatique** : après un passage enregistré, `ajouterPassage` appelle (sans attendre ni faire échouer la saisie)
  `demarrerSecteurSiBesoin` (`secteurs.js`) : lecture rapide du secteur puis `statut:"en_cours"` + `dateDebut` **seulement s'il est encore
  « Affecté »** (un secteur déjà en cours ou clôturé n'est jamais touché). **Hors ligne on s'abstient** : un cache périmé pourrait rouvrir un
  secteur clôturé entre-temps ; le passage suivant en ligne, ou le rattrapage ci-dessous, s'en charge.
- **Rattrapage** (saisies faites avant ce mécanisme ou hors ligne) : `statsGlobalesTournee()` renvoie `secteursADemarrer` (secteurs « Affecté »
  ayant déjà des passages, avec la date du premier passage ; les ventes hors secteur sont ignorées) ; le tableau de bord appelle
  `demarrerSecteurs` (au plus 1×/min) qui **relit chaque secteur avant d'écrire** (un secteur clôturé entre-temps n'est pas rouvert).
- Effets de bord à connaître : (1) l'alerte du tableau de bord « Secteurs en cours depuis plus de 3 jours » (rappel de clôture), jusque-là
  toujours vide, devient active et listera les secteurs commencés depuis ≥ 3 jours et non clôturés ; (2) l'import CSV et « Affecter par nom »
  ne réaffectent pas les secteurs « en cours » : un secteur commencé est donc protégé ; (3) `affecterEquipe` repasse le secteur à « Affecté »
  (la première saisie suivante le remet « En cours »).
- Testé : formule (26 vérifications, Firestore simulé : un seul secteur, plusieurs secteurs pondérés, plafonds, repli, vrai décompte de
  Pacy 1, badges, premier passage, passages suivants, secteur clôturé, hors ligne, rattrapage et relecture avant écriture) et l'accueil
  équipier dans Chromium. **Non testé dans l'application déployée.** Le guide équipier décrit encore « Ma progression » comme la part des
  secteurs terminés : à mettre à jour.

## Foyer absent : compté comme traité au 3ᵉ passage, statut « Sans réponse » (25/11)

Question de l'utilisateur : « au bout de combien de passages les boîtes absentes sont comptabilisées ? » — jusque-là **jamais** : un
absent restait « à revoir » (non traité) quel que soit le nombre de relances. **Décision : 3 passages**, puis (même jour) un **statut
distinct « Sans réponse »** plutôt que de garder « Absent ».
- Règle (`NB_PASSAGES_MAX = 3`, `STATUT_SANS_REPONSE = "sans_reponse"`, `sansReponseDefinitif(p)` dans `secteurs.js`) : un passage
  `absent`/`relance` dont `nbPassages` ≥ 3 (1 à la saisie, +1 à chaque relance : le **3ᵉ passage** encore absent) passe au statut
  **`sans_reponse`** et compte comme **traité** (`nbFoyersVisites`, plus `nbFoyersAbsents`), donc dans « boîtes traitées / restantes »,
  l'avancement des équipes (v1.19) et les totaux du secteur. Avant le 3ᵉ passage rien ne change. Le prédicat reconnaît aussi les passages
  encore `absent`/`relance` déjà à 3 passages (saisis avant ce statut) : ils comptent pareil, **sans migration** (le statut est réécrit à
  leur prochaine modification).
- Appliquée aux **trois** calculs de totaux pour qu'ils ne se contredisent pas : `contributionPassage` (incréments atomiques),
  `ecartsTotauxSecteurs` (réconciliation, via `contributionPassage`) et `recalculerTotauxSecteur` (réparation). Les compteurs calculés côté
  client à partir des passages suivent la même règle : « traités / absents / boîtes restantes » de la page d'un secteur (un oubli de la
  première version de la règle, corrigé) et l'avancement des statistiques par secteur.
- `modifierPassage` (`tournee.js`) force `statut:"sans_reponse"`, `aRelancer:false` dès que l'état résultant est un sans-réponse définitif :
  quelle que soit la fenêtre (relance, correction ✏️, `marquerRelance`), le foyer sort des relances et **un absent à ce stade ne peut pas y
  être remis**. Un résultat ultérieur (don, offert, refus) le compte normalement, sans double compte ; la fenêtre de correction présente un
  « sans réponse » comme un absent (bouton Absent sélectionné) et il reprend son statut à l'enregistrement.
- Affichage : libellé « Sans réponse » (`STATUT_PASSAGE_LABEL`), badge/ligne/pastille **grise** (`.badge--sans_reponse`, `.tr--sans_reponse`,
  `.passage-item--sans_reponse`), numéro gris `#6B7280` dans la grille de la rue (la légende l'affiche). Dans les **statistiques** et « Mon bilan »,
  un foyer sans réponse reste compté comme une **absence** (c'est ce qu'il est : le taux d'absence reste juste) ; le tableau de bord (« 🔕 N sans
  réponse », `stats.nbSansReponse`), le PDF du bilan, le journal et l'historique par adresse le nomment. `stats.nbAbsents` ne compte plus ces foyers.
- Interface de relance : au 3ᵉ passage la fenêtre « Résultat de la relance » remplace la case « Garder dans la liste des relances » par un
  avertissement (`.rl-dernier`) et confirme par un toast ; la fenêtre d'un numéro indique « compté comme traité après 3 passages ».
- Limites : les passages déjà à 3 passages avant ce changement ont leurs **totaux** corrigés par la réconciliation du tableau de bord mais
  restent marqués « à relancer » jusqu'à leur prochaine modification ; la progression d'une rue dans la grille de saisie compte tout passage
  enregistré comme fait (comportement antérieur, inchangé). Le guide équipier décrit encore la relance sans cette règle.
- Testé (Firestore simulé : 1ᵉʳ/2ᵉ/3ᵉ passage, sortie des relances, réconciliation et recalcul identiques, correction ramenée à « sans
  réponse », don ensuite, suppression, refus au 3ᵉ passage, avancement, passages anciens non migrés, compteurs) et fenêtres de relance et de
  secteur dans Chromium. **Non testé dans l'application déployée.**

## Accès administrateurs : page Configuration fonctionnelle, règles `admins` (02/12)

Question de l'utilisateur : « comment j'ajoute des accès aux personnes dans la vue Amicale ? ». Le champ « Admins autorisés (emails) » de la page
Config **n'a jamais pu fonctionner** : il voulait lister puis écrire `admins/{email}`, or les règles n'autorisaient que la lecture de SON PROPRE
document (vérifié à l'émulateur : lister la collection et y écrire sont refusés, même pour un super-admin). Les accès se créaient donc à la main dans
la console Firebase (document `admins/<e-mail en minuscules>` avec `organisationId`).
- **Règles** (`firestore.rules`, bloc `match /admins/{email}`) : lecture de son propre document ; un admin lit et **liste** (requête filtrée
  `where organisationId == sa caserne`, exigence des règles) les admins de sa caserne ; un super-admin lit/liste tout ; **création** : identifiant
  en minuscules, champ `email` = identifiant, un admin ne crée que pour SA caserne et jamais un `superAdmin` ; **modification** : seulement les
  admins de sa caserne, sans changer de caserne ni promouvoir en super-admin ; **suppression** : jamais son propre compte (même un super-admin), un admin ne
  retire ni un super-admin ni une autre caserne. Un compte sans `organisationId` (ancien) vaut « pacy » ; un super-admin sans `organisationId`
  (cas du compte de l'utilisateur) n'est lisible que par un super-admin. `superAdmin:true` ne se pose que dans la console.
- **Fonctions** (`firebase.js`) : `listerAdmins({superAdmin, organisationId})`, `ajouterAdmin({email, organisationId, par})` (`setDoc` merge,
  `{email, organisationId, grantedAt, grantedBy}`), `retirerAdmin(email, {moi})`, `normaliserEmailAdmin`, `emailAdminValide`. Écritures **directes,
  sans file hors ligne** (`operationAdmin` : réseau requis, 12 s maximum) : l'admin doit voir tout de suite si les règles acceptent ou refusent.
- **Interface** (`renderConfig`, `htmlListeAcces`, `messageErreurAcces`) : carte « 👥 Accès à l'espace Amicale » : liste (badges « Vous », « Super-admin »,
  nom de la caserne pour un super-admin), « Retirer » (confirmation ; masqué pour soi-même et, hors super-admin, pour un super-admin), ajout par e-mail
  (un super-admin choisit la caserne). Enregistrer la configuration n'écrit plus `admins` (la clé `config.admins` des anciennes versions reste, inerte).
  Si Firestore refuse, le message demande de **republier `firestore.rules`**.
- **À faire à la main après déploiement** : republier `firestore.rules` dans la console Firebase (Firestore → Règles → Publier) ; la CI ne le fait pas.
  Avant cela, la carte affiche ce message d'erreur et le reste de l'appli n'est pas touché.
- Limites : un admin simple ne voit dans la liste que les comptes qui portent `organisationId` (un ancien compte sans ce champ est visible de lui seulement
  pour sa propre ligne « Vous ») ; un compte déjà admin d'une autre caserne ne peut pas être ajouté par un admin simple (refusé) ; la personne doit se
  connecter avec l'adresse exacte saisie (compte Google).
- **Testé à l'émulateur Firestore** (Java + `firebase-tools` + `@firebase/rules-unit-testing` ; le jar de l'émulateur se télécharge dans ce bac à sable) :
  29 groupes de vérifications sur les règles (lecture, liste, ajout, modification, retrait, anonymes, régressions) et 19 sur les vraies fonctions de
  `firebase.js` branchées sur ces règles (dont : une personne ajoutée a réellement accès à `config`, une personne retirée le perd aussitôt) ; interface dans
  Chromium (admin simple, super-admin, refus, liste illisible, texte piégé échappé). **Non testé dans l'application déployée.**

## Points d'adresse de la carte : croix de couleur selon la saisie de l'équipier (27/12, v1.23)

Demande de l'utilisateur : le visuel des points d'adresse (carte de l'équipier **et** carte du tableau de bord de l'Amicale) doit
changer selon ce que l'équipier a saisi. Avant : tous les points d'un secteur avaient la couleur du secteur, quelle que soit la saisie.
**Premiers jets écartés** : (1) recolorer tout le point dans la couleur du statut ; (2) garder la couleur du secteur et y ajouter une croix.
L'utilisateur veut finalement **une croix de couleur, sans la couleur du secteur** une fois le passage saisi.
- **Rendu** : tant qu'une adresse n'est **pas visitée**, son point a la **couleur de son secteur** (c'est ce qui distingue les secteurs entre eux).
  Dès qu'un passage est saisi, le **rond perd la couleur du secteur** (blanc neutre, fin contour gris) et ne garde qu'une **croix ✕ de la couleur
  du statut**. Un point saisi est plus gros (×1,8) pour que la croix se lise, et dessiné **au-dessus** de ses voisins non visités (`bringToFront`).
  Conséquence assumée : un point saisi n'indique plus son secteur par sa couleur (la zone légère et les voisins non visités le font encore).
  Couleurs de croix = `COULEURS_STATUT_NUM`, désormais exportée par `carte.js` (elle vivait dans `app.js`) et **partagée avec la grille des
  numéros** : don vert `#16A34A`, offert bleu `#2563EB`, refus rouge `#EF4444`, absent jaune `#EAB308`, à relancer orange `#F97316`, sans
  réponse gris `#6B7280`. **Inhabitée** = point vide (blanc, contour de la couleur du secteur). Les points gris « sans secteur » ne changent pas.
- **Dessin de la croix** : Leaflet ne sait pas dessiner une croix dans un `circleMarker`. `creerPoint()` (`carte.js`) crée une sous-classe de
  `L.CircleMarker` (définie à la première utilisation, Leaflet n'étant chargé qu'à l'ouverture d'une carte) dont `_updatePath` appelle le dessin du
  cercle du rendu canvas puis trace la croix sur le même contexte (`_croix` = couleur, `null` = pas de croix). Reste en rendu canvas : des
  milliers de points sans coût DOM. Marche seulement avec `L.canvas` (les trois cartes l'utilisent). `pastilleLegende(type, couleur)` dessine les
  pastilles des légendes (SVG), `type` = `"croix"` (rond blanc + croix), `"vide"` (inhabitée) ou `"plein"` (pas encore visitée).
- **Lien point ↔ passage** (`geoloc.js`) : `adressesSecteur(secteur)` (`pointsSecteur` en dérive, résultat identique) rend `{lon, lat, numero, rue,
  cle}` ; `cleAdresse(commune, "12 Rue X")` donne la même clé quelle que soit la casse, les accents, la ponctuation ou le nom **jumeau** de la
  rue (une adresse saisie sous « Residence le Clos des Lilas » colore le point de « Clos des Lilas ») ; `indexerPassages(commune, passages)`
  (le plus récent l'emporte, les ventes hors secteur sont ignorées) ; `etatsAdresses(secteur, adresses, indexSecteur, indexBase)` rend
  `{statut, passage}` par adresse. Une adresse **regroupée** (« Même boîte que… ») prend l'état de sa principale — même quand celle-ci est dans
  un autre secteur de la commune (regroupement miroir, d'où `indexBase`) ; une adresse **inhabitée** prime sur un passage (comme dans la grille).
  La croix suit `statut` (comme la grille) : un absent noté « à relancer » reste jaune, orange = statut `relance`.
- **Carte de l'équipier** (`afficherSecteurUnique(map, secteur, passages)`, `majPointsSecteurUnique(map, secteur, passages)`) : les croix se
  mettent à jour à chaque changement de la liste des passages (écouteur `ecouterPassagesSecteur`) et du document du secteur (regroupement, inhabitée) ;
  seuls les points dont l'état change sont redessinés. Fonctionne hors ligne (les écouteurs voient les écritures locales). Légende sous la carte.
  Un secteur à polygone précalculé (`POLYGONES_SECTEURS`) ou sans adresses connues n'a pas de points : rien ne change pour lui.
- **Carte du tableau de bord** : `afficherSecteursSurCarte(map, secteurs, equipes, passages, {conserverVue})`. Les passages sont ceux que
  `refreshDashboard` lit déjà (variable `passagesCarte`) : **aucune lecture Firestore de plus**. Toucher un point ouvre l'adresse, son état, le
  montant d'un don et l'équipe, puis la fiche du secteur (fenêtre construite à l'ouverture : pas de coût pour des milliers de points ; tout passe par
  `esc()`). Deux garde-fous : la carte se redessine **une seule fois à la fois** (`refreshCarte` / `dessinerCarte`, sinon deux dessins qui se
  chevauchent superposaient des points aux couleurs périmées) et **la vue n'est plus recadrée** après le premier dessin (`conserverVue` : sans cela,
  chaque saisie d'un équipier ramenait l'administrateur à la vue d'ensemble). Légende des croix sous la carte.
- **Rafraîchissement** : la carte du tableau de bord se redessine quand un secteur change (écouteur `ecouterSecteurs`), donc à chaque saisie qui
  modifie les totaux. Limite connue : une correction qui ne change aucun total (ex. absent → à relancer sans nouvelle visite) n'est visible sur la
  carte qu'au prochain changement d'un secteur ou en rouvrant le tableau de bord. Un écouteur sur tous les passages réglerait cela mais ajouterait
  des lectures Firestore (point sensible) : non fait.
- Testé dans Chromium (Leaflet + turf réels, vraie base d'adresses de Pacy-sur-Eure, deux secteurs ; captures à plusieurs zooms) : croix par statut, vente hors secteur
  ignorée, regroupement et regroupement miroir, inhabitée, don → refus → suppression sur la carte de l'équipier, fenêtre d'un point (texte piégé
  échappé), vue conservée au redessin ; fonctions de `geoloc.js` comparées à l'ancien `pointsSecteur` sur 3 communes. **Non testé dans
  l'application déployée** (écrans réels avec Firestore).

## Structure du code

Build modulaire → fichier unique. Ne jamais éditer `index-monofichier.html`
directement : c'est un artefact généré, régénéré par `build.py` à partir de
`css/style.css` et des modules `js/*.js`.

```
css/style.css
js/firebase.js, secteurs.js, tournee.js, carte.js, historique.js,
   gamification.js, pdf.js, vocal.js, geoloc.js, install.js, maj.js,
   notifications.js, journal.js, app.js   (14 modules, app.js en dernier)
build.py                → génère index-monofichier.html
index.html               → shell de dev, charge les modules directement
manifest.json, sw.js
icons/                    → 15 tailles (icon48 → icon512, maskable192/512, favicon32)
firestore.rules           → règles de sécurité (à republier manuellement en console)
functions/                → Cloud Function équipier, écrite mais non déployée
scripts/                  → (dossier supprimé : les scripts one-off de migration et d'import de quotas ont été retirés ;
                            les quotas/rues/équipes s'importent désormais par CSV dans « Secteurs »)
```

Après toute modification des modules, relancer `python3 build.py` pour
regénérer le monofichier avant de tester/déployer. Une CI GitHub Actions
(`.github/workflows/build.yml`) échoue si le monofichier committé n'est pas
à jour, ou si un module a une erreur de syntaxe.

## Outils & infra

- **Backend** : Firebase / Firestore (`belenos-611bd` pour le développement/
  test, `calendrier-pacy` en production réelle), architecture single-site
  multi-tenant
- **Build** : script Python maison (`build.py`), pas de bundler externe
- **PWA** : service worker (`sw.js`) avec cache versionné
- **CI** : GitHub Actions, build + vérification syntaxique à chaque push
- **Hosting** : ✅ **déployé et fonctionnel** sur `https://agnyra.web.app`
  (site Hosting nommé "agnyra" dans le projet `belenos-611bd`, gratuit,
  plan Spark). Déploiement **automatique** via `.github/workflows/
  deploy.yml` à chaque push sur `main`/`claude/verify-build-index-qymiy0`
  (même mécanisme que le projet Planning PIN de l'utilisateur :
  `FirebaseExtended/action-hosting-deploy@v0`, authentifié par le secret
  GitHub `FIREBASE_SERVICE_ACCOUNT_AGNYRA`) — zéro CLI locale nécessaire,
  tout se fait dans les consoles web Firebase/GitHub (voir README.md pour
  la procédure). Une CLI locale reste possible en repli (`firebase deploy
  --only hosting`).
  `agnyra.web.app` a dû être ajouté aux "Authorized domains" de Firebase
  Authentication (console → Authentication → Settings) pour que la
  connexion Google fonctionne — un nouveau domaine/site Hosting n'est pas
  autorisé par défaut, seuls `localhost` et le domaine par défaut du
  projet le sont. À refaire pour tout futur domaine personnalisé.
  Distinct du "cutover réel" (les vrais équipiers restent sur
  `calendrier-pacy`) — c'est juste une URL publique pour l'app qui utilise
  déjà `belenos-611bd`.
