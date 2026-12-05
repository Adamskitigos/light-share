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
> Les cas non évidents ont été tranchés : voir les décisions D2.1 à D2.8 en fin de section.

### Conventions

- **Lecture d'un email :** `GET /emails/:id`. Chaque ligne de la liste de `/inbox` est un lien vers cette page.
- **Formulaire d'envoi :** `GET /compose`. Le formulaire est envoyé par `POST /emails/send`.
- **Emails envoyés :** `GET /sent`. Chaque ligne de la liste est un lien vers `GET /emails/:id`.
- **Champ destinataires :** une ou plusieurs adresses, séparées par des virgules. Les espaces autour de chaque adresse sont ignorés. La casse n'est pas modifiée (D2.4).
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
- **Then** la réponse a le code `404` et est identique à celle d'un email inexistant (AC2.4) : elle ne révèle pas que E existe (D2.1)
- **And** ni le contenu ni l'objet de E ne sont renvoyés
- **And** `readBy` de E n'est pas modifié

#### AC2.4 — Email inexistant ou identifiant mal formé

- **Given** A est connecté
- **When** A demande `GET /emails/<id>` avec un identifiant valide mais absent de la base, ou un identifiant mal formé (`/emails/abc`)
- **Then** la réponse a le code `404`, sans erreur serveur (`500`)

#### AC2.5 — L'expéditeur ouvre un email qu'il a envoyé

- **Given** P est connecté et a envoyé E, sans en être destinataire
- **When** P demande `GET /emails/<id de E>`
- **Then** la réponse a le code `200` et l'email s'affiche comme dans AC2.1 (D2.2)
- **And** `readBy` de E n'est pas modifié : P n'est pas destinataire
- **And** si P est aussi destinataire de E, la règle de AC2.2 s'applique

#### AC2.6 — Lecture et envoi sans être connecté

- **Given** l'utilisateur n'a pas de session authentifiée
- **When** il demande `GET /emails/<id>`, `GET /compose`, `POST /emails/send` ou `GET /sent`
- **Then** la réponse est une redirection `302` vers `/login`
- **And** aucun email n'est renvoyé ni enregistré

---

### Envoyer un email

#### AC2.7 — Afficher le formulaire d'envoi

- **Given** A est connecté
- **When** il demande `GET /compose`
- **Then** la réponse a le code `200` et affiche un formulaire avec les champs « Destinataires », « Objet » et « Message »
- **And** `/inbox` contient un lien vers ce formulaire

#### AC2.8 — Envoi réussi à un destinataire

- **Given** A est connecté et B existe
- **When** A envoie `POST /emails/send` avec l'adresse de B, un objet et un corps non vides
- **Then** un seul email est enregistré, avec :
  - `from` = A ;
  - `to` = [B] ;
  - l'objet et le corps saisis ;
  - `sentAt` = l'heure du serveur ;
  - `readBy` vide.
- **And** la réponse est une redirection `302` vers `/inbox`, qui affiche le message « Email envoyé. »
- **And** l'email apparaît en tête de la boîte de B, en non lu
- **And** l'email n'apparaît pas dans la boîte de A (sauf si A en est aussi destinataire), mais apparaît en tête de ses emails envoyés (AC2.19)

#### AC2.9 — Plusieurs destinataires

- **Given** A est connecté, et B et C existent
- **When** A envoie `POST /emails/send` avec « adresse de B, adresse de C »
- **Then** un seul email est enregistré, avec `to` = [B, C]
- **And** l'email apparaît une fois dans la boîte de B et une fois dans celle de C, non lu pour chacun
- **And** une adresse répétée n'est enregistrée qu'une fois dans `to`
- **And** A peut s'inclure lui-même parmi les destinataires : l'email apparaît alors aussi dans sa boîte

#### AC2.10 — Destinataire inexistant dans LightShare

- **Given** A est connecté et aucun compte n'existe pour l'adresse `inconnu@lightshare.test`
- **When** A envoie `POST /emails/send` avec cette adresse comme seul destinataire, ou avec uniquement des adresses inconnues
- **Then** la réponse a le code `400` et suit la règle « Formulaire refusé »
- **And** le message liste toutes les adresses inconnues : « Destinataire inconnu dans LightShare : inconnu@lightshare.test »

#### AC2.11 — Plusieurs destinataires dont un inexistant

- **Given** A est connecté, B existe et `inconnu@lightshare.test` n'existe pas
- **When** A envoie `POST /emails/send` avec « adresse de B, inconnu@lightshare.test »
- **Then** l'email est enregistré avec `to` = [B] uniquement (D2.3)
- **And** la réponse est une redirection `302` vers `/inbox`, qui affiche « Email envoyé. » et l'avertissement « Adresses ignorées (inconnues dans LightShare) : inconnu@lightshare.test »
- **And** B reçoit l'email. Aucun document ne référence l'adresse inconnue

#### AC2.12 — Adresse mal formée

- **Given** A est connecté
- **When** A envoie `POST /emails/send` avec une adresse qui n'a pas la forme `texte@domaine.extension` (par exemple `alice`, `alice@`, `@lightshare.test`, `alice lightshare.test`)
- **Then** la réponse a le code `400` et suit la règle « Formulaire refusé », même si d'autres adresses du champ sont valides : une faute de frappe doit être corrigée, contrairement à une adresse inconnue (AC2.11)
- **And** le message est « Adresse invalide : <adresse> »
- **And** la base n'est pas interrogée pour cette adresse : une adresse mal formée est signalée comme invalide, pas comme inconnue

#### AC2.13 — Casse de l'adresse du destinataire

- **Given** A est connecté et le compte de B est enregistré en minuscules
- **When** A envoie `POST /emails/send` avec l'adresse de B écrite en majuscules
- **Then** l'adresse est comparée telle quelle, comme pour la connexion (D2.4, D10)
- **And** elle est traitée comme une adresse inconnue : refus si c'est la seule (AC2.10), adresse ignorée avec un avertissement sinon (AC2.11)

#### AC2.14 — Aucun destinataire

- **Given** A est connecté
- **When** A envoie `POST /emails/send` avec le champ destinataires vide, ou ne contenant que des virgules et des espaces
- **Then** la réponse a le code `400` et suit la règle « Formulaire refusé »
- **And** le message est « Veuillez indiquer au moins un destinataire. »

#### AC2.15 — Objet vide

- **Given** A est connecté et B existe
- **When** A envoie `POST /emails/send` à B avec un objet vide, ou ne contenant que des espaces, et un corps non vide
- **Then** l'email est envoyé (D2.5) et l'objet est enregistré comme une chaîne vide
- **And** l'objet s'affiche « (sans objet) » dans `/inbox`, dans `/sent` et sur la page de lecture

#### AC2.16 — Corps vide

- **Given** A est connecté et B existe
- **When** A envoie `POST /emails/send` à B avec un objet non vide et un corps vide, ou ne contenant que des espaces et des retours à la ligne
- **Then** la réponse a le code `400` et suit la règle « Formulaire refusé » (D2.6)
- **And** le message est « Veuillez saisir un message. »

#### AC2.17 — L'expéditeur ne peut pas être falsifié

- **Given** A est connecté
- **When** A envoie `POST /emails/send` en ajoutant des champs `from`, `sentAt` ou `readBy` à la requête
- **Then** ces champs sont ignorés : `from` = A, `sentAt` = l'heure du serveur, `readBy` vide

#### AC2.18 — Longueur des champs

- **Given** A est connecté et B existe
- **When** A envoie `POST /emails/send` avec un objet, un corps ou une liste de destinataires longs
- **Then** l'application n'applique aucune limite propre (D2.7)
- **And** seule la taille maximale d'une requête Express s'applique (100 ko par défaut). Au-delà, la réponse a le code `413` et rien n'est enregistré

---

### Emails envoyés

#### AC2.19 — Liste des emails envoyés

- **Given** A est connecté et a envoyé plusieurs emails, à des dates différentes
- **When** A demande `GET /sent`
- **Then** la réponse a le code `200` et affiche les emails dont A est l'expéditeur, du plus récent au plus ancien (D2.8)
- **And** chaque email affiche les destinataires (noms), l'objet et la date d'envoi
- **And** chaque ligne est un lien vers la page de lecture (AC2.5)
- **And** `/inbox` et `/sent` contiennent chacun un lien vers l'autre

#### AC2.20 — Aucun email envoyé

- **Given** A est connecté et n'a envoyé aucun email
- **When** A demande `GET /sent`
- **Then** la réponse a le code `200` et affiche « Aucun email envoyé. » à la place de la liste

#### AC2.21 — Isolation des emails envoyés

- **Given** A et B sont connectés tour à tour, et B a envoyé un email à C
- **When** A demande `GET /sent`
- **Then** l'email de B n'apparaît pas
- **And** un email reçu par A n'apparaît pas non plus dans `/sent` de A

---

### Hors Sprint 2

- **Tags d'importance** : ils seront calculés à l'enregistrement de l'email lors du sprint des mots-clés. Au Sprint 2, aucun tag n'est calculé.
- **Répondre, transférer, marquer comme non lu, supprimer** : non demandés.
- **Protection CSRF du formulaire d'envoi** : signalée dans la revue du Sprint 1, non traitée ici.

---

### Décisions (Sprint 2)

| # | Question | Décision | Critères |
|---|---|---|---|
| D2.1 | Réponse quand on ouvre l'email d'un autre | a : `404`, comme un email inexistant | AC2.3 |
| D2.2 | L'expéditeur peut-il relire un email envoyé ? | a : oui | AC2.5 |
| D2.3 | Plusieurs destinataires dont un inconnu | b : envoi aux destinataires existants, avec un avertissement | AC2.11 |
| D2.4 | Casse de l'adresse du destinataire | b : comparaison exacte (comme D10) | AC2.13 |
| D2.5 | Objet vide | b : accepté, affiché « (sans objet) » | AC2.15 |
| D2.6 | Corps vide | a : refusé | AC2.16 |
| D2.7 | Longueurs maximales | b : pas de limite propre, limite Express de 100 ko | AC2.18 |
| D2.8 | Page « Envoyés » | a : au Sprint 2 | AC2.19 à AC2.21 |
| D2.9 | Stockage d'un email à plusieurs destinataires | a : un seul document `Email` avec la liste `to` et `readBy` par utilisateur (pas de copie par destinataire) | AC2.8, AC2.9, AC2.19 |

---

## Sprint 3 : tags d'importance détectés par mots-clés

> **Source :** dictionnaire et règles fournis par l'équipe (décision métier, P16).
> Le dictionnaire est dans `src/config/keywords.js` : un objet tag → liste de mots-clés.
>
> **Décisions du cadrage qui s'appliquent :**
> - la détection est uniquement automatique, par mots-clés, sans marquage manuel ;
> - les tags sont calculés à l'enregistrement de l'email et stockés en base.

### Dictionnaire

| Tag | Mots-clés et sigles |
|---|---|
| **Examen** | examen, partiel, contrôle, contrôle continu, CC, DS, devoir surveillé, épreuve, évaluation, QCM, rattrapage, session 2, seconde session, soutenance, oral, convocation, jury |
| **Cours** | cours, CM, TD, TP, amphi, salle, séance, emploi du temps, EDT, annulé, annulation, reporté, report, déplacé, changement de salle, distanciel, visio |
| **Échéance** | date limite, deadline, à rendre, dépôt, à déposer, délai, dernier délai, avant le, inscription, inscriptions pédagogiques, convention de stage |

### Règles de détection

| # | Règle |
|---|---|
| R1 | La recherche porte sur le sujet et le corps. |
| R2 | Majuscules et accents sont ignorés (« ÉPREUVE » = « epreuve »). |
| R3 | Un mot-clé doit apparaître comme mot entier : « CC » ne doit pas déclencher le tag dans « accord », ni « TP » dans « http ». |
| R4 | Le pluriel simple compte (« examens », « partiels »). |
| R5 | Un email peut avoir plusieurs tags ; il est important s'il en a au moins un. |

### Conventions

- Les tags d'un email sont stockés dans un champ `tags` : la liste des noms de tags détectés (`Examen`, `Cours`, `Échéance`), chacun au plus une fois, dans un ordre quelconque.
- « Important » signifie que `tags` n'est pas vide (R5).
- Dans les exemples ci-dessous, aucun autre mot-clé du dictionnaire n'apparaît, sauf mention contraire.

---

### Une règle, un critère

#### AC3.1 — La recherche porte sur le sujet et le corps (R1)

- **Given** un email dont le sujet est « Convocation » et le corps « Bonjour. »
- **And** un autre email dont le sujet est « Information » et le corps « Le QCM aura lieu mardi. »
- **When** chacun est enregistré
- **Then** les deux emails ont le tag **Examen** : le premier grâce à son sujet, le second grâce à son corps

#### AC3.2 — Majuscules et accents ignorés (R2)

- **Given** des emails dont le sujet est respectivement « ÉPREUVE de chimie », « epreuve de chimie » et « Épreuve de chimie », avec le corps « Bonjour. »
- **When** chacun est enregistré
- **Then** chacun a le tag **Examen**

#### AC3.3 — Mot entier uniquement (R3)

- **Given** un email dont le corps est « Voir http://exemple.test/page » et le sujet « Lien »
- **When** il est enregistré
- **Then** il n'a pas le tag **Cours** : « TP » dans « http » ne compte pas
- **And** il n'a aucun tag

#### AC3.4 — Le pluriel simple compte (R4)

- **Given** un email dont le sujet est « Planning » et le corps « Les partiels commencent lundi. »
- **When** il est enregistré
- **Then** il a le tag **Examen**

#### AC3.5 — Plusieurs tags possibles ; important si au moins un (R5)

- **Given** un email qui contient un mot-clé d'**Examen** et un mot-clé d'**Échéance** (voir AC3.10)
- **When** il est enregistré
- **Then** `tags` contient ces deux tags, chacun une seule fois
- **And** l'email est important
- **And** un email dont un même tag est déclenché par plusieurs mots-clés (« examen » et « partiel ») n'a ce tag qu'une fois

---

### Cas imposés

#### AC3.6 — « CC » dans le sujet

- **Given** un email dont le sujet est « CC de mathématiques jeudi » et le corps « Bonjour, apportez une calculatrice. »
- **When** il est enregistré
- **Then** `tags` = [**Examen**] et l'email est important

#### AC3.7 — « accord » sans autre mot-clé

- **Given** un email dont le sujet est « Accord pour la réunion » et le corps « Je suis d'accord avec la proposition. »
- **When** il est enregistré
- **Then** `tags` est vide : « CC » dans « accord » ne compte pas (R3)
- **And** l'email n'est pas important

#### AC3.8 — « EXAMENS » au pluriel et en majuscules

- **Given** un email dont le sujet est « EXAMENS DE JANVIER » et le corps « Bonjour, voici le calendrier. »
- **When** il est enregistré
- **Then** `tags` = [**Examen**] (R2 et R4)

#### AC3.9 — « épreuve » sans accent

- **Given** un email dont le sujet est « Epreuve de physique » et le corps « Merci d'arriver quinze minutes en avance. »
- **When** il est enregistré
- **Then** `tags` = [**Examen**] (R2)

#### AC3.10 — Deux tags dans le même email

- **Given** un email dont le sujet est « Partiel et date limite » et le corps « Le partiel a lieu le 12. Date limite pour le projet : le 20. »
- **When** il est enregistré
- **Then** `tags` contient exactement **Examen** et **Échéance** (R5)
- **And** l'email est important

#### AC3.11 — Aucun mot-clé

- **Given** un email dont le sujet est « Pause café » et le corps « Ça vous dit un café vendredi ? »
- **When** il est enregistré
- **Then** `tags` est vide et l'email n'est pas important

---

### Décisions (Sprint 3)

| # | Décision | Critères |
|---|---|---|
| D3.1 | Dictionnaire des trois tags, fixé par l'équipe | AC3.1 à AC3.11 |
| D3.2 | Règles R1 à R5 | AC3.1 à AC3.5 |
| D3.3 | Mots écartés volontairement car trop ambigus : « note » (*prendre note*), « rendu » (*compte rendu*), « remise » | — |
| D3.4 | Les tags (`tags`) et `isImportant` sont calculés par `detectTags` dans `POST /emails/send` et dans le seed, puis stockés. Ils sont les mêmes pour tous les destinataires | — |
| D3.5 | `GET /important` liste les emails importants reçus par l'utilisateur, du plus récent au plus ancien. Filtre facultatif `?tag=Examen`, `Cours` ou `Échéance` ; un tag inconnu donne `400` | — |
| D3.6 | `POST /emails/:id/importance` (`important`, `normal` ou `auto`) : le choix d'un destinataire l'emporte sur les tags, pour lui seul. Il est stocké dans `importanceOverrides`. `auto` revient aux tags. Tout autre utilisateur reçoit `404` (comme D2.1) ; une valeur inconnue donne `400` | — |

---

## Sprint 4 : retrouver les emails d'un enseignant à partir d'un module

> **Décision de l'équipe (D4.1) :** un email apparaît pour le module X si son expéditeur enseigne X **et** si le sujet ou le corps cite le code ou le nom de X. Si l'enseignant n'enseigne que X, tous ses emails apparaissent.
>
> **Décisions du cadrage qui s'appliquent :**
> - une collection `Module` relie chaque module (code, intitulé) aux noms et adresses de ses enseignants ;
> - l'étudiant voit la liste des enseignants d'un module.

### Conventions

- **Liste des modules :** `GET /modules`. **Page d'un module :** `GET /modules/:code`, par exemple `/modules/INF201`.
- **« Enseigne X » :** le compte `User` de l'expéditeur figure dans la liste `teachers` du module X (référence au compte, pas à son adresse).
- **« Cite le code ou le nom » :** le code ou l'intitulé du module apparaît dans le sujet ou le corps, avec les règles de détection du Sprint 3 : majuscules et accents ignorés (R2), mot ou expression entière (R3).
- **Calcul :** la règle est appliquée au moment de la recherche, avec la liste des modules en vigueur.
- **Affichage :** les emails sont présentés comme dans `/inbox` (expéditeur, objet, date, non lus en gras, tags), du plus récent au plus ancien, chacun avec un lien vers sa page de lecture.
- **Codes HTTP :** `200` page affichée, `302` redirection, `404` module introuvable.

### Données de test communes

| Module | Code | Intitulé | Enseignants |
|---|---|---|---|
| M1 | `INF201` | Programmation web | Claire Martin |
| M2 | `INF305` | Bases de données | Claire Martin |
| M3 | `MAT101` | Analyse | Hugo Bernard |
| M4 | `PRJ400` | Projet tutoré | *(aucun)* |

- **Claire** enseigne deux modules (M1 et M2) ; **Hugo** n'en enseigne qu'un (M3).
- **A** et **B** sont des étudiants ; **C** est un étudiant qui n'est destinataire d'aucun des emails ci-dessous.
- Emails reçus par A :

| Email | Expéditeur | Sujet / corps | Cite |
|---|---|---|---|
| E1 | Claire | « Programmation web : supports en ligne » | nom de M1 |
| E2 | Claire | « INF305 : corrigé disponible » | code de M2 |
| E3 | Claire | « Horaires de permanence » | aucun module |
| E4 | Claire | « Programmation web et INF305 » | M1 et M2 |
| E5 | Hugo | « Rappel » / « À jeudi. » | aucun module |
| E6 | B (étudiant) | « Question sur INF201 » | code de M1 |

---

### Liste et page d'un module

#### AC4.1 — Liste des modules

- **Given** A est connecté
- **When** A demande `GET /modules`
- **Then** la réponse a le code `200` et liste M1 à M4, avec pour chacun le code, l'intitulé et les noms des enseignants
- **And** chaque module est un lien vers `/modules/<code>`
- **And** `/inbox` contient un lien vers `/modules`

#### AC4.2 — Page d'un module : ses enseignants

- **Given** A est connecté
- **When** A demande `GET /modules/INF201`
- **Then** la réponse a le code `200` et affiche le code, l'intitulé et la liste des enseignants de M1 (nom et adresse)
- **And** elle affiche ensuite la liste des emails du module, selon les critères AC4.3 à AC4.9

#### AC4.3 — Module inconnu

- **Given** A est connecté et aucun module n'a le code `XYZ999`
- **When** A demande `GET /modules/XYZ999`
- **Then** la réponse a le code `404` et affiche « Module introuvable. »

#### AC4.4 — Module sans enseignant

- **Given** A est connecté et M4 n'a aucun enseignant
- **When** A demande `GET /modules/PRJ400`
- **Then** la réponse a le code `200`
- **And** la page affiche « Aucun enseignant n'est rattaché à ce module. » à la place de la liste des enseignants
- **And** aucun email n'est listé, même si un email cite « PRJ400 » ou « Projet tutoré »

---

### Quels emails apparaissent

#### AC4.5 — Enseignant d'un seul module : tous ses emails

- **Given** A est connecté et a reçu E5 de Hugo, qui n'enseigne que M3
- **When** A demande `GET /modules/MAT101`
- **Then** E5 apparaît, bien qu'il ne cite pas M3 (D4.1)

#### AC4.6 — Enseignant de deux modules : seuls les emails qui citent le module

- **Given** A est connecté et a reçu E1, E2 et E3 de Claire, qui enseigne M1 et M2
- **When** A demande `GET /modules/INF201`, puis `GET /modules/INF305`
- **Then** la page de M1 liste E1 (nom cité) et pas E2
- **And** la page de M2 liste E2 (code cité) et pas E1
- **And** E3, qui ne cite aucun module, n'apparaît ni dans M1 ni dans M2

#### AC4.7 — Citation insensible aux majuscules et aux accents, en mot entier

- **Given** A est connecté et Claire lui a envoyé trois emails : « inf305 : rappel », « BASES DE DONNEES : TP » et « Exercices INF3050 »
- **When** A demande `GET /modules/INF305`
- **Then** les deux premiers apparaissent (R2 : majuscules et accents ignorés)
- **And** le troisième n'apparaît pas : « INF305 » n'y figure pas comme mot entier (R3)

#### AC4.8 — Email qui cite les deux modules

- **Given** A est connecté et a reçu E4 de Claire, qui cite M1 et M2
- **When** A demande `GET /modules/INF201`, puis `GET /modules/INF305`
- **Then** E4 apparaît dans les deux pages

#### AC4.9 — L'expéditeur doit enseigner le module

- **Given** A est connecté et a reçu E6 de B, un étudiant qui cite « INF201 »
- **When** A demande `GET /modules/INF201`
- **Then** E6 n'apparaît pas : B n'enseigne pas M1

---

### Isolation et accès

#### AC4.10 — L'utilisateur ne voit que les emails dont il est destinataire

- **Given** Claire a envoyé E1 à A uniquement, et un autre email citant « Programmation web » à C uniquement
- **When** A demande `GET /modules/INF201`
- **Then** seul E1 apparaît : l'email destiné à C n'est pas listé
- **And** un email que A a lui-même envoyé à Claire en citant « INF201 » n'apparaît pas non plus
- **And** quand C demande la même page, il ne voit pas E1

#### AC4.11 — Aucun email pour le module

- **Given** C est connecté et n'a reçu aucun email des enseignants de M1
- **When** C demande `GET /modules/INF201`
- **Then** la réponse a le code `200`, les enseignants de M1 sont affichés et le message « Aucun email pour ce module. » remplace la liste

#### AC4.12 — Accès sans être connecté

- **Given** l'utilisateur n'a pas de session authentifiée
- **When** il demande `GET /modules` ou `GET /modules/INF201`
- **Then** la réponse est une redirection `302` vers `/login`

#### AC4.13 — Enseignant qui reçoit un second module

- **Given** Hugo n'enseigne que M3, et A a reçu E5 de Hugo, qui ne cite aucun module
- **When** Hugo est ajouté comme enseignant de M1, puis A demande `GET /modules/MAT101`
- **Then** E5 n'apparaît plus : Hugo enseigne désormais deux modules et E5 ne cite pas M3 (D4.1, règle appliquée au moment de la recherche)

---

### Décisions (Sprint 4)

| # | Décision | Critères |
|---|---|---|
| D4.1 | Un email apparaît pour X si son expéditeur enseigne X et cite le code ou le nom de X ; si l'enseignant n'enseigne que X, tous ses emails apparaissent | AC4.5 à AC4.9, AC4.13 |
| D4.2 | Routes `GET /modules` et `GET /modules/:code`, plus `GET /search?module=CODE` (liste déroulante, même page de résultats) ; module inconnu : `404` | AC4.1 à AC4.3 |
| D4.3 | Citation détectée avec les règles R2 et R3 du Sprint 3 | AC4.7 |
| D4.4 | Seuls les emails reçus par l'utilisateur sont cherchés | AC4.10 |
| D4.5 | Règle appliquée au moment de la recherche, avec la liste des modules en vigueur | AC4.13 |

