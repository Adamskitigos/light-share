# LightShare — Exigences

## Sprint 1 : connexion et consultation de la boîte

> **Source :** `docs/backlog.md` n'existe pas encore. Ces critères s'appuient sur :
> - les décisions déjà validées : connexion par email et mot de passe ; sessions avec `express-session` et `connect-mongo` ; mots de passe hachés avec `bcrypt` ; comptes étudiants créés par un script de seed, sans page d'inscription ; emails fictifs stockés dans MongoDB ;
> - les réponses aux points D1 à D12 (voir le tableau en fin de document).
>
> Tout comportement qui n'a pas encore été défini est marqué **À DÉCIDER**.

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

---

## Sprint 2 : lire un email et envoyer un email

> **Cadre :** la messagerie est interne et simulée. Un email envoyé est un document `Email` enregistré dans MongoDB. Aucun serveur mail n'est utilisé.
>
> **Décisions du cadrage qui s'appliquent :**
> - l'envoi est uniquement interne, vers des adresses présentes dans la base ;
> - si un destinataire n'existe pas, un message d'erreur s'affiche et l'email n'est pas enregistré ;
> - seuls les champs destinataire, objet et corps existent : pas de CC, de fil de discussion ni de pièce jointe.
>
> Chaque cas non évident est marqué **À DÉCIDER**, avec deux options (voir le tableau en fin de section).

### Conventions

- **Lecture d'un email :** `GET /emails/:id`. Chaque ligne de la liste de `/inbox` est un lien vers cette page.
- **Formulaire d'envoi :** `GET /emails/new`. Le formulaire est envoyé par `POST /emails`.
- **Champ destinataires :** une ou plusieurs adresses, séparées par des virgules. Les espaces autour de chaque adresse sont ignorés.
- **Codes HTTP :** les mêmes qu'au Sprint 1.
  - `200` pour une page affichée ;
  - `302` pour une redirection ;
  - `400` pour un formulaire refusé ;
  - `404` pour un email introuvable.
- **Formulaire refusé :** la page du formulaire s'affiche à nouveau avec un message d'erreur. Les champs saisis (destinataires, objet, corps) sont conservés. Aucun email n'est enregistré.
- **Données affichées :** toutes sont échappées dans les vues (`<%=`).

### Données de test communes

- **A**, **B** et **C** : trois comptes du seed. **P** : un compte enseignant du seed.
- **E** : un email envoyé par P à A uniquement.

---

### Lire un email

#### AC2.1 — Ouvrir un email reçu

- **Given** A est connecté et E fait partie de sa boîte
- **When** A demande `GET /emails/<id de E>`
- **Then** la réponse a le code `200`
- **And** la page affiche :
  - l'expéditeur (nom et adresse) ;
  - les destinataires (nom et adresse de chacun) ;
  - l'objet ;
  - la date d'envoi (format français, heure de Paris) ;
  - le corps, avec ses retours à la ligne conservés.
- **And** un lien permet de revenir à `/inbox`

#### AC2.2 — Ouvrir un email le marque comme lu

- **Given** A est connecté et E est non lu pour A
- **When** A ouvre E, puis revient sur `/inbox`
- **Then** A est ajouté à `readBy` de E, une seule fois, même si A ouvre E plusieurs fois
- **And** E n'est plus en gras dans la liste de A
- **And** le statut de E ne change pas pour les autres destinataires

#### AC2.3 — Ouvrir l'email d'un autre utilisateur

- **Given** B est connecté et n'est ni l'expéditeur ni un destinataire de E
- **When** B demande `GET /emails/<id de E>`
- **Then** ni le contenu ni l'objet de E ne sont renvoyés
- **And** `readBy` de E n'est pas modifié
- **And** la réponse est **À DÉCIDER (D2.1)** :
  - option a : `404`, exactement comme pour un email inexistant (on ne révèle pas que l'email existe) ;
  - option b : `403` « Accès refusé ».

#### AC2.4 — Email inexistant ou identifiant mal formé

- **Given** A est connecté
- **When** A demande `GET /emails/<id>` avec un identifiant valide mais absent de la base, ou un identifiant mal formé (`/emails/abc`)
- **Then** la réponse a le code `404`, sans erreur serveur (`500`)

#### AC2.5 — L'expéditeur ouvre un email qu'il a envoyé

- **Given** P est connecté et a envoyé E, sans en être destinataire
- **When** P demande `GET /emails/<id de E>`
- **Then** **À DÉCIDER (D2.2)** :
  - option a : l'email s'affiche (`200`), comme dans AC2.1, sans modifier `readBy` ;
  - option b : P est traité comme un autre utilisateur (même réponse qu'AC2.3). L'expéditeur ne peut pas relire ce qu'il a envoyé.

#### AC2.6 — Lecture et envoi sans être connecté

- **Given** l'utilisateur n'a pas de session authentifiée
- **When** il demande `GET /emails/<id>`, `GET /emails/new` ou `POST /emails`
- **Then** la réponse est une redirection `302` vers `/login`
- **And** aucun email n'est renvoyé ni enregistré

---

### Envoyer un email

#### AC2.7 — Afficher le formulaire d'envoi

- **Given** A est connecté
- **When** il demande `GET /emails/new`
- **Then** la réponse a le code `200` et affiche un formulaire avec les champs « Destinataires », « Objet » et « Message »
- **And** `/inbox` contient un lien vers ce formulaire

#### AC2.8 — Envoi réussi à un destinataire

- **Given** A est connecté et B existe
- **When** A envoie `POST /emails` avec l'adresse de B, un objet et un corps non vides
- **Then** un seul email est enregistré, avec :
  - `from` = A ;
  - `to` = [B] ;
  - l'objet et le corps saisis ;
  - `sentAt` = l'heure du serveur ;
  - `readBy` vide.
- **And** la réponse est une redirection `302` vers `/inbox`, qui affiche le message « Email envoyé. »
- **And** l'email apparaît en tête de la boîte de B, en non lu
- **And** l'email n'apparaît pas dans la boîte de A (sauf si A en est aussi destinataire)

#### AC2.9 — Plusieurs destinataires

- **Given** A est connecté, et B et C existent
- **When** A envoie `POST /emails` avec « adresse de B, adresse de C »
- **Then** un seul email est enregistré, avec `to` = [B, C]
- **And** l'email apparaît une fois dans la boîte de B et une fois dans celle de C, non lu pour chacun
- **And** une adresse répétée n'est enregistrée qu'une fois dans `to`
- **And** A peut s'inclure lui-même parmi les destinataires : l'email apparaît alors aussi dans sa boîte

#### AC2.10 — Destinataire inexistant dans LightShare

- **Given** A est connecté et aucun compte n'existe pour l'adresse `inconnu@lightshare.test`
- **When** A envoie `POST /emails` avec cette adresse comme seul destinataire
- **Then** la réponse a le code `400` et suit la règle « Formulaire refusé »
- **And** le message est « Destinataire inconnu dans LightShare : inconnu@lightshare.test »

#### AC2.11 — Plusieurs destinataires dont un inexistant

- **Given** A est connecté, B existe et `inconnu@lightshare.test` n'existe pas
- **When** A envoie `POST /emails` avec « adresse de B, inconnu@lightshare.test »
- **Then** **À DÉCIDER (D2.3)** :
  - option a : l'envoi est entièrement refusé (`400`, message listant toutes les adresses inconnues, rien n'est enregistré, B ne reçoit rien). C'est le prolongement direct de la décision du cadrage ;
  - option b : l'email est envoyé aux seuls destinataires existants, et un avertissement liste les adresses ignorées.

#### AC2.12 — Adresse mal formée

- **Given** A est connecté
- **When** A envoie `POST /emails` avec une adresse qui n'a pas la forme `texte@domaine.extension` (par exemple `alice`, `alice@`, `@lightshare.test`, `alice lightshare.test`)
- **Then** la réponse a le code `400` et suit la règle « Formulaire refusé »
- **And** le message est « Adresse invalide : <adresse> »
- **And** la base n'est pas interrogée pour cette adresse : une adresse mal formée est signalée comme invalide, pas comme inconnue

#### AC2.13 — Casse de l'adresse du destinataire

- **Given** A est connecté et le compte de B est enregistré en minuscules
- **When** A envoie `POST /emails` avec l'adresse de B écrite en majuscules
- **Then** **À DÉCIDER (D2.4)** :
  - option a : l'adresse est mise en minuscules avant la recherche, et l'email est envoyé à B (comportement habituel des messageries) ;
  - option b : comparaison exacte, comme la connexion (D10). L'adresse est refusée comme inconnue (AC2.10).

#### AC2.14 — Aucun destinataire

- **Given** A est connecté
- **When** A envoie `POST /emails` avec le champ destinataires vide, ou ne contenant que des virgules et des espaces
- **Then** la réponse a le code `400` et suit la règle « Formulaire refusé »
- **And** le message est « Veuillez indiquer au moins un destinataire. »

#### AC2.15 — Objet vide

- **Given** A est connecté et B existe
- **When** A envoie `POST /emails` à B avec un objet vide, ou ne contenant que des espaces, et un corps non vide
- **Then** **À DÉCIDER (D2.5)** :
  - option a : envoi refusé (`400`, « Formulaire refusé », message « Veuillez saisir un objet. ») ;
  - option b : envoi accepté. L'objet est enregistré vide et s'affiche « (sans objet) » dans la liste et la page de lecture.

#### AC2.16 — Corps vide

- **Given** A est connecté et B existe
- **When** A envoie `POST /emails` à B avec un objet non vide et un corps vide, ou ne contenant que des espaces et des retours à la ligne
- **Then** **À DÉCIDER (D2.6)** :
  - option a : envoi refusé (`400`, « Formulaire refusé », message « Veuillez saisir un message. ») ;
  - option b : envoi accepté avec un corps vide.

#### AC2.17 — L'expéditeur ne peut pas être falsifié

- **Given** A est connecté
- **When** A envoie `POST /emails` en ajoutant des champs `from`, `sentAt` ou `readBy` à la requête
- **Then** ces champs sont ignorés : `from` = A, `sentAt` = l'heure du serveur, `readBy` vide

#### AC2.18 — Longueur maximale des champs

- **Given** A est connecté et B existe
- **When** A envoie `POST /emails` avec un objet ou un corps très long
- **Then** **À DÉCIDER (D2.7)** :
  - option a : des limites sont fixées (par exemple 200 caractères pour l'objet, 10 000 pour le corps, 20 destinataires) et leur dépassement suit la règle « Formulaire refusé » ;
  - option b : aucune limite propre à l'application, seule la taille maximale d'une requête Express s'applique.

---

### Hors Sprint 2

- **Page « Envoyés »** : liste des emails envoyés par l'utilisateur. À DÉCIDER (D2.8) :
  - option a : ajoutée au Sprint 2 (elle suppose l'option a de D2.2) ;
  - option b : reportée.
- **Tags d'importance** : ils seront calculés à l'enregistrement de l'email lors du sprint des mots-clés. Au Sprint 2, aucun tag n'est calculé.
- **Répondre, transférer, marquer comme non lu, supprimer** : non demandés.
- **Protection CSRF du formulaire d'envoi** : signalée dans la revue du Sprint 1, non traitée ici.

---

### Décisions (Sprint 2)

| # | Question | Option a | Option b | Critères |
|---|---|---|---|---|
| D2.1 | Réponse quand on ouvre l'email d'un autre | `404`, comme un email inexistant | `403` « Accès refusé » | AC2.3 |
| D2.2 | L'expéditeur peut-il relire un email envoyé ? | Oui | Non, même réponse qu'AC2.3 | AC2.5 |
| D2.3 | Plusieurs destinataires dont un inconnu | Tout refuser | Envoyer aux destinataires existants, avec un avertissement | AC2.11 |
| D2.4 | Casse de l'adresse du destinataire | Mise en minuscules | Comparaison exacte (comme D10) | AC2.13 |
| D2.5 | Objet vide | Refusé | Accepté, affiché « (sans objet) » | AC2.15 |
| D2.6 | Corps vide | Refusé | Accepté | AC2.16 |
| D2.7 | Longueurs maximales | Limites fixées | Pas de limite propre | AC2.18 |
| D2.8 | Page « Envoyés » | Au Sprint 2 | Reportée | Hors Sprint 2 |
