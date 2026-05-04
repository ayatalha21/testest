# ⚽ PlanèteFoot - Gestion de Complexe Sportif

Bienvenue sur le projet **PlanèteFoot**, une plateforme moderne et robuste conçue pour simplifier la gestion des complexes sportifs (Football, Padel, etc.). Elle offre une expérience fluide aux clients pour leurs réservations et un outil d'administration puissant pour les gestionnaires.

---

## 🏗️ Architecture Technique (Tech Stack)

Le projet repose sur une architecture moderne séparant le Frontend des services Backend (Express & FastAPI).

```mermaid
graph TD
    Root["⚽ PlanèteFoot Project"]
    
    Backend["💻 Back End"]
    Frontend["🎨 Front End"]
    
    BE_API["🔌 API"]
    BE_DB["🗄️ Database"]
    BE_Lang["📜 Language"]
    BE_FW["🏗️ Framework"]
    
    REST["REST API"]
    Mongo["MongoDB"]
    JS_BE["JavaScript (Node.js)"]
    Py_BE["Python"]
    Express["Express.js"]
    FastAPI["FastAPI"]
    
    FE_Lib["📚 Libraries"]
    FE_FW["🏗️ Framework"]
    FE_Lang["📜 Language"]
    
    Tailwind["Tailwind CSS"]
    Radix["Shadcn/UI (Radix)"]
    Motion["Framer Motion / GSAP"]
    React["React (Vite)"]
    TS["TypeScript"]
    HTML["HTML5 / CSS3"]

    Root --> Backend
    Root --> Frontend
    Backend --> BE_API
    Backend --> BE_DB
    Backend --> BE_Lang
    Backend --> BE_FW
    BE_API --> REST
    BE_DB --> Mongo
    BE_Lang --> JS_BE
    BE_Lang --> Py_BE
    BE_FW --> Express
    BE_FW --> FastAPI
    Frontend --> FE_Lib
    Frontend --> FE_FW
    Frontend --> FE_Lang
    FE_Lib --> Tailwind
    FE_Lib --> Radix
    FE_Lib --> Motion
    FE_FW --> React
    FE_Lang --> TS
    FE_Lang --> HTML
```

### 🛠️ Détails Techniques

| Composant | Technologies |
| :--- | :--- |
| **Frontend** | React (Vite), TypeScript, Tailwind CSS, Shadcn/UI, GSAP, Framer Motion |
| **Backend Node** | Express.js, MongoDB (Mongoose), JWT, Node-cron |
| **Backend Python** | FastAPI, PyMongo, Pydantic |
| **Base de données** | MongoDB (NoSQL) |
| **Outils** | Vitest (Tests), ESLint, PostCSS |

---

## ✨ Fonctionnalités Principales

### 👤 Interface Client
- **Réservation Intelligente** : Système de réservation de créneaux en temps réel pour le foot et le padel.
- **Gestion de Compte** : Inscription, connexion sécurisée et gestion du profil.
- **Historique** : Consultation et suivi des réservations passées et futures.
- **Notifications** : Confirmations par email automatiques.

### 🔐 Interface Administration
- **Dashboard Analytique** : Statistiques de fréquentation et indicateurs de chiffre d'affaires (jour/semaine/mois).
- **Gestion du Calendrier** : Vue hebdomadaire, blocage de créneaux et gestion des abonnements.
- **Gestion Clients** : Suivi des absences, blacklistage automatique et historique détaillé.
- **Configuration** : Paramétrage des tarifs, des terrains et des horaires d'ouverture.
- **Exports** : Exportation des données en format Excel (.xlsx).

---

## 🚀 Installation et Lancement

### 1. Pré-requis
- [Node.js](https://nodejs.org/) (v18+)
- [Python](https://www.python.org/) (v3.10+)
- [MongoDB](https://www.mongodb.com/) (Local ou Atlas)

### 2. Installation des dépendances

**Frontend :**
```bash
cd PlanetFoot
npm install
```

**Backend Express :**
```bash
cd PlanetFoot/express-backend
npm install
```

**Backend FastAPI :**
```bash
cd PlanetFoot/fastapi-backend
pip install -r requirements.txt
```

### 3. Lancement des services

**Lancer le Frontend (Vite) :**
```bash
cd PlanetFoot
npm run dev
```

**Lancer le Backend Node (Express) :**
```bash
cd PlanetFoot/express-backend
npm run dev
```

**Lancer le Backend Python (FastAPI) :**
```bash
cd PlanetFoot/fastapi-backend
uvicorn main:app --reload
```

---

## 📂 Structure du Projet

- `/src` : Code source du Frontend React.
- `/express-backend` : Serveur principal Node.js (Gestion des réservations, Auth).
- `/fastapi-backend` : Services Python (Calculs complexes, exports).
- `/public` : Assets statiques.

---
*Développé avec ❤️ pour PlanèteFoot.*
