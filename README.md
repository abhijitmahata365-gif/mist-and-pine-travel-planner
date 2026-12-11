# Mist & Pine — Smart Local Travel Planner

A full-stack travel planner for the **Siliguri, Foothills, and Darjeeling** Himalayan circuit, featuring curated destinations, a route & itinerary generator, an INR budget calculator, user accounts with SQLite-backed saved trips, and an AI Local Guide powered by Google Gemini.

## Project Structure

```text
travel-planner/
├── index.html                  # Main HTML page
├── server.py                   # Flask backend + SQLite + Gemini AI proxy
├── requirements.txt            # Python dependencies
├── .env.example                # Environment variable template
├── .gitignore                  # Excludes .env, .secret_key, and local DB
└── static/
    ├── css/
    │   └── styles.css          # Custom styles & responsive utilities
    └── js/
        ├── tailwind-config.js  # Tailwind theme configuration
        ├── data.js             # Curated destinations & circuit templates
        ├── auth.js             # Dual-mode auth & saved trips (SQLite / localStorage)
        └── app.js              # UI tabs, filters, itinerary, budget & AI chat
```

## Quick Start (Local Server with SQLite + Gemini AI)

1. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Configure your Gemini API key (optional, for AI Local Guide):**
   Copy `.env.example` to `.env` and add your key from [Google AI Studio](https://aistudio.google.com/):
   ```env
   GEMINI_API_KEY=your_actual_key_here
   ```

3. **Run the server:**
   ```bash
   python server.py
   ```

4. **Open in browser:**
   Visit `http://localhost:8080`

## Static / GitHub Pages Mode

If `index.html` is opened directly or hosted on GitHub Pages without `server.py`, the app automatically runs in **Preview Mode** using browser `localStorage` for accounts and saved trips.
