# Sacler-x-Flow (दवाई बोलती है / Dawai Bolti Hai)

A Hindi voice-first medicine companion for elderly patients in India (60–80) and their families: remind → confirm → escalate.

## Run locally
```bash
npm install
npm run dev
```
Or with Docker:
```bash
docker compose up --build
```
Open `http://localhost:3000` (Docker) or `http://localhost:5173` (Vite) in **Google Chrome**.

## Notes & Limitations
- **Browser:** Use Chrome (`SpeechRecognition` `hi-IN` requires Chrome and internet; `speechSynthesis` uses the device's Hindi voice).
- **No keys / no backend:** All data is stored locally in `localStorage` (`dbh:v1`).
- **Simulated:** Fast-forward clock, noise injection, and family alerts are simulated in the browser.
- **Medical disclaimer:** This app supports a doctor and does not replace one.
