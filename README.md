# 🚀 Campush — L'IDEM Creative Arts School (Le Soler)

> *« Campush — La vie du campus en temps réel, à portée de push. »*  
> *« Commit to your campus. Push on the map. »*

**Campush** est une application web full-stack (PWA Mobile-First en Dark Mode **"Tactical Campus"**) dédiée au campus de **L'IDEM** au Soler (`50-52 & 35 Rue Pierre Semard, 66270 Le Soler`). Elle permet aux étudiants, au staff/BDE et aux agents de maintenance de géolocaliser en temps réel :
* 🔧 **Les Pannes & Alertes (`incident`)** : projecteur HS, matériel studio en panne, phares allumés sur le Parking Étudiant, avec vote communautaire (*"Booster le Push"*) et suivi de prise en charge.
* 🔍 **Les Objets Perdus & Trouvés (`lost_object`)** : déclarés à l'endroit exact où ils ont été trouvés.
* 🎉 **Les Événements du Campus (`event`)** : soirées BDE, tournois et annonces de l'administration.
* 📡 **Le Mode Radar (Opt-in RGPD)** : partage de position en direct entre étudiants via WebSockets, filtré par bâtiment et par étage.

---

## ⚡ Lancement en 1 seule commande (Tout-en-un sous Docker)

Toute l'application (**MongoDB 7**, **Mongo Express**, **Backend API + Socket.io**, **Auto-Seed des données de L'IDEM** et **Frontend React PWA**) est conteneurisée et démarre avec **une seule commande** :

```bash
docker compose up -d --build
```

> 💡 **Aucune autre commande n'est requise** : au premier démarrage, le conteneur `campush-server` détecte automatiquement que la base est vide et exécute tout seul le script `seed.js` (création des index `2dsphere`, des polygones du campus L'IDEM au Soler, des 4 bâtiments/zones, des comptes de démonstration et des Pushes d'exemple).
> *(Fonctionne même sans fichier `.env` grâce aux valeurs par défaut intégrées dans `docker-compose.yml`).*

### 🌐 Accès aux interfaces une fois lancé :
* **Application Campush (Frontend React PWA) :** [http://localhost:5173](http://localhost:5173)
* **API Backend & WebSockets :** [http://localhost:5000/api/health](http://localhost:5000/api/health)
* **Mongo Express (Visualisation de la BDD) :** [http://localhost:8081](http://localhost:8081) *(Identifiants : `admin` / `campush`)*

### Commandes Docker utiles :
* Voir les logs en direct : `docker compose logs -f`
* Réinitialiser complètement les données de démo : `docker compose exec server npm run seed`
* Arrêter l'application : `docker compose down`

---

## 🔑 Comptes de Démonstration (Accès 1-Clic sur l'écran de Login)

L'écran de connexion ([http://localhost:5173/login](http://localhost:5173/login)) intègre des **boutons de connexion rapide en 1 clic** pour tester immédiatement chacun des 4 rôles (mot de passe commun : `Password123!`) :

| Rôle RBAC | Email | Mot de passe | Permissions clés |
| :--- | :--- | :--- | :--- |
| **🎓 Étudiant (`user`)** | `etudiant@lidem.eu` | `Password123!` | Créer un Push (Panne / Objet), Booster un Push, Mode Radar, Chat |
| **🔧 Agent (`agent`)** | `agent@lidem.eu` | `Password123!` | Poste de contrôle maintenance, Prendre en charge / Résoudre les pannes |
| **🎉 Membre BDE (`bde`)** | `bde@lidem.eu` | `Password123!` | Publier des Events BDE officiels |
| **👑 Admin (`admin`)** | `admin@lidem.eu` | `Password123!` | Publier des Annonces Direction (notification globale) & modération |

---

## 🗺️ Zones Géofencées sur le Campus (Le Soler)

1. **Bâtiment Principal (50 Rue Pierre Semard)** : Comporte **3 niveaux** (`RDC`, `1er étage`, `2e étage`). Cliquer dessus ou s'y déplacer déverrouille automatiquement le **Sélecteur d'Étages (*Smart Switch*)**.
2. **Les Studios (52 Rue Pierre Semard)** : Niveau `RDC` (Plateaux & Studios).
3. **La Cafétéria (35 Rue Pierre Semard)** : Niveau `RDC` (En face, côté gare du Soler).
4. **Le Parking Étudiant (Rue Pierre Semard Ouest)** : Niveau `Extérieur` (Alertes véhicules).
