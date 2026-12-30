# SunuRDV - Plateforme SaaS de Prise de Rendez-vous Médicaux (Sénégal)

Plateforme SaaS multi-tenant conçue pour les cabinets médicaux, cliniques et centres de santé au Sénégal avec gestion des acomptes (Wave, Orange Money), vérification OTP téléphonique (+221), rappels WhatsApp/SMS, file d'attente guichet et DMP praticien.

---

## 📋 Prérequis

Avant de commencer, assurez-vous d'avoir installé sur votre machine :

- **Node.js** : version **18.x** ou supérieure (version **20.x LTS** recommandée)
  - Téléchargement : [nodejs.org](https://nodejs.org/)
  - Vérification : `node -v`
- **npm** (inclus avec Node.js) ou **pnpm** / **yarn** / **bun**
  - Vérification : `npm -v`
- **Git** pour cloner le projet : `git --version`

---

## 🚀 Guide de démarrage rapide

### 1. Cloner le projet sur votre PC
Ouvrez votre terminal (PowerShell, Git Bash, Command Prompt ou Terminal macOS/Linux) :

```bash
git clone <URL_DE_VOTRE_DEPOT_GIT>
cd <NOM_DU_DOSSIER>
```

### 2. Installer les dépendances
Exécutez la commande suivante pour télécharger et installer tous les packages nécessaires :

```bash
npm install
```

*(Si vous aviez déjà cloné le projet avant ce correctif, faites d'abord un `git pull` pour récupérer le `package.json` corrigé sans le conflit `esbuild`, ou lancez `npm install --legacy-peer-deps`).*
*(Si vous utilisez `pnpm` ou `bun` : `pnpm install` ou `bun install`)*

### 3. Configurer les variables d'environnement (optionnel)
Copiez le modèle de configuration :

```bash
# Sur Linux / macOS / Git Bash :
cp .env.example .env

# Sur Windows (PowerShell) :
copy .env.example .env
```

*(Les fonctionnalités de démonstration, simulation Wave/Orange Money, router d'espaces et recherche globale fonctionnent immédiatement en local sans configuration obligatoire).*

### 4. Lancer le serveur de développement
Démarrez l'application en mode développement :

```bash
npm run dev
```

Une fois le serveur démarré, ouvrez votre navigateur web à l'adresse :
👉 **http://localhost:3000**

---

## 🛠️ Commandes disponibles

| Commande | Action |
| :--- | :--- |
| `npm run dev` | Lance le serveur de développement local sur le port 3000 |
| `npm run build` | Compile l'application pour la production dans le dossier `/dist` |
| `npm run preview` | Prévisualise en local le build de production généré |
| `npm run lint` | Lance le compilateur TypeScript (`tsc --noEmit`) pour vérifier les types |

---

## 🏛️ Structure des espaces & navigation

L'application intègre 5 espaces distincts accessibles via la barre supérieure :

1. **Portail Patient Public** (`/e/{slug}`) :
   - Sélection du motif de consultation et du médecin
   - Choix du créneau horaire (fuseau Dakar GMT+0)
   - Numéro sénégalais +221 avec validation OTP
   - Paiement sécurisé d'acompte par Wave ou Orange Money
   - Billet de confirmation numérique téléchargeable

2. **Espace Réceptionniste & Guichet** (`/e/{slug}/reception`) :
   - **Barre de recherche globale instantanée** (filtrage direct par nom, prénom ou n° téléphone)
   - File d'attente salle d'attente (Gestion des statuts : Arrivé, En consultation, Terminé)
   - Pointage des paiements physiques et acomptes mobiles
   - Relances manuelles & automatiques WhatsApp

3. **Espace Médecin & Praticien** (`/e/{slug}/praticien`) :
   - Agenda des consultations du jour
   - Dossier Médical Partagé (DMP) avec saisie des observations cliniques
   - Éditeur et archivage d'ordonnances médicales
   - Gestion des actes et tarifs du praticien

4. **Espace Direction & Administration Cabinet** (`/e/{slug}/admin`) :
   - Gestion des praticiens et des actes médicaux
   - Configuration des acomptes (Wave / Orange Money)
   - Journalisation et audit des requêtes (`LoggingMiddleware`)
   - Modèles de messages automatiques WhatsApp & SMS
   - Export comptable du registre des consultations en CSV

5. **Espace SuperAdmin SaaS** (`/superadmin`) :
   - Supervision multi-tenant de toutes les cliniques partenaires
   - Monitoring des abonnements SaaS en FCFA
   - Gestion des quotas de messages et infrastructure

---

## 🎨 Technologies utilisées

- **Framework** : React 19 + TypeScript
- **Bundler & Dev Server** : Vite
- **Styling** : Tailwind CSS v4 (typographies optimisées *Inter* et *JetBrains Mono*)
- **Animations** : Motion
- **Icônes** : Lucide React
