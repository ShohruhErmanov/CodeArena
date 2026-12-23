/**
 * The small API that lesson 84 (API testing) tests. Each case may first replace it with a
 * broken copy, to see whether the learner's tests notice.
 */
export const NOTES_APP = `const express = require("express");

function createApp() {
  const notes = [{ id: 1, text: "Learn Express" }];
  let nextId = 2;
  const app = express();
  app.use(express.json());

  app.get("/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.get("/notes", (req, res) => {
    res.json(notes);
  });

  app.get("/notes/:id", (req, res) => {
    const note = notes.find((n) => n.id === Number(req.params.id));
    if (!note) return res.status(404).json({ error: "Note not found" });
    res.json(note);
  });

  app.post("/notes", (req, res) => {
    const text = req.body?.text;
    if (typeof text !== "string" || text.trim() === "") {
      return res.status(400).json({ error: "text is required" });
    }
    const note = { id: nextId++, text: text.trim() };
    notes.push(note);
    res.status(201).json(note);
  });

  app.delete("/notes/:id", (req, res) => {
    const index = notes.findIndex((n) => n.id === Number(req.params.id));
    if (index === -1) return res.status(404).json({ error: "Note not found" });
    notes.splice(index, 1);
    res.status(204).end();
  });

  return app;
}

module.exports = { createApp };
`;

/** The files next to index.js in every Express submission's virtual project folder. */
export const PROJECT_FILES: Readonly<Record<string, string>> = {
  "package.json": `{\n  "name": "express-practice",\n  "version": "1.0.0",\n  "main": "index.js",\n  "dependencies": { "express": "^5.0.0" }\n}\n`,
  ".env": `APP_NAME=CodeArena API\nPORT=4000\nAPI_KEY=practice-key\n`,
  "public/about.txt": "About CodeArena\n",
  "notes-app.js": NOTES_APP,
};
