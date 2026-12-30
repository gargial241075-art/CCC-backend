# Chilly Chills Cafe — Full-Stack Setup & Demo Guide

Live FastAPI + SQLite + WebSocket backend connected to the **Chilly Chills Cafe** Student View & Kitchen Board frontend.

## Folder Locations
- **Backend API**: `c:\Users\P C C\OneDrive\Desktop\CCC backend\backend\`
- **Frontend UI**: `c:\Users\P C C\OneDrive\Desktop\CCC_webstie\` (`index.html`, `styles.css`, `app.js`, `images/`)

## 1. Start the Backend Server
Double-click **`start_backend.bat`** in this folder, or run manually:
```powershell
cd backend
.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
```
*(Or `py -m uvicorn main:app --host 127.0.0.1 --port 8000` if using a global Python environment.)*

- API base URL: `http://127.0.0.1:8000`
- Interactive Swagger docs: `http://127.0.0.1:8000/docs`
- SQLite DB: `backend/chilly_chills.db` (auto-initialized & seeded on startup)

## 2. Open the Frontend
Serve `CCC_webstie/` with either VS Code **Live Server** or Python's built-in HTTP server:
```powershell
cd "c:\Users\P C C\OneDrive\Desktop\CCC_webstie"
python -m http.server 5500
```
Then open `http://127.0.0.1:5500/index.html` (avoid opening `file://` if your browser blocks `fetch` on some setups).

## 3. Demo Student View + Kitchen Board Side by Side
1. Open `http://127.0.0.1:5500/index.html` in **two browser windows** side by side.
2. Left window: stay on **Student View** — browse menu (try **Mood filters** & search), check the live **ML ETA** badge, add items, pick a **Break Slot** (or Immediate), and place an order.
3. Right window: switch to **Kitchen Board** — watch the `#CC-XXX` token appear instantly via `/ws/orders`, view **Smart Batching Suggestions**, **Today's Analytics**, and toggle **Quick Stock** chips.
4. Click **Start Preparing → Mark Ready → Order Collected** on the Kitchen Board and watch the Student View progress tracker turn green and chime automatically.
5. Test **Reorder My Usual**, **Reschedule**, **Cancel Order** (non-refundable warning), and **Buddy Run** (open a 3rd tab, join with the 4-digit code, toggle **I'm Ready**, view **Split Bill**, and checkout together).
