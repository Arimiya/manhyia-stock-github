# Manhyia Hospital Stock Management (GitHub-ready)

Simple full-stack project (Node.js + Express + SQLite) for managing hospital stock.

## Features
- User authentication (username/password) with session cookies
- CRUD for stock items
- Record transactions (in/out) and update quantities
- Low-stock alert
- SQLite DB (file-based) for easy setup

## Quick start (local)
1. Clone or download this repo.
2. Install dependencies:
   ```
   npm install
   ```
3. Initialize the database (this creates ./db/stock.db and a default admin):
   ```
   npm run init-db
   ```
   Default admin credentials:
   - username: `admin`
   - password: `admin123`
4. Start the server:
   ```
   npm start
   ```
5. Open in browser: `http://localhost:3000`
   - Login at `http://localhost:3000/login.html`

## Files
- `server.js` - Express server and API
- `init-db.js` - DB initialization script (runs schema.sql + seed inserts)
- `db/schema.sql` - database schema
- `public/` - frontend files (HTML/CSS/JS)
- `package.json` - npm package manifest

## Notes & next steps
- For production: change session secret, use HTTPS, and consider PostgreSQL/MySQL.
- Improve: role-based UI, CSV export, charts, tests.

