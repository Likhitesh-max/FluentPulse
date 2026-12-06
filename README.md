# FluentPulse AI — Spoken English Practice Assistant

An interactive, voice-first **AI Spoken English Practice Assistant** built with **React + TypeScript + Tailwind CSS**, **Node.js + Express**, **Groq AI (`openai/gpt-oss-20b` + `whisper-large-v3-turbo`)**, **Google Gemini** (backup), and **Fish Audio TTS (`s2.1-pro-free`)**.

---

## How to Use the Platform (User Guide)

1. **Sign Up / Sign In (or Guest Mode)**
   - On the front screen, create a free account (it redirects smoothly to **Sign In** after registration) or click **Continue as Guest Learner**.
   - Use the **eye icon** on the password field to toggle password visibility.
2. **Choose Target Proficiency (`1. Target Proficiency`)**
   - **Beginner (`A1–A2`)**: Short, simple 6–10 word sentences and **slow AI voice pacing (`0.80x–0.82x`)**.
   - **Intermediate (`B1–B2`)**: Everyday conversational sentences and **steady pacing (`0.95x–0.96x`)**.
   - **Advanced (`C1–C2`)**: Rich idioms, nuance, and **native fluency pacing (`1.08x`)**.
   - *Each proficiency level filters the Voice Dropdown to show only speed-matched voices for that level.*
3. **Pick a Practice Scenario (`2. Choose a Practice Scenario`)**
   - Choose from **Daily Small Talk**, **Tech & General Job Interview**, **Travel & Hotel Check-in**, **IELTS / TOEFL Speaking**, **Team Standup & Presentation**, or **Free Topic Conversation** (with custom topic input).
4. **Voice Studio (100% Voice-First Practice)**
   - The AI greets you personally (`"Hey {YourName}, Good Morning/Afternoon/Evening!"`).
   - Select and **Preview** your level-matched AI voice in the top-right dropdown of the Voice Studio card.
   - Click **Speak**, take your time speaking into your microphone (the **3D Siri-Wave Glass Orb** scales and ripples to your voice), then click **Stop & Send**.
   - The AI waits until you finish, transcribes your speech via **Groq Whisper**, thinks of a level-appropriate reply, and speaks back through **Fish Audio** while animating the glass orb in real time.
   - Stuck on what to say? Click **Hint** for 2–3 natural spoken response ideas.
5. **Session Coaching Report & PDF Download**
   - After speaking at least once, click **End & Analyze** to get your structured AI Coaching Report:
     - **Overall Score**, **Grammar**, **Vocabulary**, and **Fluency** scores (0–100).
     - **Grammar & Phrasing Corrections** with explanations.
     - **Natural Phrase Upgrades** with one-click **Save Phrase** to your vocabulary bank.
     - **Next Practice Steps** and a **Download PDF Report** button to print or save your session report as a PDF.
6. **Progress & My Vocab**
   - Track your **Daily Streak**, **Total Practice Minutes**, **Average Score**, **Recent Sessions**, and **Saved Vocabulary Phrases** from the floating pill navbar.

---

## Feature Summary

| Feature | Purpose & Benefit |
|---|---|
| **3D Siri-Wave Glass Orb** | Hardware-accelerated HTML5 `<canvas>` visualizer that scales & ripples to real-time mic and AI audio frequencies. |
| **Proficiency-Locked Voices** | Ensures Beginner learners always hear slow, clear speech (`0.80x–0.82x`), scaling up to `1.08x` for Advanced learners. |
| **Groq Whisper STT (`/api/voice/stt`)** | Eliminates browser `SpeechRecognition` network errors and supports all modern browsers cleanly. |
| **Fish Audio TTS (`/api/voice/tts`)** | Natural AI voice output using the free `s2.1-pro-free` model with automatic browser speech fallback. |
| **Groq / Gemini Coaching (`/api/coach/*`)** | Ultra-fast conversational replies, on-demand hints, and structured JSON grammar/fluency analysis. |
| **PDF Report Export** | One-click **Download PDF Report** button generates a clean printable report card for every session. |
| **Auth Gate & Profile Menu** | Front-door Sign In / Sign Up flow with Profile, Settings, and Logout dropdown in the frosted pill navbar. |

---

## Quick Start on Windows (One-Click `.bat`)

Double-click **`start-fluentpulse.bat`** in the project folder. It will:
1. Check for Node.js (`v20+`).
2. Automatically install `root`, `server`, and `client` dependencies if missing.
3. Create `server/.env` from `server/.env.example` if not present.
4. Start both backend (`http://localhost:3001`) and frontend (`http://localhost:5173`) and open the app in your browser.

> **Database Note**: No local SQL database installation is required. User accounts, session history, streaks, and saved vocabulary currently use a zero-setup browser storage template (`localStorage`), ready to be connected to an online database (such as Supabase or PostgreSQL) whenever you choose.

---

## Deploying to GitHub & Render (Live Hosted Link)

This repository includes **`render.yaml`** and production static serving in `server/src/app.ts` so the entire full-stack app deploys as **one free Render Web Service**:

1. **Push to GitHub**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: FluentPulse AI Spoken English Assistant"
   git branch -M main
   git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
   git push -u origin main
   ```
   *(`.gitignore` already excludes `server/.env` and `node_modules/` so your API keys stay private.)*

2. **Deploy on Render**:
   - Go to [dashboard.render.com](https://dashboard.render.com) -> **New +** -> **Blueprint** (or **Web Service**).
   - Connect your GitHub repository. Render will automatically read `render.yaml`:
     - **Build Command**: `npm run render-build`
     - **Start Command**: `npm start`
   - Add your environment variables in Render's **Environment** tab:
     - `GROQ_API_KEY`
     - `GEMINI_API_KEY`
     - `FISH_AUDIO_API_KEY`
     - `FISH_AUDIO_MODEL=s2.1-pro-free`
     - `AI_PROVIDER=groq`
   - Click **Deploy** — Render will give you a public `https://fluentpulse-spoken-english-ai.onrender.com` link anyone can open!
