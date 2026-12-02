# NITRO COMBAT
Real-time 2-player online racing and fighting game. Vanilla JS + Canvas frontend, Node + Express + Socket.IO backend (server-authoritative, 30 Hz tick, client-side interpolation).

## Run locally
```
cd backend && npm install && npm start      # http://localhost:3000
cd frontend && npx serve .                  # or: python3 -m http.server 8080
```
Open the frontend in two browser windows, **Create Room** in one, **Join Room** with the code in the other.

## Controls
W/A/S/D or arrows drive, Space/Enter attack, Shift nitro. Touch buttons appear on phones and tablets. Pick up orbs for R(ocket), S(hock), O(il), E(MP), M(ine).

## Deploy on Render
1. Push this repo to GitHub: `git init && git add . && git commit -m "Nitro Combat" && git branch -M main && git remote add origin <your-repo-url> && git push -u origin main`
2. Render dashboard: **New → Blueprint**, pick the repo. It creates `nitro-combat-backend` (web service) and `nitro-combat-frontend` (static site).
3. Set env vars when prompted (or later under each service → Environment):
   - **Backend** `FRONTEND_URL` = the static site URL, e.g. `https://nitro-combat-frontend.onrender.com` (no trailing slash; comma-separate several). This is the Socket.IO CORS allow-list.
   - **Frontend** `BACKEND_URL` = the backend URL, e.g. `https://nitro-combat-backend.onrender.com`. The static build command writes it into `config.js`.
4. Redeploy the frontend after setting `BACKEND_URL`. Render serves HTTPS, so Socket.IO uses `wss://` automatically.
5. Free-tier backends sleep after inactivity; the first connection can take about 30 s to wake it.

## Notes
- Rooms live in server memory (`backend/roomManager.js`), so a restart drops active matches. A database can be added later behind that module.
- Rejoin: a dropped player has 10 s to reconnect before forfeiting.
- Not implemented: ramps.
