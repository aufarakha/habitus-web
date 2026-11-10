# Habitus — Pure JavaScript & SQLite

An offline-first task manager built around the **Eisenhower Matrix** productivity framework and the sociological concept of **Habitus** (Pierre Bourdieu) — understanding that daily priorities and actions cultivate enduring dispositions.

## ✨ 100% Pure JavaScript Architecture
- **Pure JavaScript (`.js`)**: No TypeScript, no JSX, no React, no bundlers, no WebAssembly.
- **Pure CSS (`.css`)**: Handcrafted CSS with CSS variables, Grid 2x2, and Flexbox. No Tailwind CSS.
- **Native SQLite Database (`habitus.db`)**: Real embedded SQLite file managed via `better-sqlite3`. Fast, reliable, and persistent.
- **Clean & Simple Modular JS**: Flat, readable files using native browser ES modules without any build step.

---

## 📁 Project Structure

```
focus-web/
├── server.js                # Express app entrypoint
├── db/
│   └── database.js          # SQLite connection (habitus.db), schema, and prepared statements
├── routes/
│   ├── bootstrap.js         # /api/bootstrap (data load & stats)
│   ├── tasks.js             # /api/tasks (CRUD, toggle, move, clear)
│   ├── preferences.js       # /api/preferences (app theme, preferences)
│   └── backup.js            # /api/backup (export, import, clear-all)
├── public/
│   ├── index.html           # Semantic HTML layout
│   ├── styles.css           # Manual CSS design system
│   └── js/
│       ├── main.js          # Entrypoint & keyboard shortcuts
│       ├── tasks.js         # Matrix 2x2, list view, task dialog, & Done Today stats
│       ├── settings.js      # Settings dialog (theme, show completed, backup/restore)
│       ├── search.js        # Search & command palette (Ctrl+K)
│       ├── api.js           # Fetch API client
│       └── state.js         # State & fixed quadrants (Do First, Schedule, Delegate, Eliminate)
```

---

## 🚀 Quick Start

From the `focus-web` folder:

```bash
cd focus-web
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl + K` / `Cmd + K` | Open Search / Command Palette |
| `Ctrl + N` / `Cmd + N` | Create new task |
| `Ctrl + F` | Toggle Focus Mode (Fullscreen single quadrant) |
| `Ctrl + H` | Toggle Show Completed tasks |
| `Ctrl + ,` | Open Settings |
| `1`, `2`, `3`, `4` | Filter by Quadrant 1 to 4 |
| `Esc` | Close any dialog |
