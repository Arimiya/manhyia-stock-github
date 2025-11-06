/*
  Initializes SQLite DB at ./db/stock.db and inserts a default admin user.
  Run: npm run init-db
*/
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const bcrypt = require('bcrypt');

const dbDir = path.join(__dirname, 'db');
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir);

const dbFile = path.join(dbDir, 'stock.db');
if (fs.existsSync(dbFile)) fs.unlinkSync(dbFile);

const db = new Database(dbFile);

const schema = fs.readFileSync(path.join(__dirname, 'db', 'schema.sql'), 'utf8');
db.exec(schema);

// create default admin
const defaultUser = { username: 'admin', password: 'admin123', role: 'admin' };
const hash = bcrypt.hashSync(defaultUser.password, 10);
db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?,?,?)').run(defaultUser.username, hash, defaultUser.role);

// sample items
db.prepare(`INSERT INTO items (name,category,unit,quantity,reorder_level,supplier,expiry_date,location)
           VALUES (?,?,?,?,?,?,?,?)`).run('Paracetamol 500mg','Medicine','pack',150,50,'ABC Pharma','2026-04-30','Pharmacy');

db.prepare(`INSERT INTO items (name,category,unit,quantity,reorder_level,supplier,expiry_date,location)
           VALUES (?,?,?,?,?,?,?,?)`).run('Surgical Gloves','Consumable','box',80,20,'MedSupply Ltd',null,'Store Room');

console.log('DB initialized at', dbFile);
console.log('Default admin credentials -> username: admin   password: admin123');
