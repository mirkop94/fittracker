# FitTrack Pro — 24-Week Fat Loss & Strength Tracker

A fully client-side PWA fitness tracker. No backend. No accounts. Runs in your browser and saves data locally.

## Quick Deploy to GitHub Pages

1. Create a new GitHub repo (public)
2. Upload all files from this folder
3. Go to Settings → Pages → Source: main branch, / (root)
4. Your app will be live at: `https://yourusername.github.io/reponame/`

## Add to iPhone Home Screen

1. Open the app URL in Safari
2. Tap the Share button (box with arrow)
3. Tap "Add to Home Screen"
4. Tap "Add"

The app will run in full-screen standalone mode.

## File Structure

```
fittracker/
├── index.html       # Main app shell
├── styles.css       # All styles
├── data.js          # Program data (workouts, phases, exercises)
├── app.js           # Application logic + UI
├── sw.js            # Service worker (offline support)
├── manifest.json    # PWA manifest
├── .nojekyll        # GitHub Pages config
└── icons/
    ├── icon-192.png
    └── icon-512.png
```

## Features

- Dashboard with progress overview
- Workout tracker with all 4 workout types across 4 phases
- Progressive overload suggestions
- Nutrition + macro tracking
- Body metrics + waist + photos log
- Step tracker with compliance
- Knee pain log with alerts
- Plateau detection with adjustment suggestions
- Data export/import as JSON
- Full PWA support (offline, installable)
