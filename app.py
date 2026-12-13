"""Quick Notes: a small Flask + SQLite notes application."""

import os
import sqlite3
from contextlib import closing

from flask import Flask, jsonify, render_template, request
from werkzeug.exceptions import HTTPException

# The database file always lives next to this file, no matter which folder
# the server is started from.
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATABASE = os.path.join(BASE_DIR, "database.db")

MAX_NOTE_LENGTH = 5000

app = Flask(__name__)
# Refuse very large request bodies (64 KB is plenty for one note).
app.config["MAX_CONTENT_LENGTH"] = 64 * 1024


# ---------------------------------------------------------------- Database

def get_connection():
    """Open a new connection whose rows behave like dictionaries."""
    connection = sqlite3.connect(DATABASE)
    connection.row_factory = sqlite3.Row
    return connection


def init_db():
    """Create the notes table if it does not exist yet."""
    with closing(get_connection()) as connection:
        with connection:  # commits automatically on success
            connection.execute(
                """
                CREATE TABLE IF NOT EXISTS notes (
                    id         INTEGER PRIMARY KEY AUTOINCREMENT,
                    text       TEXT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
                """
            )


def row_to_note(row):
    """Convert a database row into a JSON-friendly dictionary."""
    return {
        "id": row["id"],
        "text": row["text"],
        # SQLite stores UTC as "YYYY-MM-DD HH:MM:SS". Sending ISO 8601 with a
        # "Z" lets the browser convert it to the user's local time.
        "created_at": row["created_at"].replace(" ", "T") + "Z",
    }


def error_response(message, status):
    return jsonify({"error": message}), status


# ------------------------------------------------------------------ Routes

@app.get("/")
def index():
    return render_template("index.html", max_length=MAX_NOTE_LENGTH)


@app.get("/notes")
def get_notes():
    """Return every note, newest first."""
    with closing(get_connection()) as connection:
        rows = connection.execute(
            # "id DESC" breaks ties between notes saved in the same second.
            "SELECT id, text, created_at FROM notes ORDER BY created_at DESC, id DESC"
        ).fetchall()
    return jsonify([row_to_note(row) for row in rows])


@app.post("/notes")
def create_note():
    """Validate and save a new note, then return it."""
    data = request.get_json(silent=True)  # None if the body is not valid JSON

    if not isinstance(data, dict):
        return error_response('Send a JSON object such as {"text": "My note"}.', 400)

    text = data.get("text")
    if not isinstance(text, str):
        return error_response('The "text" field is required and must be a string.', 400)

    text = text.strip()
    if not text:
        return error_response("A note cannot be empty.", 400)

    if len(text) > MAX_NOTE_LENGTH:
        return error_response(
            f"A note cannot be longer than {MAX_NOTE_LENGTH} characters.", 400
        )

    try:
        # Reject broken Unicode (lone surrogates) that SQLite cannot store.
        text.encode("utf-8")
    except UnicodeEncodeError:
        return error_response("The note contains invalid characters.", 400)

    with closing(get_connection()) as connection:
        with connection:
            # "?" placeholders protect against SQL injection.
            cursor = connection.execute("INSERT INTO notes (text) VALUES (?)", (text,))
            row = connection.execute(
                "SELECT id, text, created_at FROM notes WHERE id = ?",
                (cursor.lastrowid,),
            ).fetchone()

    return jsonify(row_to_note(row)), 201


# ---------------------------------------------------------- Error handling

@app.errorhandler(HTTPException)
def handle_http_error(error):
    """Return errors such as 404, 405 and 413 as JSON."""
    return error_response(error.description, error.code)


@app.errorhandler(sqlite3.Error)
def handle_database_error(error):
    app.logger.error("Database error: %s", error)
    return error_response("The database is unavailable. Please try again.", 500)


# Create the table on start-up (also works with "flask run").
init_db()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    debug = os.environ.get("FLASK_DEBUG") == "1"
    app.run(host="127.0.0.1", port=port, debug=debug)
