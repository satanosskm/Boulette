[https://boulette-beta.netlify.app/](https://bouletteap.netlify.app/)
 
# 🗑️ Boulette

> **50 meters to glory. One paper ball at a time.**

A browser-based skill game where you throw a crumpled paper ball into a trash can from increasing distances. Features a full rogue-lite Solo Mode and native integration with the [Archipelago](https://archipelago.gg) multiworld randomizer.

---

## 🎮 How to Play

Two gauges control your throw:
- **Strength** (vertical gauge) — stop it in the green zone to control your power
- **Precision** (horizontal gauge) — stop it in the green zone to aim true

Hit **both** green zones → 🎯 Success! Miss either → 💨 Miss.

**Controls:**
- `Space` or click anywhere in the game area to lock each gauge
- `Enter` in the Archipelago fields to connect

Difficulty increases with distance. The further you go, the faster the gauges move and the smaller the green zones.

---

## 🕹️ Game Modes

### 🟡 Solo Mode (Rogue-lite)
A full 49-slot item pool is generated the moment you click **Solo Mode**. The pool respects:
- **60% success-rate guarantee** per level (`canPassLevel` logic)
- **1 Checkpoint guaranteed per 10-level zone** (levels 1–10, 11–20, 21–30, 31–40)

Items are received one per level cleared. Already-found items play a different sound and grant no duplicate reward. Progress is saved in `localStorage` — on refresh, you resume from your last active Checkpoint with your full inventory intact.

### 🌐 Archipelago Mode
Full integration with the [Archipelago](https://archipelago.gg) multiworld randomizer:
- Connect to any Archipelago server with your host, slot name, and optional password
- Clearing a level checks the corresponding location (IDs `8000001`–`8000050`)
- Items from other games in the multiworld arrive in your inventory
- 100% server-driven — **no localStorage** is used for game state in this mode
- Auto-reconnects after disconnection

---

## 📦 Items

| Item | Effect |
|------|--------|
| 🟡 Strength Training | Slows the strength gauge (up to ×6) |
| 🔴 Precision Training | Slows the precision gauge (up to ×6) |
| 🔵 Low Gravity | Enlarges the strength green zone (up to ×6) |
| 👁️ Lynx Eye | Enlarges the precision green zone (up to ×6) |
| 🍀 Luck | Chance to succeed even in the yellow zone (up to ×6) |
| 🏴 Checkpoint | Saves your progress every 10 levels (up to ×4) |
| ⚪ Paper Scrap | Filler — no effect |

---

## 🔊 Sound Effects

| Sound | When |
|-------|------|
| `item.wav` | First time clearing a level (new item found) |
| `level.wav` | Clearing an already-completed level |
| `miss.wav` | Missing a throw |
| `gameover.wav` | Running out of balls (game over) |

---

## 🚀 Running Locally

```bash
# Install dependencies
cd client
npm install

# Start local server (or just open index.html directly in a browser)
```

Or simply play online here : [https://boulette-beta.netlify.app/](https://bouletteap.netlify.app/)

The game works as a **pure static site** — no backend required.

---

## 🌍 Archipelago Setup

1. Place the `world/Boulette.apworld` file in your Archipelago `worlds/` folder
2. Generate a multiworld including `Boulette`
3. Launch the game, click **Archipelago** mode, enter your server details and connect

The APWorld is located in `world/Boulette/` (source) and `world/Boulette.apworld` (compiled).

---

## 📄 License

MIT — free to use, modify, and distribute.

---
---

# 🗑️ Boulette (Français)

> **50 mètres vers la gloire. Une boulette de papier à la fois.**

Un jeu de skill dans le navigateur où tu dois lancer une boulette de papier froissé dans une corbeille depuis des distances croissantes. Il propose un mode Solo rogue-lite complet et une intégration native avec le randomiseur multiworld [Archipelago](https://archipelago.gg).

---

## 🎮 Comment jouer

Deux jauges contrôlent ton lancer :
- **Force** (jauge verticale) — arrête-la dans la zone verte pour maîtriser la puissance
- **Précision** (jauge horizontale) — arrête-la dans la zone verte pour viser juste

Les deux zones vertes touchées → 🎯 Réussi ! L'une manquée → 💨 Raté.

**Contrôles :**
- `Espace` ou clic n'importe où dans la zone de jeu pour bloquer chaque jauge
- `Entrée` dans les champs Archipelago pour se connecter

La difficulté augmente avec la distance. Plus tu avances, plus les jauges s'accélèrent et les zones vertes rétrécissent.

---

## 🕹️ Modes de jeu

### 🟡 Mode Solo (Rogue-lite)
Un pool de 49 items est généré au moment où tu cliques sur **Solo Mode**. Le pool respecte :
- **60% de chances de réussite garantis** par niveau (logique `canPassLevel`)
- **1 Checkpoint garanti par tranche de 10 niveaux** (niveaux 1–10, 11–20, 21–30, 31–40)

Un item est reçu à chaque niveau franchi. Les niveaux déjà réussis jouent un son différent et ne donnent pas de doublon. La progression est sauvegardée en `localStorage` — au rafraîchissement, tu reprends depuis ton dernier Checkpoint actif avec tout ton inventaire.

### 🌐 Mode Archipelago
Intégration complète avec le randomiseur multiworld [Archipelago](https://archipelago.gg) :
- Connexion à n'importe quel serveur Archipelago (host, slot, mot de passe optionnel)
- Chaque niveau franchi valide une location (IDs `8000001`–`8000050`)
- Les items d'autres jeux du multiworld arrivent dans ton inventaire
- 100% piloté par le serveur — **aucun localStorage** n'est utilisé pour l'état du jeu dans ce mode
- Reconnexion automatique après déconnexion

---

## 📦 Items

| Item | Effet |
|------|-------|
| 🟡 Strength Training | Ralentit la jauge de force (jusqu'à ×6) |
| 🔴 Precision Training | Ralentit la jauge de précision (jusqu'à ×6) |
| 🔵 Low Gravity | Agrandit la zone verte de force (jusqu'à ×6) |
| 👁️ Lynx Eye | Agrandit la zone verte de précision (jusqu'à ×6) |
| 🍀 Luck | Chance de réussir même dans la zone jaune (jusqu'à ×6) |
| 🏴 Checkpoint | Sauvegarde la progression tous les 10 niveaux (jusqu'à ×4) |
| ⚪ Paper Scrap | Remplissage — aucun effet |

---

## 🔊 Effets sonores

| Son | Quand |
|-----|-------|
| `item.wav` | Première fois qu'on passe un niveau (nouvel item trouvé) |
| `level.wav` | Passage d'un niveau déjà complété |
| `miss.wav` | Lancer raté |
| `gameover.wav` | Plus de balles (game over) |

---

## 🚀 Lancer en local

```bash
# Installer les dépendances
cd client
npm install

# Démarrer (ou ouvrir index.html directement dans le navigateur)
```

Ou jouer en ligne ici : [https://boulette-beta.netlify.app/](https://bouletteap.netlify.app/)

Le jeu fonctionne comme un **site statique pur** — aucun backend requis.

---

## 🌍 Configuration Archipelago

1. Placer le fichier `world/Boulette.apworld` dans le dossier `worlds/` d'Archipelago
2. Générer un multiworld incluant `Boulette`
3. Lancer le jeu, cliquer sur le mode **Archipelago**, saisir les infos du serveur et se connecter

L'APWorld se trouve dans `world/Boulette/` (sources) et `world/Boulette.apworld` (compilé).

---

## 📄 Licence

MIT — libre d'utilisation, de modification et de distribution.
