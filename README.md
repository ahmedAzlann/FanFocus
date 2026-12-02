<img width="1815" height="876" alt="image" src="https://github.com/user-attachments/assets/79332d73-92ab-4bec-82b5-18edaab77bc9" /># FanFocus: Moment Radar 

A zero-dependency interactive demo. Two simulated live matches (a T20 cricket chase and a football cup final) with:

- **Moment Radar**: a live tension meter (0-100) for each match
- **Smart auto-switch**: alert + 5 second countdown when the background match gets hot
- **Interruption Shield**: call pauses the stream, then a recap and 1.25x catch-up
- **Focus Mode**: notifications held during tense moments, delivered when calm

All data is simulated. No internet needed.

## Run it

You need nothing installed. Pick one:

**Option A (simplest):** double-click `index.html`.

**Option B (local server):**

```bash
cd fanfocus-demo
python3 -m http.server 8000      # Windows: py -m http.server 8000
```

Open http://localhost:8000

**Option C (Node):**

```bash
cd fanfocus-demo
npx serve .
```

## Live Site - https://fanfocus.onrender.com [wait for few seconds as free tier need waking the server, ;\ ]

## Keyboard shortcuts 

| Key | Action |
| --- | --- |
| B | Heat up the background match (forces a big moment) |
| N | Send a notification |
| C | Incoming call |
| R | Restart demo |

## Files

- `index.html`, `style.css`, `app.js`: the app
- `NOTE.md`: the short project note

## Image
<img width="1815" height="876" alt="image" src="https://github.com/user-attachments/assets/094e47b6-7728-4fc7-b1e9-982ebfac5336" />

