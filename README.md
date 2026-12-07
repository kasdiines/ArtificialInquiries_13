# Artificial Inquiries — Exercice 13

## 1. Présentation de l'exercice

L'exercice **Ex13 — Setting Up the Example** consiste à choisir un travail
professionnel exemplaire, à expliquer son contexte et à évaluer les
caractéristiques qui le rendent pertinent : les pratiques qu'il incarne, les
valeurs qu'il défend et la manière dont il reflète des standards
professionnels. Il comporte deux parties :

-   **Ex13a — Mapping Exemplary Patterns / Playground** : évaluation du travail
    choisi selon huit critères notés de 1 à 5, puis représentation des notes
    sous forme de graphique radar.
-   **Ex13b — Fill in the Blanks** : rédaction d'un paragraphe à trous
    justifiant le caractère exemplaire du travail choisi.

L'exemple retenu est **Wikipédia**, en tant que modèle de documentation
collaborative et de partage de connaissances. L'analyse porte sur le genre de
l'**article encyclopédique collaboratif** : ses pratiques de rédaction, de
vérification des sources et de collaboration entre contributeurs.

## 2. Objectifs

1.  Décrire le contexte et l'intérêt de l'exemple retenu.
2.  L'évaluer selon les huit critères de l'exercice.
3.  Visualiser l'évaluation avec un graphique radar.
4.  Rédiger une justification structurée de son caractère exemplaire.
5.  Décrire les données dans un modèle de classes réutilisable (Mermaid).
6.  Organiser et documenter les ressources du projet dans Omeka S.
7.  Proposer une application web qui se connecte à l'Omeka S commun avec
    plusieurs modes d'authentification et permet de gérer les travaux
    exemplaires (création, lecture, modification, suppression) avec leur
    évaluation Ex13a et Ex13b.

## 3. Ex13a — Évaluation selon les huit critères

Chaque critère est noté de **1 à 5**.

| Critère | Question posée | Note | Justification |
|---|---|:-:|---|
| Frequency | À quelle fréquence ce type de texte est-il produit ou consulté ? (1 : exceptionnellement, 5 : en routine) | **5** | Wikipédia est consulté quotidiennement, et des articles sont créés ou modifiés en continu. |
| Professional Stakes | Quelles conséquences sa réussite ou son échec a-t-il sur la réputation ? (1 : faible impact, 5 : critique) | **4** | Un article erroné nuit à la crédibilité de l'encyclopédie et à celle de ses contributeurs, et il est largement repris. |
| Expertise Required | Le travail demande-t-il des connaissances spécialisées ? (1 : connaissances de base, 5 : très spécialisé) | **3** | Tout le monde peut contribuer, mais il faut maîtriser les règles (neutralité, sourçage, syntaxe wiki) et connaître le sujet. |
| Effort and Resources | Combien de temps, d'effort et d'outils sa production demande-t-elle ? (1 : effort minimal, 5 : investissement important) | **4** | Un bon article demande de la recherche documentaire, de la rédaction et de nombreuses relectures successives. |
| Collaboration | Dans quelle mesure l'écriture est-elle collaborative ? (1 : individuelle, 5 : très collaborative) | **5** | C'est le principe même de Wikipédia : écriture collective, pages de discussion, historique des contributions. |
| Error Tolerance | À quel point est-il essentiel que le document soit sans erreur ? (1 : tolère les erreurs, 5 : aucune marge d'erreur) | **5** | L'exigence de vérifiabilité impose que chaque affirmation soit sourcée, et les erreurs sont traquées et corrigées. |
| Standardisation | À quel point ce type de texte est-il standardisé ? (1 : très dépendant du contexte, 5 : très standardisé) | **4** | Les articles suivent des conventions communes (résumé introductif, sections, infobox, références), qui s'adaptent selon les sujets. |
| Professional Pride | Dans quelle mesure ce type de document contribue-t-il au sentiment d'accomplissement ? (1 : faible, 5 : élevé) | **4** | Contribuer à un savoir partagé et voir un article reconnu (« article de qualité ») est valorisant. |

### Graphique radar

![Ex13a – Graphique radar de l'évaluation de Wikipédia](resource-template/radar_ex13a.png)

Le profil montre un document **très fréquent, très collaboratif et exigeant
sur la fiabilité**, tout en restant accessible : l'expertise requise est la
note la plus basse.

## 4. Ex13b — Fill in the Blanks

> Ce travail est exemplaire parce qu'il **[1]** rend accessible à tous un
> savoir encyclopédique, gratuit et continuellement mis à jour, ce qui est
> essentiel dans le domaine de **[2]** la documentation et de la médiation de
> l'information. Il répond **[3]** au problème de la diffusion de
> connaissances fiables à grande échelle, en proposant **[4]** un modèle
> d'écriture ouvert, où n'importe qui peut contribuer, corriger et discuter
> les contenus. Ce travail se distingue par **[5]** sa traçabilité :
> l'historique de chaque modification et les pages de discussion sont
> publics, et chaque affirmation est rattachée à une source. Il reflète **[6]**
> des valeurs professionnelles telles que la neutralité, la vérifiabilité, la
> transparence et l'amélioration continue. Ce que j'aimerais le plus
> reproduire de ce travail, c'est **[7]** sa manière de structurer
> l'information et de documenter chaque contribution, car cela rejoint
> **[8]** mon objectif de produire une documentation compréhensible,
> vérifiable et réutilisable dans mes projets.

Légende des blancs : [1] contribution principale · [2] profession ou
discipline · [3] problème ou défi précis · [4] solution ou perspective
originale · [5] qualité distinctive · [6] valeurs ou standards professionnels ·
[7] aspect à imiter · [8] raison pour laquelle il rejoint mes objectifs ou mes
pratiques.

## 5. Application web : connexion, CRUD et évaluation Ex13

L'application (`response.html`) est publiée avec GitHub Pages. Elle permet de
faire tout l'exercice 13 en ligne et d'enregistrer le résultat dans l'Omeka S
commun.

**▶ Tester l'application :** https://kasdiines.github.io/ArtificialInquiries_13/response.html

### État de l'application

| Fonction | État |
|---|---|
| Connexion Omeka S (clés API personnelles) | ✅ Fonctionnelle |
| Connexion CAS Paris 8 | ✅ Fonctionnelle |
| Connexion GitHub | ✅ Fonctionnelle |
| Connexion Google | ✅ Fonctionnelle |
| Create / Read / Update / Delete des travaux exemplaires | ✅ Fonctionnels |
| Ex13 : présentation du travail (genre, domaine, contexte, URL, « My task is ») | ✅ Fonctionnelle |
| Ex13a : notation des 8 critères de 1 à 5 et graphique radar en direct | ✅ Fonctionnelle |
| Ex13b : paragraphe à 8 blancs, construit en direct | ✅ Fonctionnelle |
| Enregistrement de l'évaluation Ex13a/b dans Omeka S | ✅ Fonctionnel |
| Participant retrouvé ou créé à la connexion | ✅ Fonctionnel |
| Choix ou création de l'enquête en cours | ✅ Fonctionnel |
| Exercices faits / à faire dans l'enquête, avec lien vers chaque exercice | ✅ Fonctionnel |
| Passation de l'exercice 13 enregistrée dans l'enquête | ✅ Fonctionnelle |
| Interface en français et en anglais (bouton FR / EN) | ✅ Fonctionnelle |
| Page organisée en 3 onglets et en 3 étapes cliquables | ✅ Fonctionnelle |
| URL de référence vérifiée (forme + existence réelle de la page) | ✅ Fonctionnelle |
| Dictée vocale dans les champs de texte libre (bouton 🎤 Dicter) | ✅ Fonctionnelle (Chrome, Edge, Safari) |
| Exercices de l'enquête affichés dans l'ordre du livre (1 → 13) | ✅ Fonctionnel |
| Modifier / supprimer réservés au participant qui a créé le travail | ✅ Fonctionnel |
| Fenêtre d'information pendant les traitements longs | ✅ Fonctionnelle |
| Liens vers la documentation (en-tête et pied de page) | ✅ Fonctionnels |
| Critères communs (`artinq:Critere`) créés automatiquement s'ils n'existent pas | ✅ Fonctionnel |
| Chaque note enregistrée comme `artinq:ScoreCritere` relié au critère | ✅ Fonctionnel |
| Autocomplétion du domaine (liste commune à tous les exercices) et du genre | ✅ Fonctionnelle |

### Critères communs et scores (Ex13a)

Les 8 critères ne sont plus seulement du texte : ce sont des **items Omeka
communs**, de la classe `artinq:Critere` du vocabulaire partagé.

- **Création automatique** : à l'enregistrement, le Worker cherche les 8
  critères dans Omeka (par leur titre anglais, le terme du modèle). S'il en
  manque, il les **crée une seule fois**, avec leur titre et leur question en
  anglais et en français (`artinq:titre`, `artinq:description`). Les autres
  exercices peuvent réutiliser les mêmes items : la liste est commune.
- **Un item par note** : chaque note devient un item `artinq:ScoreCritere`
  avec `artinq:aPourCritere` → le critère, `artinq:note` → 1 à 5,
  `dcterms:isPartOf` → le travail, `artinq:porteSur` → l'exercice 13.
- Le **travail** pointe vers ses 8 scores avec `artinq:aPourEvaluation`.
- **Modifier** un travail met à jour ses scores ; le **supprimer** supprime
  aussi ses scores, mais jamais les critères communs.

```mermaid
flowchart LR
    O["Œuvre exemplaire<br/>(Wikipédia)"] -- artinq:aPourEvaluation --> S["Score de critère<br/>artinq:note = 5"]
    S -- artinq:aPourCritere --> C["Critère<br/>Collaboration"]
    S -- dcterms:isPartOf --> O
    C -- artinq:porteSur --> X["Exercice 13"]
```

Le JSON de `artinq:evaluationPerformance` est conservé : il garde le genre, la
tâche, les notes et le paragraphe Ex13b, et sert à l'affichage rapide.

### Autocomplétion

- **Domaine professionnel** : pendant la saisie, la page propose les domaines
  **déjà utilisés dans tout l'Omeka, tous exercices confondus** (route
  `/listes` du Worker, propriété commune `artinq:domaineProfessionnel`). Un
  nouveau domaine rejoint la liste dès qu'un travail l'utilise. Le vocabulaire
  commun ne prévoit pas de classe « domaine » : le domaine reste donc une valeur
  texte, partagée, et non un item.
- **Genre** : la page propose les genres déjà utilisés dans les travaux
  exemplaires.

Pour respecter la limite de Cloudflare (50 requêtes par appel sur l'offre
gratuite), le Worker charge les propriétés et les classes d'un vocabulaire en
une seule requête et les garde en mémoire. Le premier enregistrement, qui crée
les 8 critères, fait moins de 30 requêtes vers Omeka.

### Droits : qui peut modifier ou supprimer ?

À la création d'un travail, le Worker enregistre son **créateur** :
`dcterms:creator` → lien vers l'item **Participant** de la personne connectée.

- **Modifier** et **Supprimer** ne sont autorisés **que pour ce participant**.
  Le Worker le vérifie à chaque demande (réponse 403 sinon) : on ne peut pas
  contourner la règle en appelant le Worker directement.
- La page n'affiche les boutons « Modifier » et « Supprimer » que sur **mes**
  travaux (badge vert « Mon travail »). Sur les autres, elle indique
  « Lecture seule » et le nom du créateur.
- Les travaux créés **avant** ce contrôle n'ont pas de créateur enregistré : ils
  sont en lecture seule. Pour les retirer, il faut passer par l'administration
  d'Omeka S.

### Fenêtres d'information

Pendant les traitements qui peuvent prendre quelques secondes (connexion,
recherche du participant et des enquêtes, création d'une enquête, chargement
des exercices, enregistrement avec vérification de l'URL, suppression), une
fenêtre indique ce qui est en cours. Elle ne s'affiche que si l'opération dure
plus de 0,3 seconde, pour éviter un clignotement.

### Documentation

Un lien **📖 Documentation** en haut de la page ouvre ce README. Le pied de page
regroupe les liens utiles : ce README, le code source, le manuel et l'API REST
d'Omeka S, Cloudflare Workers et la Web Speech API (dictée).

### Dictée vocale

Sous chaque champ de texte libre (titre, genre, domaine, contexte, « My task
is », notes, et les 8 blancs de l'Ex13b), un bouton **🎤 Dicter** permet de
remplir le champ à voix haute. La page utilise la reconnaissance vocale du
navigateur (Web Speech API), en français ou en anglais selon le bouton FR / EN.
Le texte dicté s'ajoute à la suite de ce qui est déjà écrit ; un second clic
(« ⏹ Arrêter ») termine la dictée. Le navigateur demande l'autorisation
d'utiliser le micro la première fois. Firefox ne propose pas cette fonction :
le bouton y est grisé.

### Organisation de la page

En haut, la barre **Enquête en cours** (participant, choix ou création de
l'enquête) reste visible. En dessous, trois **onglets** :

1. **Mon exercice 13** : l'exercice, découpé en **3 étapes** affichées tout en
   haut. On clique sur une étape pour y aller directement, sans faire défiler :
   - Étape 1 — Ex13 : le travail exemplaire et son contexte ;
   - Étape 2 — Ex13a : les 8 critères et le radar ;
   - Étape 3 — Ex13b : le paragraphe à 8 blancs, puis l'enregistrement.
   Une coche ✓ indique les étapes complètes. Les boutons « Étape précédente » et
   « Étape suivante » permettent aussi d'avancer.
2. **Exercices de l'enquête** : les exercices des autres étudiants, **dans
   l'ordre du livre (1, 2.a, 3.b … 13)**, faits ✅ ou à faire ⬜ dans l'enquête
   en cours, avec un lien vers chacun.
3. **Travaux enregistrés** : la liste des travaux exemplaires chargés depuis
   Omeka S. « Modifier » rouvre le travail dans l'onglet « Mon exercice 13 ».

### Vérification de l'URL de référence

- **Dans la page** : l'adresse doit être complète (`http://` ou `https://`,
  un nom de domaine avec une extension, sans espaces).
- **Dans le Worker** : il contacte l'adresse avant d'enregistrer. Si le site
  n'existe pas ou si la page répond « 404 », l'enregistrement est refusé et la
  page revient à l'étape 1 avec le message d'erreur. (Le navigateur ne peut pas
  faire cette vérification lui-même à cause des règles CORS.)

### Fonctionnalités de l'exercice 13

Le formulaire suit les trois parties de l'exercice :

1. **Ex13 — le travail exemplaire** : titre, genre de document professionnel,
   domaine, contexte, URL de référence et « My task is ».
2. **Ex13a — Mapping Exemplary Patterns** : les 8 critères avec la question et
   l'échelle du livre. Chaque note de 1 à 5 met à jour le **graphique radar**
   (dessiné en SVG) et un résumé (moyenne, points forts, point faible). Un
   champ « Notes » complète l'analyse. L'enregistrement est refusé tant que les
   8 critères ne sont pas notés.
3. **Ex13b — Fill in the Blanks** : les 8 blancs numérotés, avec l'aide du livre
   pour chacun. Le paragraphe complet s'affiche pendant la saisie.

Dans la liste, chaque travail affiche son radar, le tableau des 8 notes, les
notes et le paragraphe Ex13b. Le bouton « Pré-remplir avec l'exemple
Wikipédia » permet une démonstration rapide.

### Gestion de l'enquête

L'application suit le modèle commun de l'enquête (voir les items Omeka 380 et
381) :

```mermaid
flowchart LR
    P["Participant<br/>(artinq:Participant)<br/>foaf:account<br/>foaf:accountServiceHomepage"]
    E["Enquête<br/>(artinq:Enquete)"]
    PA["Passation<br/>(artinq:Passation)<br/>artinq:date"]
    X["Exercice 13<br/>(artinq:Exercice)"]
    O["Œuvre exemplaire<br/>(artinq:OeuvreExemplaire)"]
    E -- artinq:hasParticipant --> P
    PA -- dcterms:isPartOf --> E
    PA -- artinq:realiseePar --> P
    PA -- artinq:porteSur --> X
    PA -- dcterms:relation --> O
```

1. **À la connexion**, le Worker cherche le participant qui correspond au compte
   (`foaf:account` + `foaf:accountServiceHomepage`, par exemple
   « ikasdi - CAS Paris 8 ») et le **crée s'il n'existe pas**.
   - CAS : identifiant Paris 8 ; GitHub : login ; Google : identifiant Google
     (et non l'e-mail, pour ne pas le rendre public) ; Omeka S : `omeka-` suivi
     du début de l'empreinte SHA-256 de la clé (la clé n'est jamais exposée).
2. **Enquête en cours** : on choisit une enquête du participant, ou on en crée
   une (« Enquête faite par … le … » par défaut). Elle reste sélectionnée pendant
   la session.
3. **Exercices** : la page affiche tous les exercices du vademecum, avec leur
   état dans l'enquête en cours (✅ fait / ⬜ à faire), les exercices liés à
   l'exercice 13 (🔗) et un lien pour ouvrir chacun.
4. **Enregistrer un travail** crée la **passation** de l'exercice 13 dans
   l'enquête en cours (une seule par enquête : les enregistrements suivants y
   ajoutent le lien vers le travail).

Le Worker vérifie que l'enquête choisie appartient bien au participant connecté.

Routes du Worker :

| Route | Méthode | Rôle |
|---|---|---|
| `/listes` | `GET` | Liste commune des domaines pour l'autocomplétion |
| `/session` | `GET` | Participant (retrouvé ou créé) et ses enquêtes |
| `/enquetes` | `POST` | Créer une enquête pour le participant |
| `/exercices?enquete=ID` | `GET` | Exercices avec leur état dans l'enquête |
| `/` | `GET` `POST` `PUT` `DELETE` | CRUD des travaux exemplaires (+ passation) |

### Langues

Le bouton **FR / EN** en haut de la page change toute l'interface. En anglais,
les critères, les questions, les échelles et les débuts de phrase de l'Ex13b
reprennent les **termes du modèle** (le livre *Artificial Inquiries*). En
français, ce sont mes traductions ; les noms anglais des critères restent
affichés à côté. Le titre des autres exercices est affiché dans la langue
choisie quand il existe dans Omeka (`artinq:titre` avec sa langue).

### Architecture

La page ne parle pas directement à Omeka S. Elle passe par un **Worker
Cloudflare** qui sert d'intermédiaire : il vérifie l'authentification,
transmet les requêtes à l'API d'Omeka S et renvoie les résultats.

```mermaid
sequenceDiagram
    actor U as Utilisateur
    participant P as Page web (GitHub Pages)
    participant W as Worker Cloudflare
    participant A as CAS / GitHub / Google
    participant O as API Omeka S

    alt Connexion par clés Omeka S
        U->>P: saisit key_identity et key_credential
        P->>W: GET + en-têtes X-Omeka-Key-*
    else Connexion CAS Paris 8, GitHub ou Google
        U->>P: choisit un service
        P->>W: /auth/{service}
        W->>A: redirection vers le service
        A-->>W: utilisateur authentifié
        W-->>P: retour avec #token=... (session signée)
        P->>W: GET + Authorization: Bearer token
    end
    W->>O: requête API
    O-->>W: liste des travaux (JSON-LD)
    W-->>P: { success, items }
    P-->>U: affichage de la liste
```

Adresse du Worker : `https://artificial-inquiries-api.ineskasdi03.workers.dev/`

**Rôle du Worker Cloudflare** (code dans [`worker/worker.js`](worker/worker.js)) :
- **authentification** : il gère les redirections vers CAS Paris 8, GitHub et
  Google, vérifie l'identité renvoyée par le service, puis crée une session
  signée (HMAC, valable 8 heures) ;
- **accès à Omeka S** : avec les clés de l'utilisateur (connexion Omeka) ou
  avec une clé « de service » (connexion CAS, GitHub ou Google) ;
- **vérification des clés Omeka** : Omeka S ne renvoie pas d'erreur quand les
  clés sont fausses (il répond comme à un visiteur anonyme). Le Worker vérifie
  donc les clés en lisant la liste des utilisateurs, invisible pour un
  anonyme, et refuse la connexion si elles sont invalides ;
- **contrôles** : origine autorisée (CORS), titre obligatoire, URL en
  `http(s)`, notes entières de 1 à 5, et modification ou suppression limitées
  aux items de la classe `artinq:OeuvreExemplaire`.

Les secrets (clés de service, identifiants OAuth, secret de session) sont
stockés dans les variables du Worker sur Cloudflare, jamais dans le code.

### Modes d'authentification

| Méthode | Fonctionnement |
|---|---|
| **Omeka S** | L'utilisateur saisit ses propres clés API (*Mon compte → Clés API* dans Omeka S). Elles sont envoyées au Worker dans les en-têtes `X-Omeka-Key-Identity` et `X-Omeka-Key-Credential`. Les clés sont vérifiées en chargeant la liste des travaux. |
| **CAS Paris 8** | Redirection vers le CAS de l'université via `/auth/cas`. |
| **GitHub** | Redirection vers GitHub (OAuth) via `/auth/github`. |
| **Google** | Redirection vers Google (OAuth) via `/auth/google`. |

Pour CAS, GitHub et Google, le Worker renvoie une **session signée**
(`#token=...` dans l'URL). La page la lit, efface le fragment de l'URL, puis
l'envoie au Worker dans l'en-tête `Authorization: Bearer`. Le nom de
l'utilisateur et le service utilisé s'affichent dans la barre du haut.

**Sécurité :**
- les clés et le jeton sont stockés dans `sessionStorage` : ils sont effacés à
  la fermeture de l'onglet ou avec le bouton « Se déconnecter » ;
- en cas de réponse **401** (clés ou session refusées), l'utilisateur est
  déconnecté automatiquement ;
- les contenus venant d'Omeka S sont affichés avec `textContent`, sans
  injection de HTML, et seuls les liens `http`/`https` sont rendus cliquables.

### Opérations CRUD

Toutes les requêtes sont envoyées au Worker, avec la méthode HTTP
correspondante.

| Opération | Méthode | Données envoyées | Effet dans Omeka S |
|---|---|---|---|
| **Create** | `POST` | `title`, `description`, `domain`, `url`, `blanks`, `ex13` | Crée un item de la classe `artinq:OeuvreExemplaire` |
| **Read** | `GET` | — | Liste les travaux exemplaires (100 maximum, du plus récent au plus ancien) |
| **Update** | `PUT` | `id` + champs modifiés | Met à jour l'item sans effacer ses autres propriétés |
| **Delete** | `DELETE` | `id` | Supprime l'item (après confirmation) |

### Propriétés Omeka S utilisées

| Champ du formulaire | Propriété |
|---|---|
| Titre | `o:title` (`dcterms:title`) |
| Description | `dcterms:description` |
| Domaine professionnel | `artinq:domaineProfessionnel` |
| URL de référence | `artinq:url` |
| Évaluation complète Ex13 (genre, tâche, 8 notes, notes, 8 blancs, paragraphe), en JSON | `artinq:evaluationPerformance` |
| Ex13b, blanc 1 : contribution principale | `artinq:contributionPrincipale` |
| Ex13b, blanc 4 : solution distinctive | `artinq:solutionDistinctive` |
| Ex13b, blanc 6 : valeurs professionnelles | `artinq:valeursProfessionnelles` |
| Ex13b, blanc 7 : aspect à imiter | `artinq:aspectAImiter` |

### Tester l'application

1. Ouvrir l'application en ligne.
2. Se connecter avec l'une des quatre méthodes. Le message « Connexion à
   Omeka S réussie » et le nombre de travaux s'affichent.
3. **Enquête** : vérifier le participant affiché, puis choisir une enquête ou
   en créer une. La liste des exercices de l'enquête apparaît.
4. **Create** : remplir les parties Ex13, Ex13a et Ex13b (ou cliquer sur
   « Pré-remplir avec l'exemple Wikipédia »), puis « Enregistrer le travail ».
   Le message vert « Travail et évaluation Ex13 enregistrés dans Omeka S,
   passation ajoutée à l'enquête en cours » s'affiche.
5. **Read** : vérifier que le travail apparaît dans la liste avec son radar,
   ses 8 notes, le paragraphe Ex13b et son identifiant Omeka S.
6. **Update** : cliquer sur « Modifier », changer une note ou un champ, puis
   enregistrer. Le radar de la liste est mis à jour.
7. **Delete** : cliquer sur « Supprimer » et confirmer.
8. **Enquête** : vérifier que l'exercice 13 est passé à ✅ « Fait », puis
   cliquer sur **EN** et vérifier que toute la page passe en anglais.
9. Cliquer sur « Se déconnecter » et vérifier qu'on revient à l'écran de
   connexion.

### Limites connues

- **Ex13b en texte** : les 8 blancs restent du texte (dont 4 dans des
  propriétés dédiées et tous dans le JSON) ; seuls les critères et les notes de
  l'Ex13a sont des items reliés.
- **Blancs de l'Ex13b** : seuls 4 blancs sur 8 ont une propriété dédiée dans
  Omeka. Les 8 restent lisibles dans le JSON.
- **Droits** : avec CAS, GitHub ou Google, les actions passent par une clé de
  service commune. Le contrôle « seul le créateur peut modifier ou supprimer »
  est donc fait par le Worker (via `dcterms:creator`), et non par Omeka.
- **Connexion Omeka** : les actions possibles dépendent des droits du compte
  Omeka qui possède les clés.
- **Anciens travaux** : les travaux créés avant l'ajout de l'évaluation
  affichent « Pas encore d'évaluation ». On peut la compléter avec
  « Modifier ».
- **Liste** : 100 travaux au maximum sont affichés.
- **Langues** : seuls le français et l'anglais sont proposés dans l'interface.
- **Exercices liés** : la liste des exercices liés dépend des relations
  `dcterms:relation` saisies dans Omeka par chaque responsable d'exercice.

## 6. Solutions techniques

### GitHub

Le dépôt `ArtificialInquiries_13` versionne les fichiers du projet et
documente les choix effectués.

### Mermaid

Le fichier [`diagram_class.md`](diagram_class.md) contient un diagramme de
classes Mermaid. Il modélise l'exemple étudié, les critères, les évaluations,
les notes et la justification textuelle. Il s'affiche directement sur GitHub
et peut être testé sur [Mermaid Live Editor](https://mermaid.live/).

### Omeka S

Omeka S sert à organiser les ressources documentaires de l'exercice et à les
décrire avec des métadonnées. Le graphique radar n'est pas calculé par Omeka S
: il est produit à part (`radar_ex13a.png`), puis associé à une ressource
Omeka S comme média.

### Technologies utilisées

-   **HTML / CSS / JavaScript** : interface de l'application, sans framework
-   **GitHub Pages** : hébergement de la page
-   **Cloudflare Workers** : intermédiaire sécurisé entre la page et Omeka S,
    gestion de l'authentification
-   **Omeka S** (API REST) : stockage des travaux et de leurs métadonnées
-   **CAS Paris 8, GitHub OAuth, Google OAuth** : authentification externe
-   **Mermaid** : représentation du modèle de données
-   **Git/GitHub** : versionnement et collaboration

Pour une installation locale d'Omeka S : **Apache** (serveur HTTP), **PHP**
(exécution d'Omeka S) et **MySQL** (base de données).

## 7. Installation et test d'Omeka S en local

1.  Installer Apache, PHP, MySQL et les extensions PHP requises.
2.  Télécharger Omeka S depuis le site officiel et placer les fichiers dans le
    répertoire servi par Apache.
3.  Créer une base de données MySQL et un utilisateur dédié.
4.  Renseigner `config/database.ini` avec les identifiants de la base.
5.  Ouvrir l'adresse locale dans un navigateur et suivre l'assistant
    d'installation.
6.  Créer le compte administrateur et terminer la configuration.
7.  Créer un contenu de test et vérifier qu'il est enregistré et consultable.

Documentation officielle : https://omeka.org/s/docs/user-manual/install/

### Résultats des tests

| Test | Résultat |
|---|---|
| Versions installées (Apache / PHP / MySQL / Omeka S) | *à compléter* |
| Page d'accueil locale d'Omeka S affichée | *OK / KO* |
| Accès à l'administration | *OK / KO* |
| Création et enregistrement d'un contenu de test | *OK / KO* |
| Métadonnées du contenu visibles | *OK / KO* |
| Erreurs rencontrées et solutions | *à compléter* |

## 8. Collaborateur GitHub

Le compte **`samszo`** est ajouté comme collaborateur du dépôt
(**Settings → Collaborators → Add people**).

## 9. Fichiers du dépôt

-   `response.html` : application web (connexion, CRUD, évaluation Ex13a et
    Ex13b avec radar)
-   `worker/worker.js` : code du Worker Cloudflare (authentification, accès
    à Omeka S, participant, enquêtes, passations)
-   `README.md` : description, évaluation, justification, application,
    solutions techniques et protocole de test
-   `radar_ex13a.png` : graphique radar de l'évaluation Ex13a
-   `diagram_class.md` : diagramme de classes Mermaid
-   `artificial_inquiries.ttl` : vocabulaire RDF du projet (préfixe `artinq`)
-   `resource-template/` : modèles de ressources Omeka S (travail exemplaire,
    critère, évaluation, note de critère, justification, ressource documentaire)
-   `01_…png` à `07_…png` : captures des formulaires de l'exercice

## 10. Références

-   *Artificial Inquiries*, exercices Ex13, Ex13a et Ex13b
-   Documentation d'installation d'Omeka S :
    https://omeka.org/s/docs/user-manual/install/
-   Syntaxe des diagrammes de classes Mermaid :
    https://mermaid.js.org/syntax/classDiagram.html
-   API REST d'Omeka S :
    https://omeka.org/s/docs/developer/api/rest_api/
-   Cloudflare Workers : https://developers.cloudflare.com/workers/
-   Wikipédia, principes fondateurs :
    https://fr.wikipedia.org/wiki/Wikipédia:Principes_fondateurs

## 11. Captures des formulaires de l'exercice

### Ex13 — Setting Up the Example

![Ex13 – Setting Up the Example](01_ex13_setting_up_example.png)

### Ex13a — Instructions et critères

![Ex13a – Instructions](02_ex13a_instructions.png)

![Ex13a – Critères complémentaires](03_ex13a_criteria.png)

### Ex13a — Tableau des critères

![Ex13a – Tableau des critères](04_ex13a_table.png)

![Ex13a – Suite du tableau](06_ex13a_table_continued.png)

### Ex13a — Graphique radar vierge

![Ex13a – Graphique radar vierge](05_ex13a_radar_graph.png)

### Ex13b — Fill in the Blanks

![Ex13b – Formulaire à compléter](07_ex13b_fill_in_the_blanks.png)
