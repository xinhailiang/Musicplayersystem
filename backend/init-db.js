const path = require('path');
const fs = require('fs');
const initSqlJs = require('sql.js');

const DB_PATH = path.join(__dirname, '../db/data.db');

initSqlJs().then(SQL => {
  const db = new SQL.Database();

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

  const songs = [
    {
      title: '示例歌曲 1',
      artist: '歌手 A',
      album: '专辑 X',
      duration: 180,
      lyrics: '[00:00.00]这是歌词的第一行\n[00:05.00]这是歌词的第二行\n[00:10.00]继续播放...'
    },
    {
      title: '示例歌曲 2',
      artist: '歌手 B',
      album: '专辑 Y',
      duration: 200,
      lyrics: '[00:00.00]另一首歌的歌词\n[00:03.00]在这里展示\n[00:08.00]音乐很美妙'
    },
    {
      title: '示例歌曲 3',
      artist: '歌手 C',
      album: '专辑 Z',
      duration: 240,
      lyrics: '[00:00.00]第三首歌\n[00:02.00]开始播放\n[00:06.00]享受音乐吧'
    }
  ];

  songs.forEach(song => {
    db.run(`INSERT INTO songs (title, artist, album, duration, lyrics) VALUES ('${song.title}', '${song.artist}', '${song.album}', ${song.duration}, '${song.lyrics}')`);
  });

  db.run("INSERT INTO playlists (name) VALUES ('我的收藏')");
  db.run("INSERT INTO playlist_songs (playlist_id, song_id, position) VALUES (1, 1, 0)");
  db.run("INSERT INTO playlist_songs (playlist_id, song_id, position) VALUES (1, 2, 1)");

  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));

  console.log('Database initialized successfully!');
});
