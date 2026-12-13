# 📝 Quick Notes

A clean, responsive, one-page notes application built with **Python Flask**, **SQLite** and plain **HTML, CSS and JavaScript**. Type a thought, press **Save Note**, and it appears instantly. Notes are stored in a real database, so they survive page refreshes and server restarts.

## Features

- Save notes without reloading the page
- Permanent storage in SQLite
- Newest notes shown first, each with its creation date in your local time
- Empty and whitespace-only notes blocked in the browser **and** on the server
- Success and error notifications
- Friendly empty, loading and error states
- Character counter (limit: 5000 characters)
- Keyboard shortcut: `Ctrl + Enter` (or `⌘ + Enter`) to save
- Responsive layout for desktop, tablet and mobile
- Safe by design: parameterised SQL queries, and note text is never rendered as HTML

## Technologies Used

| Layer    | Technology                          |
|----------|-------------------------------------|
| Backend  | Python 3.9+, Flask 3                |
| Database | SQLite (built into Python)          |
| Frontend | HTML5, CSS3, JavaScript (`fetch()`) |
| API      | REST with JSON                      |

## Project Structure

```
quick-note-app/
├── app.py              # Flask server, database and API
├── database.db         # Created automatically on first run
├── requirements.txt    # Python dependencies
├── README.md
├── .gitignore          # Files Git should not upload
├── templates/
│   └── index.html      # The single page
└── static/
    ├── style.css       # Styling and responsive layout
    └── script.js       # Frontend logic
```

## Installation

### Prerequisites

- [Python 3.9 or newer](https://www.python.org/downloads/) (on Windows, tick **Add Python to PATH** during installation)
- [Git](https://git-scm.com/downloads) (only needed for GitHub)

Extract the ZIP, then open a terminal in the `quick-note-app` folder.

### Windows (CMD)

```bat
cd path\to\quick-note-app
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

### Linux / macOS

```bash
cd path/to/quick-note-app
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python app.py
```

The virtual environment keeps this project's packages separate from the rest of your computer. When it is active, `(venv)` appears in the prompt. Type `deactivate` to leave it.

## Open the Application

With the server running, visit **http://127.0.0.1:5000**

Press `Ctrl + C` in the terminal to stop the server. `database.db` is created next to `app.py` on the first run. Delete it (while the server is stopped) to erase all notes.

### Port 5000 already in use?

On macOS, the AirPlay Receiver often uses port 5000. Choose another port:

```bash
PORT=5001 python app.py          # Linux / macOS
```

```bat
set PORT=5001 && python app.py
```

Then open http://127.0.0.1:5001

## API Documentation

Base URL: `http://127.0.0.1:5000`

### `GET /notes`

Returns all notes, newest first.

**Response `200 OK`**

```json
[
  { "id": 2, "text": "Second note", "created_at": "2026-12-13T06:35:10Z" },
  { "id": 1, "text": "First note",  "created_at": "2026-12-13T06:34:02Z" }
]
```

`created_at` is in UTC. The page converts it to your local time.

### `POST /notes`

Saves a new note. Leading and trailing whitespace is removed.

**Request** (`Content-Type: application/json`)

```json
{ "text": "Buy milk" }
```

**Response `201 Created`**

```json
{ "id": 3, "text": "Buy milk", "created_at": "2026-12-13T06:36:45Z" }
```

**Errors** are returned as `{ "error": "message" }`:

| Status | Reason |
|--------|--------|
| 400 | Body is not a JSON object, `text` is missing or not a string, the note is empty or only whitespace, longer than 5000 characters, or has invalid characters |
| 413 | Request body is larger than 64 KB |
| 500 | Database error |

### Try it from the terminal

Linux / macOS:

```bash
curl -X POST http://127.0.0.1:5000/notes -H "Content-Type: application/json" -d '{"text":"Hello from curl"}'
curl http://127.0.0.1:5000/notes
```

Windows CMD:

```bat
curl -X POST http://127.0.0.1:5000/notes -H "Content-Type: application/json" -d "{\"text\":\"Hello from curl\"}"
curl http://127.0.0.1:5000/notes
```

## Manual Test Checklist

1. Save a note. It appears at once with a success message.
2. Save two more. The newest is first.
3. Refresh the page. All notes remain.
4. Stop the server (`Ctrl + C`), start it again and refresh. All notes remain.
5. Click **Save Note** with an empty box, then with only spaces. An error message appears and nothing is saved.
6. Press `F12`, switch on the device toolbar and choose a phone to check the mobile layout.

## Screenshot

> _Screenshot placeholder: add `screenshot.png` to the project root, then replace this line with `![Quick Notes screenshot](screenshot.png)`_

### How to take the screenshot

1. Run the app, open it in the browser and save 3 or 4 sample notes (nothing private).
2. Capture the window:
   - **Windows:** press `Win + Shift + S` and drag over the page. Open the Snipping Tool notification and save the image.
   - **macOS:** press `Cmd + Shift + 4` and drag over the page. The image is saved to the Desktop.
   - **Linux:** press `PrtSc` and select the area.
3. Rename the image to `screenshot.png` and move it into the `quick-note-app` folder.
4. Edit the line above in this README as described.

For a full-page capture in Chrome: press `F12`, then `Ctrl + Shift + P` (`Cmd + Shift + P` on macOS), type **Capture full size screenshot** and press Enter.

## Upload to GitHub

### 1. Create a public repository

1. Sign in at [github.com](https://github.com).
2. Click **+** (top right), then **New repository**.
3. Name it `quick-note-app` and choose **Public**.
4. Do **not** add a README, `.gitignore` or licence (the project already has what it needs).
5. Click **Create repository**.

### 2. Push the project

These commands are the same in Windows CMD, Linux and macOS. Run them inside the `quick-note-app` folder and replace `YOUR_USERNAME`.

```bash
git init
git add .
git commit -m "Initial commit: Quick Notes application"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/quick-note-app.git
git push -u origin main
```

If Git asks who you are, run these once and then repeat the commit:

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

When asked to sign in, use the browser window that opens, or a [personal access token](https://github.com/settings/tokens) in place of your password.

`.gitignore` keeps `venv/` and `database.db` (your personal notes) out of the repository.

### 3. Updating later (for example, after adding the screenshot)

```bash
git add .
git commit -m "Add screenshot"
git push
```

## Note

This app runs Flask's development server on your own computer. It has no user accounts, so do not expose it to the internet as it is.
