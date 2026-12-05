# LightShare

Client mail web léger pour étudiants, réalisé dans le cadre d'un projet universitaire.

LightShare permet de se connecter, consulter sa boîte de réception, lire et envoyer des emails, repérer les emails importants (examens, cours, échéances) et retrouver les emails d'un enseignant à partir d'un module.

> **Messagerie simulée.** Aucun serveur mail n'est utilisé : les emails sont des documents stockés dans MongoDB, et l'envoi se fait uniquement entre comptes LightShare. Toutes les données du seed sont fictives.

---

## Sommaire

- [Stack technique](#stack-technique)
- [Installation](#installation)
- [Lancer l'application](#lancer-lapplication)
- [Comptes de démonstration](#comptes-de-démonstration)
- [Fonctionnalités](#fonctionnalités)
- [Routes](#routes)
- [Tests et qualité](#tests-et-qualité)
- [Structure du projet](#structure-du-projet)
- [Documentation et décisions](#documentation-et-décisions)
- [Sécurité](#sécurité)
- [Limites connues](#limites-connues)

---

## Stack technique

| Élément | Choix |
|---|---|
| Serveur | Node.js 20 ou plus, Express 5 |
| Base de données | MongoDB (local), Mongoose |
| Vues | EJS, Bootstrap 5 chargé par CDN |
| Sessions | `express-session`, stockées dans MongoDB avec `connect-mongo` |
| Mots de passe | `bcryptjs` (hachage bcrypt, sans compilation native) |
| Tests | Jest, Supertest, `mongodb-memory-server` (base en mémoire) |
| Qualité | ESLint |

Le code utilise CommonJS (`require`).

---

## Installation

### Prérequis

- **Node.js 20.19 ou plus** (`node -v`).
- **MongoDB** installé en local. Sur macOS avec Homebrew :

  ```bash
  brew tap mongodb/brew
  brew install mongodb-community
  brew services start mongodb-community
  mongosh --eval "db.runCommand({ ping: 1 })"   # attendu : { ok: 1 }
  ```

  Pour l'arrêter : `brew services stop mongodb-community`.

> **Attention (macOS) :** l'installation de `mongodb-community` installe aussi une version récente de Node.js dans `/opt/homebrew/bin`, qui peut passer avant votre version habituelle. Vérifiez `node -v` après l'installation, et utilisez `nvm` si besoin.

### Étapes

```bash
git clone <url-du-dépôt> lightshare
cd lightshare
npm install
cp .env.example .env
```

Puis éditez `.env` :

| Variable | Rôle | Exemple |
|---|---|---|
| `MONGO_URI` | Adresse de la base MongoDB | `mongodb://127.0.0.1:27017/lightshare` |
| `PORT` | Port HTTP du serveur (3000 par défaut) | `3000` |
| `SESSION_SECRET` | Secret de signature des sessions | une longue chaîne aléatoire |

Pour générer un secret :

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Le serveur refuse de démarrer si `MONGO_URI` ou `SESSION_SECRET` manque. Le fichier `.env` est ignoré par git : ne le committez jamais.

---

## Lancer l'application

```bash
npm run seed    # remplit la base avec des données fictives
npm start       # démarre le serveur
```

Sortie attendue :

```
MongoDB connecté (base "lightshare")
LightShare démarré sur http://localhost:3000
```

Ouvrez <http://localhost:3000/login>.

> **Le seed est destructif :** il vide les collections `users`, `emails` et `modules` avant de les remplir. Ne le lancez jamais sur une base qui contient des données à conserver. Les dates des emails sont calculées par rapport au moment où le seed est lancé.

### Scripts npm

| Commande | Action |
|---|---|
| `npm start` | Démarre le serveur (`src/server.js`) |
| `npm run seed` | Recrée les données de démonstration (`seed/seed.js`) |
| `npm test` | Lance tous les tests (Jest) |
| `npm run lint` | Vérifie le code (ESLint) |

Un contrôle de santé est disponible sur `GET /health`, qui répond `{"status":"ok"}`.

---

## Comptes de démonstration

Tous les comptes créés par le seed ont le mot de passe **`demo1234`**. Ce sont des comptes fictifs, réservés au développement.

| Rôle | Nom | Email |
|---|---|---|
| Enseignante | Claire Martin | `claire.martin@lightshare.test` |
| Enseignant | Hugo Bernard | `hugo.bernard@lightshare.test` |
| Enseignante | Nadia Rousseau | `nadia.rousseau@lightshare.test` |
| Étudiante | Alice Durand | `alice.durand@lightshare.test` |
| Étudiant | Bastien Leroy | `bastien.leroy@lightshare.test` |
| Étudiante | Chloé Petit | `chloe.petit@lightshare.test` |
| Étudiant | Yanis Moreau | `yanis.moreau@lightshare.test` |

L'email de connexion est comparé **exactement** : saisissez-le en minuscules, sans espace.

Le seed crée aussi **34 emails** et **4 modules** :

| Code | Intitulé | Enseignant(s) |
|---|---|---|
| `INF201` | Programmation web | Claire Martin |
| `INF305` | Bases de données | Claire Martin |
| `MAT101` | Analyse | Hugo Bernard |
| `PRJ400` | Projet tutoré | *(aucun)* |

---

## Fonctionnalités

### Sprint 1 — Connexion et boîte de réception

- Connexion par email et mot de passe, avec un message d'erreur identique pour un email inconnu et un mot de passe faux.
- Session de 60 minutes d'inactivité, stockée dans MongoDB ; déconnexion.
- Boîte de réception : emails reçus, du plus récent au plus ancien, non lus en gras. Chaque utilisateur ne voit que ses propres emails.

### Sprint 2 — Lire et envoyer un email

- Lecture d'un email : expéditeur, destinataires, objet, date, corps. L'ouvrir le marque comme lu pour ce destinataire seulement.
- Envoi à un ou plusieurs destinataires, séparés par des virgules :
  - une adresse mal formée ou un corps vide bloquent l'envoi ;
  - un objet vide est accepté et s'affiche « (sans objet) » ;
  - les adresses inconnues sont ignorées avec un avertissement ; si aucune n'existe, l'envoi est refusé.
- Un email envoyé à plusieurs destinataires est **un seul document** MongoDB.

### Sprint 3 — Emails importants

- Tags **Examen**, **Cours** et **Échéance**, détectés par mots-clés dans l'objet et le corps, calculés à l'enregistrement de l'email. Un email est important s'il a au moins un tag.
- Règles de détection : majuscules et accents ignorés, mot entier uniquement (« CC » ne se déclenche pas dans « accord »), pluriel simple accepté.
- Badges de tags dans les listes et sur la page de lecture.
- Page **Importants** (`/important`) avec un filtre par tag.
- Chaque destinataire peut forcer un email en « important » ou « non important » ; son choix l'emporte sur les tags, pour lui seul.

Le dictionnaire des mots-clés est dans [`src/config/keywords.js`](src/config/keywords.js). Les mots « note », « rendu » et « remise » en ont été écartés volontairement, car trop ambigus.

### Sprint 4 — Emails d'un module

- Liste des modules avec le nom et l'adresse de leurs enseignants.
- Page d'un module et recherche par liste déroulante.
- Un email apparaît pour le module X si son expéditeur enseigne X **et** si l'objet ou le corps cite le code ou le nom de X. Si l'enseignant n'enseigne que X, tous ses emails apparaissent.
- Seuls les emails reçus par l'utilisateur sont cherchés.

---

## Routes

Toutes les routes, sauf `/health` et `/login`, exigent d'être connecté. Sans session, elles redirigent vers `/login`.

| Méthode | Route | Rôle |
|---|---|---|
| `GET` | `/health` | Contrôle de santé |
| `GET` | `/login` | Formulaire de connexion |
| `POST` | `/login` | Connexion |
| `POST` | `/logout` | Déconnexion |
| `GET` | `/inbox` | Boîte de réception |
| `GET` | `/emails/:id` | Lire un email (404 s'il n'existe pas ou appartient à un autre) |
| `POST` | `/emails/:id/importance` | Forcer l'importance : `important`, `normal` ou `auto` (retour aux tags) |
| `GET` | `/compose` | Formulaire d'envoi |
| `POST` | `/emails/send` | Envoyer un email |
| `GET` | `/important` | Emails importants, filtre facultatif `?tag=Examen`, `Cours` ou `Échéance` |
| `GET` | `/modules` | Liste des modules et de leurs enseignants |
| `GET` | `/modules/:code` | Enseignants et emails d'un module (404 si inconnu) |
| `GET` | `/search?module=CODE` | Même page, avec une liste déroulante des modules |

---

## Tests et qualité

```bash
npm test
npm run lint
```

Les tests n'utilisent pas votre base locale : chaque fichier démarre une base MongoDB **en mémoire** avec `mongodb-memory-server`. Au premier lancement, celle-ci télécharge un binaire MongoDB d'environ 100 Mo, gardé ensuite en cache.

| Fichier | Contenu |
|---|---|
| `tests/health.test.js` | Route `/health` |
| `tests/auth.test.js` | Connexion, déconnexion, session (AC1.1 à AC1.7, AC1.11, AC1.12) |
| `tests/inbox.test.js` | Boîte de réception (AC1.8 à AC1.10) |
| `tests/email-read.test.js` | Lecture d'un email (AC2.1 à AC2.6) |
| `tests/send.test.js` | Envoi d'un email (AC2.6 à AC2.18) |
| `tests/tags.test.js` | Détection des tags (AC3.1 à AC3.11, sigles, ponctuation) |
| `tests/important.test.js` | Tags à l'envoi, badges, `/important`, choix d'importance |
| `tests/moduleSearch.test.js` | Recherche par module (AC4.1 à AC4.13) |
| `tests/search.test.js` | Page `/search` |
| `tests/security.test.js` | Injections NoSQL (formulaire, JSON, paramètres d'URL) |

Chaque test qui couvre un critère d'acceptation porte son identifiant (`AC1.1`, `AC2.3`…) dans son nom.

> **Note technique :** `npm test` lance Jest avec `--experimental-vm-modules`, car le driver MongoDB 7 charge un module de Node par un `import()` dynamique, que Jest ne gère pas sans cette option.

---

## Structure du projet

```
lightshare/
├── docs/
│   └── exigences.md        Critères d'acceptation et décisions, par sprint
├── seed/
│   └── seed.js             Données de démonstration (npm run seed)
├── src/
│   ├── app.js              Application Express (sans démarrage du serveur)
│   ├── server.js           Connexion MongoDB et démarrage du serveur
│   ├── config/
│   │   └── keywords.js     Dictionnaire des tags
│   ├── middlewares/
│   │   └── requireAuth.js  Redirige vers /login sans session
│   ├── models/             User, Email, Module (Mongoose)
│   ├── routes/             auth, inbox, emails, compose, important, search
│   ├── services/           tags, importance, moduleSearch (logique métier)
│   ├── utils/              format des dates, texte, données des listes
│   └── views/              Vues EJS et fichiers partagés (partials/)
├── tests/                  Tests Jest et Supertest, helpers.js
├── .env.example            Modèle de configuration
├── eslint.config.js
└── jest.setup.js           Secret de session pour les tests
```

---

## Documentation et décisions

[`docs/exigences.md`](docs/exigences.md) est la référence du projet : **il fait autorité** sur le comportement attendu. Pour chaque sprint, il contient :

- les critères d'acceptation au format *Given / When / Then* (`AC1.x` à `AC4.x`) ;
- un tableau des décisions prises (`D1` à `D12`, `D2.1` à `D2.9`, `D3.1` à `D3.6`, `D4.1` à `D4.5`).

En cas de désaccord entre un test et le code, on se réfère aux critères : un test qui reflète fidèlement son critère n'est pas modifié pour faire passer le code.

---

## Sécurité

- **XSS :** toutes les données sont affichées avec `<%=` (échappées). `<%-` ne sert qu'à inclure des fichiers de vue.
- **Injection NoSQL :** seuls les formulaires sont lus (`extended: false`), et chaque champ est vérifié comme chaîne avant d'atteindre une requête. Un corps dans un autre format (JSON…) est traité comme un formulaire vide.
- **Accès :** un utilisateur ne peut lire, marquer ou retrouver que les emails dont il est destinataire (ou expéditeur, pour la lecture). Un email d'un autre utilisateur répond `404`, exactement comme un email inexistant.
- **Sessions :** cookie `httpOnly`, `sameSite: lax`, envoyé seulement en HTTPS en production ; nouvel identifiant de session à chaque connexion ; secret lu dans `.env`.
- **Mots de passe :** hachés avec bcrypt ; jamais stockés en clair ni journalisés.

---

## Limites connues

- **Page « Envoyés » (`/sent`) :** prévue par les critères AC2.19 à AC2.21, pas encore développée.
- **CSRF :** les formulaires `POST` ne sont protégés que par `sameSite: lax`.
- **Tentatives de connexion :** rien ne limite le nombre d'essais.
- **Erreurs inattendues :** hors production (`NODE_ENV` différent de `production`), Express peut renvoyer la trace d'une erreur imprévue.
- **Détection par mots-clés :** faux positifs (« mettre en CC », « retour oral ») et faux négatifs (« CC2 », « dates limites », « s'inscrire avant vendredi »). Voir la revue du Sprint 3.
- **Tags :** calculés à l'enregistrement ; si le dictionnaire change, seuls les nouveaux emails et un nouveau seed en tiennent compte.
- **Pas d'inscription :** les comptes sont créés uniquement par le seed.
