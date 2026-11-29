# Sacler-x-Flow (दवाई बोलती है / Dawai Bolti Hai)

A Hindi voice-first medicine companion for elderly patients in India (60–80) and their families: **remind → confirm → escalate**.

Family adds medicines once by speaking in Hindi. At the right time the app reminds the patient in Hindi, the patient replies by voice ("Le li" / "Nahi li"), and if there is no reply in 30 minutes the family gets an alert. The patient can ask anytime, "Ye goli kis liye hai?" and the app explains in simple Hindi.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

Or with Docker (one command):

```bash
docker compose up --build
# open http://localhost:3000
```

Open in **Google Chrome**. `SpeechRecognition` (`hi-IN`) needs Chrome and internet; `speechSynthesis` uses the device's Hindi voice.

## Environment variables / API keys

**None required.** The app uses the browser's built-in Web Speech API (free, no key) and stores all data locally in `localStorage` (`dbh:v1`). It starts with no `.env` file. `.env.example` exists only to document that nothing is needed.

## The 3 flows (try them by voice)

1. **Setup (family view → "दवाई जोड़ें"):** tap the mic and say, e.g. "Subah 8 baje BP ki ek goli, raat 9 baje thyroid ki ek goli." The app reads the schedule back — nothing is saved until you say "haan". A manual form is available as a fallback.
2. **Reminder + confirm (patient view):** at the scheduled time a chime plays and the app speaks in Hindi. Reply "Le li" (dose logged, green), "Nahi li" (reminds again in 10 min) or "Baad mein" (reminds in 15 min). No reply → repeats at 10 and 20 minutes → family alert at 30 minutes. Saying "Le li" for an already-taken dose is refused ("Yeh dawai aap le chuke hain, dobara na lein."). Critical medicines ask for a second confirmation.
3. **"Ye goli kis liye hai?" (patient view):** tap the mic and ask, e.g. "Yeh lal wali goli kis liye hai?" The app answers in simple Hindi from the family-entered medicine list only.

Edge cases handled: unclear speech (retry, then big tap buttons after 2 tries), Awadhi accents ("kha li", "kha liyo", "ho gaya"), English words inside Hindi (BP, sugar, thyroid), misheard medicine names (closest match to pick), unrelated speech, and medical safety — chest pain, dizziness or side effects get "Kripya abhi doctor ko phone karein." plus an immediate family alert. The app never changes a dose and never suggests a new medicine.

## Demo controls

The collapsible **Demo** bar at the bottom shows the demo clock and has: **+10 मिनट** (fast-forward 10 min), **अगली खुराक** (jump to the next scheduled dose), **शोर (noise)** (simulates unclear speech to test the error path), and **Reset** (restores the 3 sample medicines).

Sample data (pre-loaded): BP ki goli 08:00 (khane ke baad, lal), Thyroid ki goli 06:00 (khali pet, safed), Sugar ki goli 20:00 (khane se pehle, peeli).

## Tests

```bash
npm test
```

Tests cover the reminder engine (0/10/20-minute repeats, 30-minute alert, snooze, late take, on-time %), Hindi intent classification, schedule parsing, and speech helpers.

## Notes & Limitations

- **Browser:** use Chrome. If Hindi speech recognition is unavailable, the big tap buttons still work.
- **Simulated:** fast-forward clock, noise injection, and family alerts are simulated in the browser (real SMS is outside a prototype).
- **Medical disclaimer:** this app supports a doctor and does not replace one.
