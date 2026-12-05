# LightShare — Exigences

## Sprint 1 : connexion et consultation de la boîte

> **Source :** `docs/backlog.md` n'existe pas encore. Ces critères s'appuient sur :
> - les décisions déjà validées : connexion par email et mot de passe ; sessions avec `express-session` et `connect-mongo` ; mots de passe hachés avec `bcrypt` ; comptes étudiants créés par un script de seed, sans page d'inscription ; emails fictifs stockés dans MongoDB ;
> - les réponses aux points D1 à D12 (voir le tableau en fin de document).
>
> Tout comportement qui n'a pas encore été défini est marqué **À DÉCIDER**.
> Une ligne marquée est une interprétation d'une réponse courte et doit être validée.

### Conventions

- **Page de connexion :** `GET /login`. Le formulaire est envoyé par `POST /login`.
- **Page des emails :** `GET /inbox`.
- **Déconnexion :** `POST /logout`.
- **Codes HTTP :** les codes usuels (D2).
  - `302` pour une redirection ;
  - `200` pour une page affichée ;
  - `400` pour un formulaire incomplet ;
  - `401` pour des identifiants refusés.

### Données de test communes

- **Étudiant A** et **Étudiant B** : deux comptes créés par le seed, chacun avec un email et un mot de passe connus.
- Les emails des comptes du seed sont écrits en minuscules (conséquence de D10).
- A et B ont chacun reçu au moins deux emails, à des dates différentes. Aucun email n'est reçu par les deux.

---

### AC1.1 — Connexion réussie

- **Given** l'étudiant A existe en base et n'est pas connecté
- **When** il envoie `POST /login` avec son email et son mot de passe corrects
- **Then** une session est créée pour A et enregistrée dans MongoDB
- **And** la réponse est une redirection `302` vers `/inbox` (D1)
- **And** ses requêtes suivantes sont reconnues comme venant de A sans nouvelle saisie des identifiants

### AC1.2 — Mot de passe faux

- **Given** l'étudiant A existe en base et n'est pas connecté
- **When** il envoie `POST /login` avec son email et un mot de passe incorrect
- **Then** la réponse a le code `401` et affiche à nouveau la page de connexion (D2)
- **And** aucune session authentifiée n'est créée
- **And** le message « Email ou mot de passe incorrect. » est affiché
- **And** le champ email reste pré-rempli avec la valeur saisie, le mot de passe est vidé

### AC1.3 — Email inconnu

- **Given** aucun compte n'existe avec l'email saisi
- **When** l'utilisateur envoie `POST /login` avec cet email et un mot de passe quelconque
- **Then** la réponse a le code `401` et affiche à nouveau la page de connexion
- **And** aucune session authentifiée n'est créée
- **And** le message d'erreur est **strictement identique** à celui de AC1.2, pour ne pas révéler si un compte existe (D3)

### AC1.4 — Email saisi avec une casse ou des espaces différents

- **Given** le compte de A est enregistré avec un email en minuscules
- **When** l'utilisateur envoie `POST /login` avec le même email écrit en majuscules, ou entouré d'espaces, et le bon mot de passe
- **Then** l'email est comparé tel quel, sans normalisation (D10)
- **And** le résultat est le même que dans AC1.3 : `401` et message générique

### AC1.5 — Champ vide dans le formulaire de connexion

- **Given** l'utilisateur n'est pas connecté
- **When** il envoie `POST /login` avec l'email vide, le mot de passe vide, ou les deux
- **Then** la réponse a le code `400` et affiche à nouveau la page de connexion avec un message d'erreur (D11)
- **And** aucune session authentifiée n'est créée
- **And** le message « Veuillez saisir votre email et votre mot de passe. » est affiché

### AC1.6 — Accès à /inbox sans être connecté

- **Given** l'utilisateur n'a pas de session authentifiée
- **When** il demande `GET /inbox`
- **Then** la réponse est une redirection `302` vers `/login` (D4)
- **And** aucun email n'est renvoyé dans la réponse

### AC1.7 — Utilisateur déjà connecté qui ouvre la page de connexion

- **Given** l'étudiant A est connecté
- **When** il demande `GET /login`
- **Then** la réponse est une redirection `302` vers `/inbox` (D12)

### AC1.8 — Consultation de la boîte de réception

- **Given** l'étudiant A est connecté et a reçu plusieurs emails
- **When** il demande `GET /inbox`
- **Then** la réponse a le code `200` et affiche la liste des emails dont A est le destinataire
- **And** par défaut, les emails sont triés du plus récent au plus ancien (D5)
- **And** chaque email affiche le nom de l'expéditeur, l'objet et la date d'envoi (heure de Paris)
- **And** les emails non lus par A sont en gras. Le statut lu ou non lu est propre à chaque destinataire
- **And** tous les emails sont affichés, sans pagination au Sprint 1
- **And** le tri par importance est reporté au sprint des mots-clés, dont il dépend

### AC1.9 — Boîte de réception vide

- **Given** l'étudiant A est connecté et n'a reçu aucun email
- **When** il demande `GET /inbox`
- **Then** la réponse a le code `200`
- **And** un message indiquant que la boîte est vide est affiché à la place de la liste (D6). Texte : « Aucun email dans votre boîte de réception. »

### AC1.10 — Isolation : un utilisateur ne voit pas les emails des autres

- **Given** A et B ont chacun reçu des emails distincts, et A est connecté
- **When** A demande `GET /inbox`
- **Then** seuls les emails dont A est le destinataire sont affichés
- **And** aucun email dont B est le seul destinataire n'apparaît dans la réponse

### AC1.11 — Déconnexion

- **Given** l'étudiant A est connecté
- **When** il envoie `POST /logout`
- **Then** sa session est détruite, y compris dans MongoDB
- **And** la réponse est une redirection `302` vers `/login`
- **And** une nouvelle demande `GET /inbox` est redirigée vers `/login`, comme dans AC1.6

### AC1.12 — Expiration de la session

- **Given** l'étudiant A s'est connecté
- **When** il demande `GET /inbox` plus de 60 minutes après (D9)
- **Then** la session n'est plus valide et la réponse est une redirection `302` vers `/login`
- **And** les 60 minutes se comptent depuis la dernière requête (expiration après inactivité)

---

### Hors Sprint 1

- **Lecture d'un email (page de détail)** : reportée (D7). Quand elle sera développée, il faudra un critère d'isolation : A ne doit pas pouvoir ouvrir l'email de B par son identifiant.
- **Tri par importance** : reporté au sprint des mots-clés (voir AC1.8).

---

### Décisions (Sprint 1)

| # | Question | Réponse | Critères |
|---|---|---|---|
| D1 | Page affichée après connexion | Page des emails (`/inbox`) | AC1.1 |
| D2 | Codes HTTP en cas d'échec | Codes usuels. Message « Email ou mot de passe incorrect. », email pré-rempli | AC1.2, AC1.3, AC1.5 |
| D3 | Même message pour un mot de passe faux et pour un email inconnu | Oui | AC1.3 |
| D4 | `/inbox` sans session | Redirection vers la page de connexion | AC1.6 |
| D5 | Ordre et contenu de la liste | Plus récents en premier ; expéditeur, objet, date ; non lus en gras ; pas de pagination ; tri par importance reporté | AC1.8 |
| D6 | Boîte vide | Message « Aucun email dans votre boîte de réception. » | AC1.9 |
| D7 | Lecture d'un email dans le Sprint 1 | Non | Hors Sprint 1 |
| D8 | Déconnexion dans le Sprint 1 | Oui | AC1.11 |
| D9 | Durée de la session | 60 minutes d'inactivité | AC1.12 |
| D10 | Email insensible à la casse et aux espaces | Non : comparaison exacte | AC1.4 |
| D11 | Champ vide dans le formulaire | Géré : `400` et message | AC1.5 |
| D12 | Utilisateur déjà connecté qui ouvre `/login` | Redirigé vers `/inbox` | AC1.7 |
