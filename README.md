# LightShare

Client mail web léger pour étudiants. Il détecte les emails importants (examens, cours, échéances) et permet de retrouver les emails d'un enseignant à partir d'un module.

Projet intégré de l'UE « IA avancée pour le développement logiciel », Master 2 Technologies de l'Internet, Université de Pau et des Pays de l'Adour, 2026–2027. Le projet a été développé en collaboration avec un agent IA (Claude Code), selon une méthode agile en 4 sprints.

> **Données fictives.** La messagerie est simulée dans MongoDB : aucun serveur mail n'est utilisé, aucun email réel n'est envoyé. Tous les comptes, noms et messages sont fictifs.

---

## Informations de remise

| Élément | Valeur |
| --- | --- |
| Groupe | Yassine JADOR, Adam EL MATNI |
| Enseignant | Ahang ZUO |
| Dépôt | https://github.com/Adamskitigos/light-share |
| Version remise | tag Git `rendu-final` |
| Date de remise | 6 décembre 2026 |
| Rapport final | [`rapport/Rapport_LightShare.pdf`](rapport/Rapport_LightShare.pdf) |
| Traces des interactions avec l'IA | [`ai-traces/`](ai-traces/) |

Les fichiers de l'archive déposée sur eLearn correspondent exactement au tag `rendu-final`.

---

## Où trouver quoi (pour l'examen du projet)

Ordre de lecture conseillé :

1. **Le rapport** : `rapport/Rapport_LightShare.pdf`, 3 à 4 pages. Il présente le problème, la démarche de collaboration avec l'IA, les résultats et le bilan critique.
2. **Les traces IA** : `ai-traces/`. Elles contiennent toutes les interactions, y compris les erreurs et les propositions rejetées (détail plus bas).
3. **Les exigences** : `docs/exigences.md`. C'est le document de référence du projet. On y trouve les critères d'acceptation Given / When / Then (AC1.x à AC4.x) et toutes les décisions prises par le groupe (D1 à D12, D2.1 à D2.9, D3.x, D4.x).
4. **Les tests** : `tests/`. Chaque test porte dans son nom l'identifiant du critère qu'il vérifie (par exemple `AC2.3`), ce qui relie chaque test à son exigence.
5. **L'historique Git** : `git log --oneline`. Il y a un commit par unité de code terminée et testée.

---

## Structure du dépôt

```
light-share/
├── README.md                 ce fichier
├── package.json              scripts : start, seed, test, lint
├── .env.example              modèle de configuration (sans secret)
├── eslint.config.js
├── jest.setup.js             secret de session utilisé uniquement par les tests
├── src/
│   ├── app.js                application Express (sans listen, pour les tests)
│   ├── server.js             démarrage : connexion MongoDB puis écoute
│   ├── config/keywords.js    dictionnaire des mots-clés (tags d'importance)
│   ├── models/               User, Email, Module (Mongoose)
│   ├── routes/               auth, inbox, emails, compose, important, search
│   ├── services/             tags.js (detectTags), moduleSearch.js (findEmailsByModule)
│   ├── middlewares/          requireAuth
│   ├── utils/                normalisation du texte, formatage des dates
│   └── views/                vues EJS avec Bootstrap
├── seed/seed.js              données fictives : 7 comptes, 34 emails, 4 modules
├── tests/                    10 fichiers de tests Jest + Supertest
├── docs/exigences.md         critères d'acceptation et décisions
├── ai-traces/                traces des interactions avec l'IA
└── rapport/Rapport_LightShare.pdf rapport final
```

---

## Installation

### Prérequis

- **Node.js 20 ou plus récent** (développé et testé sous Node 26).
- **MongoDB** installé en local.

Installation de MongoDB sous macOS, avec Homebrew :

```bash
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community
mongosh --eval "db.runCommand({ ping: 1 })"   # résultat attendu : { ok: 1 }
```

> **Attention :** Homebrew installe aussi une version récente de Node.js, nécessaire à `mongosh`, qui peut passer avant la vôtre dans le PATH. Vérifiez avec `node -v`.

### Configuration

```bash
git clone https://github.com/Adamskitigos/light-share.git
cd light-share
git checkout rendu-final
npm install
cp .env.example .env
```

Dans `.env`, remplacez `SESSION_SECRET` par une valeur aléatoire :

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

| Variable | Rôle | Valeur par défaut |
| --- | --- | --- |
| `MONGO_URI` | adresse de la base | `mongodb://127.0.0.1:27017/lightshare` |
| `PORT` | port du serveur | `3000` |
| `SESSION_SECRET` | secret des sessions (obligatoire) | à générer |

Le serveur refuse de démarrer si `MONGO_URI` ou `SESSION_SECRET` manque.

### Lancement

```bash
npm run seed    # ATTENTION : vide puis remplit la base indiquée dans MONGO_URI
npm start
```

Ouvrez ensuite http://localhost:3000/login.

### Comptes de démonstration

Le seed crée 7 comptes fictifs (3 enseignants, 4 étudiants) en `@lightshare.test`. Ils ont tous le mot de passe `demo1234`. La liste complète des adresses s'affiche à la fin de `npm run seed`.

Il crée aussi 4 modules :

| Code | Intitulé | Enseignant |
| --- | --- | --- |
| INF201 | Programmation web | Claire Martin |
| INF305 | Bases de données | Claire Martin |
| MAT101 | Analyse | Hugo Bernard |
| PRJ400 | Projet tutoré | aucun (cas de test) |

---

## Tests et qualité

```bash
npm test         # 139 tests, 10 fichiers
npm run lint     # ESLint : 0 erreur attendue
npx jest --coverage
```

- Les tests utilisent une base MongoDB en mémoire (`mongodb-memory-server`) et ne touchent pas à votre base locale. Au premier lancement, environ 100 Mo sont téléchargés.
- Le script `npm test` lance Jest avec `--experimental-vm-modules`. Cette option contourne une incompatibilité entre Jest et le driver MongoDB 7.

| Sprint | Fonctionnalités | Critères | Tests (cumul) |
| --- | --- | --- | --- |
| 1 | Connexion, déconnexion, boîte de réception, lu / non lu | AC1.1 – AC1.12 | 22 |
| 2 | Lecture d'un email, envoi à un ou plusieurs destinataires | AC2.1 – AC2.18 | 62 |
| 3 | Tags d'importance par mots-clés, page des importants | AC3.1 – AC3.11 | 115 |
| 4 | Recherche des emails par module | AC4.1 – AC4.13 | 133 |
| Audit | Correction de sécurité (corps de requête JSON) | — | 139 |

---

## Fonctionnalités et routes

| Route | Rôle |
| --- | --- |
| `GET /login`, `POST /login`, `POST /logout` | connexion et déconnexion (session de 60 min d'inactivité) |
| `GET /inbox` | boîte de réception, du plus récent au plus ancien |
| `GET /emails/:id` | lecture d'un email (404 si on n'en est ni l'expéditeur ni un destinataire) |
| `GET /compose`, `POST /emails/send` | rédaction et envoi interne |
| `GET /important?tag=...` | emails importants, avec un filtre par tag (Examen, Cours, Échéance) |
| `POST /emails/:id/importance` | forcer « important » ou « non important », pour soi seulement |
| `GET /modules`, `GET /modules/:code` | liste des modules et de leurs enseignants, emails d'un module |
| `GET /search?module=CODE` | recherche par module avec une liste déroulante |
| `GET /health` | vérification de l'état du serveur |

Toutes les routes, sauf `/login` et `/health`, demandent d'être connecté.

**Règles métier principales :**
- **Emails importants.** Un email reçoit les tags Examen, Cours ou Échéance si son objet ou son corps contient un mot-clé de `src/config/keywords.js`. Majuscules et accents sont ignorés, le mot doit être entier, et le pluriel simple compte. Un email qui a au moins un tag est important.
- **Recherche par module (décision D4.1).** Un email apparaît pour le module X si son expéditeur enseigne X et que l'email cite le code ou l'intitulé de X. Si l'enseignant n'enseigne que X, tous ses emails apparaissent.

---

## Traces des interactions avec l'IA

| Fichier | Contenu |
| --- | --- |
| `ai-traces/[fichier]` | Préparation avec Claude (claude.ai) : analyse du sujet et des cours, construction de la feuille de route, puis aide à la rédaction du rapport |
| `ai-traces/[fichier]` | Session Claude Code : 38 prompts, du cadrage jusqu'au README |

**Limites de l'export, signalées conformément à la consigne :**
- Dans l'export de Claude Code, une partie des sorties des outils (commandes shell) est repliée (« ctrl+o to expand ») et n'a pas pu être exportée en entier.
- [Précisez ici toute autre limitation, ou toute information masquée. À défaut : aucune information n'a été masquée ni supprimée.]

---

## Limites connues

- La page « Envoyés » (AC2.19 – AC2.21) a été décidée mais n'est pas réalisée.
- Il n'y a pas de protection CSRF (seul `sameSite: lax` limite le risque), ni de limitation des tentatives de connexion.
- La détection par mots-clés ne comprend pas le contexte : « CC » au sens de copie, « CC2 », « oral » employé comme adjectif. Deux défauts sont identifiés dans le code (R-1, R-2), voir le rapport.
- Le seed contient un mot de passe de démonstration en clair, volontairement, puisque les comptes sont fictifs.