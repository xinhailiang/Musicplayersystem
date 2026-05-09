const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const initSqlJs = require('sql.js');

const app = express();
const PORT = 3000;
const DB_PATH = path.join(__dirname, '../db/data.db');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend/dist')));

let db;

initSqlJs().then(SQL => {
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
    db.run(`
      CREATE TABLE songs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        artist TEXT NOT NULL,
        album TEXT,
        duration INTEGER,
        lyrics TEXT,
        file_path TEXT,
        cover_path TEXT
      );

      CREATE TABLE playlists (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL
      );

      CREATE TABLE playlist_songs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        playlist_id INTEGER NOT NULL,
        song_id INTEGER NOT NULL,
        position INTEGER NOT NULL
      );
    `);
  }
});

app.get('/api/songs', (req, res) => {
  const result = db.exec('SELECT * FROM songs ORDER BY id');
  const songs = result[0] ? result[0].values.map((row, i) => {
    const columns = result[0].columns;
    const obj = {};
    columns.forEach((col, j) => {
      obj[col] = row[j];
    });
    return obj;
  }) : [];
  res.json(songs);
});

app.get('/api/songs/:id', (req, res) => {
  const result = db.exec(`SELECT * FROM songs WHERE id = ${req.params.id}`);
  if (result[0] && result[0].values.length > 0) {
    const columns = result[0].columns;
    const row = result[0].values[0];
    const song = {};
    columns.forEach((col, i) => {
      song[col] = row[i];
    });
    res.json(song);
  } else {
    res.status(404).json({ error: 'Song not found' });
  }
});

app.get('/api/playlists', (req, res) => {
  const result = db.exec('SELECT * FROM playlists ORDER BY id');
  const playlists = result[0] ? result[0].values.map((row, i) => {
    const columns = result[0].columns;
    const obj = {};
    columns.forEach((col, j) => {
      obj[col] = row[j];
    });
    return obj;
  }) : [];
  res.json(playlists);
});

app.post('/api/playlists', (req, res) => {
  const { name } = req.body;
  db.run(`INSERT INTO playlists (name) VALUES ('${name}')`);
  const result = db.exec('SELECT last_insert_rowid()');
  const id = result[0].values[0][0];
  res.json({ id, name });
});

app.get('/api/playlists/:id/songs', (req, res) => {
  const result = db.exec(`
    SELECT s.* FROM songs s
    JOIN playlist_songs ps ON s.id = ps.song_id
    WHERE ps.playlist_id = ${req.params.id}
    ORDER BY ps.position
  `);
  const songs = result[0] ? result[0].values.map((row, i) => {
    const columns = result[0].columns;
    const obj = {};
    columns.forEach((col, j) => {
      obj[col] = row[j];
    });
    return obj;
  }) : [];
  res.json(songs);
});

app.post('/api/playlists/:id/songs', (req, res) => {
  const { song_id, position } = req.body;
  db.run(`INSERT INTO playlist_songs (playlist_id, song_id, position) VALUES (${req.params.id}, ${song_id}, ${position})`);
  const result = db.exec('SELECT last_insert_rowid()');
  const id = result[0].values[0][0];
  res.json({ id });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
});
