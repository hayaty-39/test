# La Carte des Talents : les fonctionnalités

> Ce document résume **ce que l'application fait concrètement**, sans la partie visuelle.
> Le design et l'univers « FIRMAMENT » sont décrits dans [PRD.md](PRD.md).
> Priorités : **P0** = indispensable · **P1** = important · **P2** = bonus.

---

## 1. Gestion des profils

| # | Fonctionnalité | Ce qu'elle fait | Prio |
|---|---|---|---|
| F1 | **Créer son profil** | Saisie du pseudo (obligatoire), d'une bio (140 caractères au plus), d'une ville ou « à distance », des langues parlées et d'un contact facultatif. | P0 |
| F2 | **Déclarer ses talents** | Ajout de 1 à 12 talents. Pour chacun : un nom, un domaine (Tech, Art, Humain, Manuel, Savoir, Corps) et un niveau (1 Curieux, 2 Pratiquant, 3 Confirmé, 4 Maître). | P0 |
| F3 | **Autocomplétion des talents** | Pendant la saisie, l'application propose des talents tirés d'un référentiel d'environ 150 entrées. Un talent inconnu peut être créé librement, ce qui évite les doublons (« Photo » / « photographie »). | P0 |
| F4 | **Talent caché** | Un champ facultatif pour un talent informel (« je répare les vélos », « j'anime les soirées »). Il est recherchable et filtrable comme les autres. | P1 |
| F5 | **Disponibilités** | Cases à cocher : « disponible pour aider », « cherche un projet », « veut apprendre ». | P0 |
| F6 | **Modifier ou supprimer son profil sans compte** | À l'inscription, l'utilisateur reçoit un lien secret unique (affiché, et envoyé par e-mail s'il en donne un). Ce lien permet de modifier ou de supprimer le profil à tout moment, sans mot de passe. | P0 |
| F7 | **Contrôle de la visibilité du contact** | Le contact n'est affiché publiquement que si la case « rendre public » est cochée (décochée par défaut). | P0 |

---

## 2. Consultation des profils

| # | Fonctionnalité | Ce qu'elle fait | Prio |
|---|---|---|---|
| F8 | **Fiche profil** | Affiche le pseudo, la bio, les talents avec leur niveau, le talent caché, les disponibilités, les langues, la ville et le contact (s'il est public). | P0 |
| F9 | **URL unique par profil** | Chaque fiche a une adresse partageable (`/profil/lea-k7f`) qui fonctionne en accès direct. | P0 |
| F10 | **Vue d'ensemble « carte »** | Tous les profils sont affichés ensemble, regroupés automatiquement par proximité de talents. | P0 |
| F11 | **Vue liste** | Une liste de fiches triable (par nom, nombre de talents ou date d'inscription), utilisable au clavier et sur mobile. Elle reçoit la même recherche et les mêmes filtres que la carte. | P0 |
| F12 | **Profils similaires** | Sur chaque fiche, les 3 personnes qui ont le plus de talents en commun (calcul de similarité de Jaccard). | P1 |
| F13 | **Profils complémentaires** | Sur chaque fiche, les 3 personnes qui possèdent le plus de talents que ce profil n'a pas. | P1 |
| F14 | **Image de partage** | Génération automatique d'une image du profil (format réseaux sociaux) affichée quand on partage le lien. | P2 |

---

## 3. Recherche

| # | Fonctionnalité | Ce qu'elle fait | Prio |
|---|---|---|---|
| F15 | **Recherche plein texte** | Cherche dans les pseudos, les talents, les talents cachés et les bios. Les résultats s'affichent au fil de la frappe. | P0 |
| F16 | **Tolérance aux fautes** | « photgraphie » trouve « photographie » (recherche floue). | P0 |
| F17 | **Synonymes** | « dev » trouve « développement », « vidéo » trouve « montage vidéo ». Les synonymes sont définis dans le référentiel. | P1 |
| F18 | **Recherche multi-talents** | « python + design » : n'affiche que les personnes qui ont les deux talents. | P1 |
| F19 | **Raccourci clavier** | `/` ou `Ctrl+K` ouvre la recherche depuis n'importe quelle page. | P1 |

---

## 4. Filtres

| # | Fonctionnalité | Ce qu'elle fait | Prio |
|---|---|---|---|
| F20 | **Filtre par domaine** | Un ou plusieurs domaines parmi les 6. | P0 |
| F21 | **Filtre par niveau minimum** | Exemple : « au moins Confirmé ». | P0 |
| F22 | **Filtre par disponibilité** | Disponible pour aider, cherche un projet, veut apprendre. | P0 |
| F23 | **Filtres secondaires** | Langue, ville ou « à distance », « a un talent caché ». | P1 |
| F24 | **Combinaison des filtres** | ET entre les catégories, OU à l'intérieur d'une même catégorie. Un compteur affiche le nombre de résultats en direct. | P0 |
| F25 | **Filtres dans l'URL** | La recherche et les filtres sont enregistrés dans l'adresse, ce qui permet de partager une sélection (« tous les graphistes disponibles »). | P1 |
| F26 | **Réinitialiser** | Un bouton supprime tous les filtres d'un coup. | P0 |

---

## 5. Constitution d'équipes

| # | Fonctionnalité | Ce qu'elle fait | Prio |
|---|---|---|---|
| F27 | **Générateur d'équipe** | L'utilisateur liste les talents dont il a besoin (« réalisation, montage, son, écriture »). L'application propose **le plus petit groupe de personnes qui couvre tous ces talents**, en privilégiant les personnes disponibles et les niveaux élevés (algorithme glouton). | P1 |
| F28 | **Talents non couverts** | Si personne n'a l'un des talents demandés, l'application le signale clairement. | P1 |
| F29 | **Remplacer un membre** | Dans l'équipe proposée, on peut écarter une personne : l'application propose la meilleure alternative. | P2 |
| F30 | **Sauvegarder et partager une équipe** | L'équipe reçoit un nom et une URL partageable. | P2 |

---

## 6. Vie de la communauté

| # | Fonctionnalité | Ce qu'elle fait | Prio |
|---|---|---|---|
| F31 | **Recommander un talent** | Un visiteur peut confirmer le talent de quelqu'un (« +1 » sur un talent). Une seule recommandation par personne et par talent. Le compteur s'affiche sur la fiche. | P2 |
| F32 | **Talents manquants** | L'application enregistre les recherches sans résultat et les besoins non couverts du générateur d'équipe, puis affiche le classement des talents recherchés que personne ne possède (« 14 personnes ont cherché la langue des signes »). | P2 |
| F33 | **Nouveaux inscrits en temps réel** | Quand quelqu'un s'inscrit, son profil apparaît immédiatement chez tous les visiteurs connectés, sans rechargement. | P2 |
| F34 | **Statistiques de la communauté** | Nombre de membres, talents les plus répandus, répartition par domaine et par niveau, évolution des inscriptions dans le temps. | P2 |
| F35 | **Historique** | Un curseur rejoue l'arrivée des membres jour après jour depuis la première inscription. | P2 |
| F36 | **Mode son** | Chaque profil peut être « écouté » (une note par domaine et par niveau). Désactivé par défaut. | P2 |

---

## 7. Sécurité, modération et vie privée

| # | Fonctionnalité | Ce qu'elle fait | Prio |
|---|---|---|---|
| F37 | **Filtre de contenu** | Refuse les mots interdits dans les pseudos, les bios et les talents. | P0 |
| F38 | **Signalement** | Un bouton « Signaler » sur chaque fiche. Au-delà de 3 signalements, le profil est masqué en attendant une vérification. | P1 |
| F39 | **Espace modérateur** | Accès protégé : liste des profils signalés avec les actions masquer, rétablir et supprimer. | P2 |
| F40 | **Anti-robots** | Limite du nombre d'inscriptions et de recommandations par adresse IP, plus un captcha invisible. | P1 |
| F41 | **Droit à l'effacement** | La suppression via le lien secret efface définitivement le profil et ses talents (RGPD). | P0 |
| F42 | **Page « Vos données »** | Explique quelles données sont collectées, pourquoi et comment les supprimer. | P1 |

---

## 8. Technique et accessibilité

| # | Fonctionnalité | Ce qu'elle fait | Prio |
|---|---|---|---|
| F43 | **Responsive** | Fonctionne sur ordinateur, tablette et mobile. Sur mobile, la vue liste est affichée par défaut. | P0 |
| F44 | **Accessibilité** | Navigation au clavier, compatibilité avec les lecteurs d'écran, contrastes AA, respect du réglage « réduire les animations ». | P0 |
| F45 | **Repli automatique** | Si l'appareil ne gère pas la 3D, ou si elle est trop lente, l'application bascule automatiquement sur la vue liste. | P1 |
| F46 | **Données de démonstration** | Un script charge 80 profils réalistes pour la démo. | P0 |
| F47 | **Export** | Les organisateurs peuvent exporter les profils publics en CSV. | P2 |

---

## Récapitulatif

| Priorité | Nombre | Contenu |
|---|---|---|
| **P0** | 22 | Inscription, talents, modification par lien secret, fiche, carte et liste, recherche, filtres, modération de base, accessibilité, données de démo |
| **P1** | 14 | Talent caché, profils similaires et complémentaires, synonymes, multi-talents, générateur d'équipe, signalement, anti-robots, repli automatique |
| **P2** | 11 | Image de partage, gestion d'équipe avancée, recommandations, talents manquants, temps réel, statistiques, historique, son, export, espace modérateur |

**Le minimum à livrer pour répondre au défi :** F1–F3, F5–F11, F15–F16, F20–F22, F24, F26, F37, F41, F43–F44, F46.
