# 🚀 Campush — L'IDEM Creative Arts School (Le Soler)

> *« Commit to your campus. Push on the map. »*  
> *« La vie du campus en temps réel, à portée de push. »*

**Campush** (sujet d'exercice **RepairMap**) est une Progressive Web App (PWA) Mobile-First full-stack en Dark Mode **"Tactical Campus"**, conçue sur mesure pour le campus de **L'IDEM Creative Arts School** à Le Soler (`50-52 & 35 Rue Pierre Semard, 66270 Le Soler`).

L'application transforme la maintenance technique et la vie étudiante en une expérience interactive en temps réel grâce à la puissance des requêtes géospatiales de MongoDB.

---

## 📋 Sommaire
1. [Présentation & Concept](#-1-présentation--concept)
2. [Lancement rapide en 1 commande](#-2-lancement-en-1-commande-tout-en-un-docker)
3. [Guide d'installation PWA sur Smartphone (iOS & Android)](#-3-guide-dinstallation-pwa-sur-smartphone)
4. [Comptes de Démonstration (Accès Rapide 1-Clic)](#-4-comptes-de-démonstration-accès-rapide)
5. [Architecture Technique & Modélisation Géospatiale](#-5-architecture-technique--modélisation-géospatiale)
6. [Exécution des Tests Métier Automatisés](#-6-exécution-des-tests-métier-automatisés)
7. [Documentation Complète de Conception](#-7-documentation-complète-de-conception)

---

## 🎯 1. Présentation & Concept

Dans une école d'arts créatifs et du numérique (Design, Animation 2D/3D, Jeu Vidéo, Audiovisuel), le matériel doit fonctionner en continu. **Campush** permet à chaque membre du campus de participer activement à la vie de l'école :

* 🔧 **Signaler une panne (`incident`)** : prise de photo directe, titre, description, étage précis et coordonnées GPS.
* 🔥 **Système de "Boost" communautaire** : les étudiants votent sur une panne déjà signalée pour remonter son niveau d'urgence.
* 🛠️ **Qualification & suivi par les Agents de Maintenance** : tableau de bord dédié avec tri par nombre de boosts, prise en charge (`en_cours` avec assignation de l'agent) et validation de la réparation (`resolu`).
* 🔍 **Objets trouvés / perdus (`lost_object`)** : signalement avec photo, description et indication du statut (gardé sur soi ou déposé à l'accueil).
* 🎉 **Événements BDE (`event`)** : tournois, soirées et activités publiées sur la carte par les membres du BDE.
* 📢 **Diffusions officielles Direction (`admin_announcement`)** : annonces importantes envoyées instantanément dans les alertes de tout le campus.
* 📡 **Mode Radar (Opt-in RGPD)** : partage de position en direct entre étudiants connectés, filtré par bâtiment et par niveau.
* 💬 **Messagerie Campus intégrée** : chat temps réel entre utilisateurs et notifications ciblées.

---

## ⚡ 2. Lancement en 1 commande (Tout-en-un Docker)

L'intégralité de la stack (**MongoDB 7**, **Mongo Express**, **API Node.js/Express + Socket.io**, **Auto-Seed des données L'IDEM** et **Frontend React Vite PWA**) démarre en une seule ligne :

```bash
docker compose up -d --build
```

> 💡 **Aucune configuration manuelle requise** : au premier lancement, `campush-server` initialise automatiquement la base MongoDB avec les polygones officiels du campus L'IDEM, les bâtiments, les étages, les comptes de test et des signalements réels avec boosts.

### 🌐 Adresses des services :
* **Application Web / PWA (Frontend React) :** [http://localhost:5173](http://localhost:5173)
* **API REST & WebSockets (Backend) :** [http://localhost:5000/api/health](http://localhost:5000/api/health)
* **Mongo Express (Visualisation BDD) :** [http://localhost:8081](http://localhost:8081) *(Identifiants : `admin` / `campush`)*

### 🛠️ Commandes utiles :
* Suivre les logs en direct : `docker compose logs -f`
* Réinitialiser les données de démo : `docker compose exec server npm run seed`
* Arrêter la stack : `docker compose down`

---

## 📱 3. Guide d'installation PWA sur Smartphone

Campush est une **Progressive Web App (PWA)** certifiée, conçue pour être installée directement sur l'écran d'accueil comme une application native sans passer par les stores d'applications.

### Accéder à l'application depuis un téléphone :
* **Cas 1 : Téléphone et PC connectés au même réseau Wi-Fi :**
  Ouvrez simplement votre navigateur mobile et tapez l'adresse IP locale de votre machine (ex: `http://192.168.1.XX:5173`).
* **Cas 2 : Téléphone en 4G/5G ou Wi-Fi différent du PC (Accès distant par Tunnel HTTPS) :**
  Si le téléphone et le PC ne partagent pas le même réseau, un tunnel sécurisé HTTPS Cloudflare est déjà intégré dans le `docker-compose.yml` (`campush-tunnel`).

  Pour afficher immédiatement le lien public sécurisé actif pour votre smartphone, lancez cette commande sur le PC :
  ```bash
  docker logs campush-tunnel 2>&1 | grep -i "trycloudflare.com"
  ```
  *(Exemple de résultat : `https://funk-external-leo-lowest.trycloudflare.com`)*.
  Il vous suffit d'ouvrir ce lien dans le navigateur de votre smartphone !

  > 💡 **Astuce en cas de redémarrage de la machine :**
  > À chaque redémarrage de Docker, une nouvelle URL sécurisée est créée. Si votre téléphone affiche *« Impossible de se connecter au site »*, relancez simplement la commande ci-dessus pour récupérer la nouvelle adresse active et mettre à jour votre raccourci.

---

### 🍏 Sur iPhone / iPad (iOS & Safari)
> ⚠️ **Important sur iOS** : l'installation d'une PWA doit impérativement être effectuée via le navigateur **Safari**.

1. Ouvrez **Safari** et accédez à l'adresse de Campush.
2. Appuyez sur le bouton **Partager** (l'icône carrée avec une flèche vers le haut $\uparrow$ en bas au centre de l'écran).
3. Faites défiler le menu vers le bas et touchez **« Sur l'écran d'accueil »** (ou *« Add to Home Screen »*).
4. Confirmez le nom **Campush** puis appuyez sur **Ajouter** en haut à droite.
5. L'icône de l'application apparaît sur votre écran d'accueil : lancez-la pour profiter de l'expérience plein écran (sans barre d'adresse navigateur) avec retour haptique et sons d'alertes.

---

### 🤖 Sur Smartphone Android (Google Chrome)
1. Ouvrez **Google Chrome** et accédez à l'adresse de Campush.
2. Une bannière en bas d'écran vous propose généralement : **« Ajouter Campush à l'écran d'accueil »**.
3. Si la bannière n'apparaît pas :
   * Appuyez sur les **trois points verticaux (⋮)** en haut à droite de Chrome.
   * Sélectionnez **« Installer l'application »** (ou *« Ajouter à l'écran d'accueil »*).
4. Appuyez sur **Installer**.
5. L'icône Campush est installée parmi vos applications Android avec support des vibrations tactiles et de l'appareil photo direct (`capture="environment"`).

---

## 🔑 4. Comptes de Démonstration (Accès Rapide)

L'écran de connexion ([http://localhost:5173/login](http://localhost:5173/login)) intègre des **boutons d'accès rapide 1-clic** qui remplissent automatiquement les identifiants pour tester immédiatement chaque rôle (mot de passe commun : `Password123!`) :

| Rôle RBAC | Email de test | Rôle dans l'application | Permissions & Capacités clés |
| :--- | :--- | :--- | :--- |
| **🎓 Étudiant** | `etudiant@lidem.eu` | `user` | • Signaler une panne ou un objet trouvé sur le campus<br>• Voter pour remonter l'urgence d'une panne (*Booster*)<br>• Activer le Radar pour voir ses camarades<br>• Chat privé & favoris<br>• Voit les pannes à proximité immédiate (< 45 m) |
| **🛠️ Maintenance** | `agent@lidem.eu` | `agent` | • Accès au Poste Technique (**Tech**)<br>• Vue globale de **toutes** les pannes du campus<br>• Prise en charge (`en_cours`) et assignation de l'agent<br>• Clôture des réparations (`resolu`) |
| **🎉 Membre BDE** | `bde@lidem.eu` | `bde` | • Toutes les fonctionnalités étudiantes<br>• Publication d'événements officiels BDE sur la carte<br>• Bouton **BDE** pour diffuser des notifications globales aux étudiants |
| **👑 Administration** | `admin@lidem.eu` | `admin` | • Supervision complète & modération<br>• Gestion des rôles utilisateurs (promotion BDE)<br>• Publication d'Annonces Direction sur la carte<br>• Diffusion de notifications prioritaires instantanées |

> 🔒 **Attribution automatique à l'inscription** : toute inscription via une adresse en `@lidem.school` reçoit automatiquement le rôle `user`, `@lidem.eu` reçoit le rôle `admin`, et toute adresse externe sans `@lidem` reçoit le rôle `agent`. Les membres du BDE sont passés en rôle `bde` par l'administration.

---

## 🏛️ 5. Architecture Technique & Modélisation Géospatiale

### Stack technologique
* **Frontend :** React 18, Vite, Tailwind CSS, Lucide Icons, Leaflet / React-Leaflet, Turf.js (calculs géométriques côté client).
* **Backend :** Node.js, Express, Socket.io (WebSockets temps réel), Multer (upload photos), JWT & Bcrypt (sécurité).
* **Base de données :** MongoDB 7 avec Mongoose 8.

```
Campush/
├── client/                     # Application Frontend React (Vite PWA)
│   ├── src/
│   │   ├── components/         # MapView, FilterChips, FloorSelector, Navbar, ChatDrawer, SettingsSheet
│   │   ├── pages/              # CampusMap, Login, Register, MyReports, AgentDashboard
│   │   └── utils/              # campusGeo.js (calculs géodésiques, retours haptiques)
├── server/                     # Backend API Node.js & Socket.io
│   ├── seeds/                  # seed.js (initialisation données géospatiales & utilisateurs L'IDEM)
│   ├── tests/                  # businessRules.test.js (suite de tests Jest / Supertest)
│   └── src/
│       ├── controllers/        # signalment, auth, chat, user, map
│       ├── models/             # Signalment, User, Building, Map, notifs, Conversation, Message
│       └── utils/              # geofencing.js (validation géofencing & localisation automatique)
└── docker-compose.yml          # Orchestration complète de la stack
```

---

### Modélisation Géospatiale MongoDB (`2dsphere`)
Les coordonnées sont stockées au format strict GeoJSON `[Longitude, Latitude]`.

1. **Indexation `2dsphere` :**
   * `Signalment.position` : index `2dsphere` sur chaque Push.
   * `Building.polygon` : index `2dsphere` sur le contour exact de chaque bâtiment.
   * `Map.cartography` : index `2dsphere` sur le périmètre extérieur du campus.
   * `User.currentPosition` : index `2dsphere` pour la localisation des étudiants en Mode Radar.

2. **Requêtes géospatiales utilisées :**
   * **`$near` (Recherche par proximité) :** l'endpoint `GET /api/signalements/nearby?lng=...&lat=...&maxDistance=...` interroge MongoDB pour trier les pannes du point le plus proche au plus lointain dans un rayon défini en mètres.
   * **`$geoIntersects` (Détection de zone & Géofencing) :** lors de la création d'un signalement, MongoDB vérifie en amont si le point se situe dans le polygone officiel du campus et identifie automatiquement dans quel bâtiment il se trouve.

3. **Les 4 Zones Géofencées (L'IDEM Le Soler) :**
   * **Bâtiment Principal** (Bleu `#3B82F6`) : 3 niveaux (`RDC`, `1er étage`, `2e étage`). Sélection automatique de l'étage lors du clic ou du déplacement.
   * **Studios** (Violet `#A855F7`) : Plateaux de tournage, régies et studios son.
   * **Cafétéria** (Cyan `#06B6D4`) : Espace restauration et détente (en face de la gare).
   * **Parking Étudiant** (Ambre `#F59E0B`) : Zone extérieure de stationnement (alertes véhicules).
   * **Hors-Zone** (Rouge `#E11D48`) : Tout point hors périmètre est refusé par l'API avec code `400`.

---

## 🧪 6. Exécution des Tests Métier Automatisés

Une suite complète de tests unitaires et d'intégration (**Jest** + **Supertest**) valide les règles métier fondamentales du projet :

### Lancer les tests :
Exécutez simplement la commande suivante à la racine du projet :

```bash
docker exec -it campush-server npm test
```

### Résultat attendu :
```text
PASS tests/businessRules.test.js
  Règles Métier — RepairMap / Campush
    1. Authentification & Attribution des Rôles par Domaine
      ✓ Attribue le rôle "user" pour une adresse @lidem.school (212 ms)
      ✓ Attribue le rôle "admin" pour une adresse @lidem.eu (107 ms)
      ✓ Attribue le rôle "agent" pour un prestataire externe (sans @lidem) (114 ms)
    2. Géofencing & Création de Signalement
      ✓ Refuse un signalement situé en dehors du périmètre du campus (Hors-Zone) (34 ms)
      ✓ Accepte un signalement dans l'enceinte du campus L'IDEM Le Soler (58 ms)
    3. Requêtes Géospatiales MongoDB ($near)
      ✓ Retourne les signalements triés par proximité via GET /api/signalements/nearby (41 ms)
    4. Contrôle d'Accès & Workflow des Pannes (Agent / Admin)
      ✓ Refuse la prise en charge ou résolution d'une panne par un simple étudiant (403) (33 ms)
      ✓ Autorise un Agent de maintenance à passer la panne "en_cours" et s'y assigner (200) (58 ms)
      ✓ Autorise un Agent à marquer la panne comme "resolu" (200) (42 ms)

Test Suites: 1 passed, 1 total
Tests:       9 passed, 9 total
Snapshots:   0 total
Time:        1.791 s
Ran all test suites.
```

---

## 📚 7. Documentation Complète de Conception

Pour une analyse détaillée des choix d'architecture et des schémas de données, consultez les dossiers de spécification inclus dans le dépôt :
* 📄 [`Conception/architecture_des_fichiers_et_de_la_base_de_donn_es.md`](Conception/architecture_des_fichiers_et_de_la_base_de_donn_es.md) : Modèles Mongoose, index géospatiaux et schémas relationnels.
* 📄 [`Conception/polygones_geofencing_et_zones_campus.md`](Conception/polygones_geofencing_et_zones_campus.md) : Coordonnées GPS réelles des 4 zones du campus Le Soler.
* 📄 [`Conception/logique_de_cartographie_et_ux_g_ospatiale.md`](Conception/logique_de_cartographie_et_ux_g_ospatiale.md) : Gestion du Smart Switch d'étage, Leaflet et Turf.js.
* 📄 [`Conception/design_system_et_guide_pwa_de_campush.md`](Conception/design_system_et_guide_pwa_de_campush.md) : Charte graphique *Tactical Campus*, Dark Mode et retour haptique.
* 📄 [`Conception/synth_se_et_guide_du_projet_repairmap.md`](Conception/synth_se_et_guide_du_projet_repairmap.md) : Grille d'évaluation et correspondance avec les exigences de l'exercice.
