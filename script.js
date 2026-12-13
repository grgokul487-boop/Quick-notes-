"use strict";

// ---------- Page elements ----------
const form = document.getElementById("note-form");
const input = document.getElementById("note-input");
const saveButton = document.getElementById("save-button");
const charCount = document.getElementById("char-count");
const notesList = document.getElementById("notes-list");
const noteCount = document.getElementById("note-count");
const loadingState = document.getElementById("loading-state");
const emptyState = document.getElementById("empty-state");
const errorState = document.getElementById("error-state");
const retryButton = document.getElementById("retry-button");
const toastContainer = document.getElementById("toast-container");

let totalNotes = 0;
let isSaving = false;

// ---------- Talking to the Flask API ----------

// Wrapper around fetch() that always throws a readable error message.
async function apiRequest(url, options) {
    let response;
    try {
        response = await fetch(url, options);
    } catch (error) {
        throw new Error("Cannot reach the server. Is Flask running?");
    }

    const data = await response.json().catch(() => null);

    if (!response.ok || data === null) {
        throw new Error((data && data.error) || "Something went wrong. Please try again.");
    }
    return data;
}

async function loadNotes() {
    loadingState.hidden = false;
    errorState.hidden = true;
    emptyState.hidden = true;
    saveButton.disabled = true;

    try {
        const notes = await apiRequest("/notes", { cache: "no-store" });

        notesList.replaceChildren(...notes.map(createNoteCard)); // already newest first
        totalNotes = notes.length;
        updateSummary();
    } catch (error) {
        errorState.hidden = false;
        showToast(error.message, "error");
    } finally {
        loadingState.hidden = true;
        saveButton.disabled = false;
    }
}

async function saveNote() {
    if (isSaving || saveButton.disabled) {
        return;
    }

    const text = input.value.trim();

    // Client-side check (the server validates again).
    if (!text) {
        showInvalid();
        showToast("Please write something before saving.", "error");
        return;
    }

    setSaving(true);
    try {
        const note = await apiRequest("/notes", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: text }),
        });

        if (errorState.hidden) {
            // Add the new card to the top of the list without reloading the page.
            const card = createNoteCard(note);
            card.classList.add("is-new");
            notesList.prepend(card);
            totalNotes += 1;
            updateSummary();
        } else {
            // The first load had failed, so fetch the full list again.
            await loadNotes();
        }

        input.value = "";
        updateCharCount();
        showToast("Note saved.", "success");
    } catch (error) {
        // The typed text stays in the box so nothing is lost.
        showToast(error.message, "error");
    } finally {
        setSaving(false);
        input.focus();
    }
}

// ---------- Updating the page ----------

function createNoteCard(note) {
    const card = document.createElement("li");
    card.className = "note-card";

    // textContent (not innerHTML) means note text is never run as HTML.
    const text = document.createElement("p");
    text.className = "note-text";
    text.textContent = note.text;

    const date = document.createElement("time");
    date.className = "note-date";
    date.dateTime = note.created_at;
    date.textContent = formatDate(note.created_at);

    card.append(text, date);
    return card;
}

function formatDate(isoString) {
    return new Date(isoString).toLocaleString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
    });
}

function updateSummary() {
    emptyState.hidden = totalNotes > 0;
    noteCount.hidden = totalNotes === 0;
    noteCount.textContent = totalNotes === 1 ? "1 note" : `${totalNotes} notes`;
}

function updateCharCount() {
    charCount.textContent = `${input.value.length} / ${input.maxLength}`;
}

function setSaving(saving) {
    isSaving = saving;
    saveButton.disabled = saving;
    input.readOnly = saving;
    saveButton.textContent = saving ? "Saving…" : "Save Note";
}

function showInvalid() {
    form.classList.remove("invalid");
    void form.offsetWidth; // restart the shake animation
    form.classList.add("invalid");
    input.focus();
}

function showToast(message, type) {
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.setAttribute("role", type === "error" ? "alert" : "status");
    toast.textContent = message;
    toastContainer.append(toast);

    // Keep at most three notifications on screen.
    while (toastContainer.children.length > 3) {
        toastContainer.firstElementChild.remove();
    }

    setTimeout(() => {
        toast.classList.add("leaving");
        setTimeout(() => toast.remove(), 300);
    }, 3200);
}

// ---------- Events ----------

form.addEventListener("submit", (event) => {
    event.preventDefault(); // stop the normal page reload
    saveNote();
});

input.addEventListener("input", () => {
    form.classList.remove("invalid");
    updateCharCount();
});

input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        saveNote();
    }
});

retryButton.addEventListener("click", loadNotes);

// ---------- Start ----------
updateCharCount();
loadNotes();
