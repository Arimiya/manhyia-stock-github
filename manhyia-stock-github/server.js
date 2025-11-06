const express = require('express');
const bodyParser = require('body-parser');
const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcrypt');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);

const dbFile = path.join(__dirname, 'db', 'stock.db');
const db = new Database(dbFile);

const app = express();
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// sessions (stored in file ./sessions.sqlite)
app.use(session({
  store: new SQLiteStore({ db: 'sessions.sqlite', dir: './db' }),
  secret: 'change-this-secret-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24*60*60*1000 } // 1 day
}));

function requireAuth(req, res, next) {
  if (req.session && req.session.userId) return next();
  res.status(401).json({ error: 'Unauthorized' });
}

// --- Auth routes ---
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const user = db.prepare('SELECT id, username, password_hash, role FROM users WHERE username = ?').get(username);
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  const ok = bcrypt.compareSync(password, user.password_hash);
  if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
  // set session
  req.session.userId = user.id;
  req.session.username = user.username;
  req.session.role = user.role;
  res.json({ ok: true, username: user.username, role: user.role });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(err => {
    res.json({ ok: true });
  });
});

app.get('/api/me', (req, res) => {
  if (req.session && req.session.userId) {
    return res.json({ id: req.session.userId, username: req.session.username, role: req.session.role });
  }
  res.json({ id: null });
});

// --- Items API ---
app.get('/api/items', (req, res) => {
  const q = req.query.q;
  let rows;
  if (q) {
    rows = db.prepare(`SELECT * FROM items WHERE name LIKE ? OR category LIKE ? ORDER BY name`).all(`%${q}%`,`%${q}%`);
  } else {
    rows = db.prepare('SELECT * FROM items ORDER BY name').all();
  }
  res.json(rows);
});

app.get('/api/items/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM items WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json(row);
});

app.post('/api/items', requireAuth, (req, res) => {
  const { name, category, unit, quantity=0, reorder_level=0, supplier, expiry_date, location } = req.body;
  const stmt = db.prepare(`INSERT INTO items (name,category,unit,quantity,reorder_level,supplier,expiry_date,location)
                           VALUES (?,?,?,?,?,?,?,?)`);
  const info = stmt.run(name,category,unit,quantity,reorder_level,supplier,expiry_date,location);
  res.json({ id: info.lastInsertRowid });
});

app.put('/api/items/:id', requireAuth, (req, res) => {
  const { name, category, unit, quantity, reorder_level, supplier, expiry_date, location } = req.body;
  db.prepare(`UPDATE items SET name=?,category=?,unit=?,quantity=?,reorder_level=?,supplier=?,expiry_date=?,location=? WHERE id=?`)
    .run(name,category,unit,quantity,reorder_level,supplier,expiry_date,location, req.params.id);
  res.json({ ok: true });
});

app.delete('/api/items/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM items WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

// --- Transactions ---
app.post('/api/transactions', requireAuth, (req, res) => {
  const { item_id, type, quantity, note } = req.body;
  const date = new Date().toISOString();
  const tx = db.prepare('INSERT INTO transactions (item_id,type,quantity,date,user_id,note) VALUES (?,?,?,?,?,?)');
  const info = tx.run(item_id, type, quantity, date, req.session.userId, note || null);
  const delta = (type === 'in') ? Math.abs(quantity) : -Math.abs(quantity);
  db.prepare('UPDATE items SET quantity = quantity + ? WHERE id = ?').run(delta, item_id);
  res.json({ id: info.lastInsertRowid });
});

app.get('/api/transactions', requireAuth, (req, res) => {
  const item_id = req.query.item_id;
  let rows;
  if (item_id) {
    rows = db.prepare('SELECT t.*, u.username FROM transactions t LEFT JOIN users u ON u.id = t.user_id WHERE item_id = ? ORDER BY date DESC').all(item_id);
  } else {
    rows = db.prepare('SELECT t.*, u.username FROM transactions t LEFT JOIN users u ON u.id = t.user_id ORDER BY date DESC LIMIT 200').all();
  }
  res.json(rows);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server listening on http://localhost:${PORT}`));
