# Word Fight Arena (v1 — Classroom & Quiz Edition)

Interactive split-screen vocabulary & lecture-slide fighting game in **Bahasa Indonesia** and **English**. Supports **2P Local Duel**, **1P vs AI Bot**, **PDF Slide Quiz Generation**, and **Lecturer Classroom Rooms** with live matchmaking and HP-based scoring.

**Live Demo:** `https://rik-maghi.github.io/game-v1-/` *(after enabling GitHub Pages)*

---

## Features

- **4 Game Modes**:
  - **2P Local & 1P vs AI Bot**: Practice vocabulary or uploaded PDF presentation slides together or solo.
  - **Lecturer (Host Room)**: Create a 5-character Room Code, upload PDF slides (Gemini API BYOK or offline keyword fallback), configure starting HP (`500–2000`), and add **0–5 AI Bots** with adjustable difficulty (`Chill`, `Normal`, `Fast`).
  - **Student (Join Room)**: Join with Room Code, fight classmates or room bots in real-time 1v1 duels, earn **1–10 points per win** based on remaining HP, and return to the waiting room with a **10-second anti-rematch cooldown**.
- **Bilingual Support (ID & EN)**:
  - Instant UI language switch (`Bahasa Indonesia` / `English`).
  - Quiz directions: `EN → ID`, `ID → EN`, or `Mixed`.
  - Multiple categories: Daily & School, Action Verbs, Adjectives & Feelings, Tech & Modern, or All.
- **Dynamic Combat Mechanics**:
  - **3-Phase Attack Animation**: Dash forward → Strike with hit-spark FX & damage popup → Return to stance.
  - **Speed & Accuracy Scaling**: Faster reactions (`< 1.2s` Blitz, `< 2.2s` Fast) and high accuracy boost damage and Mana gain.
  - **Mana & Ultimate System**: Fill the Mana bar (`0–100`) to trigger a golden aura and unleash a high-damage Ultimate attack (`DEVIL FIST!` / `DRAGON KICK!`).
- **Procedural Web Audio**: Synthesized hit, combo, ultimate, block, K.O., and victory sound effects with a mute toggle (no external audio files required).

## Controls

| Input | Player 1 (Left) | Player 2 (Right) |
| :--- | :--- | :--- |
| **Touch / Mouse** | Tap P1 answer cards | Tap P2 answer cards |
| **2-Choice Keys** | `A` / `S` | `K` / `L` |
| **4-Choice Keys** | `A` `S` `D` `F` | `J` `K` `L` `;` |

## Project Structure

```text
├── index.html      # Arena HUD, split-screen quiz deck, lobby & victory modals
├── styles.css      # Fighting-game theme, HP/Mana bars, dash-strike animations
├── game.js         # Combat engine, AI bot, speed/accuracy scaling, i18n
├── vocab.js        # Bilingual EN <-> ID vocabulary bank
├── audio.js        # Web Audio API procedural sound effects
└── assets/         # Pixel-art fighter sprite GIFs
```

## Run Locally

Serve the folder with any static HTTP server:

```bash
python -m http.server 8765
```

Then open `http://localhost:8765` in your browser.
