'use strict';

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const Database = require('better-sqlite3');

const PORT = Number(process.env.PORT || 3001);
const API_KEY = (process.env.API_KEY || '').trim();
const DB_PATH = path.resolve(process.env.DB_PATH || './data/okul.db');
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

if (!API_KEY || API_KEY.length < 16 || API_KEY.includes('buraya-en-az-32')) {
  console.error('[HATA] Güvenlik nedeniyle güçlü bir API_KEY (.env dosyasında en az 16 karakter) tanımlanmalıdır.');
  process.exit(1);
}

// Veritabanı klasörünü oluştur ve SQLite bağlantısını aç
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.exec(`
  CREATE TABLE IF NOT EXISTS app_state (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sync_snapshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    payload TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);

function getState(key, fallback) {
  const row = db.prepare('SELECT value FROM app_state WHERE key = ?').get(key);
  if (!row) return fallback;
  try {
    return JSON.parse(row.value);
  } catch {
    return fallback;
  }
}

function setState(key, value) {
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO app_state (key, value, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
  `).run(key, JSON.stringify(value), now);
}

function safeCompareToken(provided, expected) {
  const a = Buffer.from(provided || '', 'utf8');
  const b = Buffer.from(expected || '', 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : (req.headers['x-api-key'] || '').trim();
  if (!safeCompareToken(token, API_KEY)) {
    return res.status(401).json({ error: 'Yetkisiz erişim. Geçerli Bearer API Anahtarı gereklidir.' });
  }
  next();
}

const app = express();
app.use(helmet());
app.use(express.json({ limit: '15mb' }));
app.use(cors({
  origin(origin, callback) {
    if (!origin || !ALLOWED_ORIGINS.length || ALLOWED_ORIGINS.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('CORS origin izin verilmedi: ' + origin));
  }
}));

// Sağlık kontrolü
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'okul-davranis-vds-api',
    timestamp: new Date().toISOString()
  });
});

// Tüm verileri VDS'den çek
app.get('/api/sync', requireAuth, (req, res) => {
  res.json({
    config: getState('config', null),
    categories: getState('categories', []),
    students: getState('students', []),
    records: getState('records', []),
    auditLogs: getState('auditLogs', []),
    updatedAt: getState('updatedAt', null)
  });
});

// Tüm verileri VDS'ye kaydet (otomatik anlık yedek ile)
app.post('/api/sync', requireAuth, (req, res) => {
  const { config, categories, students, records, auditLogs } = req.body || {};
  if (!Array.isArray(students) || !Array.isArray(records)) {
    return res.status(400).json({ error: 'students ve records dizileri zorunludur.' });
  }

  const now = new Date().toISOString();
  const tx = db.transaction(() => {
    if (config && typeof config === 'object') setState('config', config);
    if (Array.isArray(categories)) setState('categories', categories);
    setState('students', students);
    setState('records', records);
    if (Array.isArray(auditLogs)) setState('auditLogs', auditLogs);
    setState('updatedAt', now);

    // Son 20 yedek anlık görüntüsünü sakla
    db.prepare('INSERT INTO sync_snapshots (payload, created_at) VALUES (?, ?)').run(
      JSON.stringify({ studentsCount: students.length, recordsCount: records.length }),
      now
    );
    db.prepare(`
      DELETE FROM sync_snapshots WHERE id NOT IN (
        SELECT id FROM sync_snapshots ORDER BY id DESC LIMIT 20
      )
    `).run();
  });

  tx();
  res.json({
    status: 'saved',
    studentsCount: students.length,
    recordsCount: records.length,
    updatedAt: now
  });
});

// İsteğe bağlı: HTML arayüzünü de aynı VDS üzerinden sun
const publicDir = path.resolve(__dirname, '../public');
if (fs.existsSync(publicDir)) {
  app.use(express.static(publicDir));
}

app.listen(PORT, () => {
  console.log(`[OK] Okul Davranış Takip VDS API çalışıyor: http://0.0.0.0:${PORT}`);
  console.log(`[DB] Veritabanı: ${DB_PATH}`);
});
