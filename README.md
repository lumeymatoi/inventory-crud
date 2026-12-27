# Inventory CRUD

Inventory system built with Node.js, Express and MySQL.

## Features
- Add, edit, delete and search products
- Stock in and out, with movement history
- Low stock warning and total inventory value
- Server-side validation

## How to run
1. Run `database.sql` in MySQL
2. Create a `.env` file with `DB_PASSWORD=your_password`
3. Run `npm install`
4. Run `node --env-file=.env server.js`
5. Open http://localhost:3000