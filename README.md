# Inventory CRUD

Inventory system built with Node.js, Express and MySQL.

![Inventory screenshot](screenshot.jpeg)

## Features
- Login with hashed passwords
- Add, edit, delete and search products
- Stock in and out
- Movement history, kept even after a product is deleted
- Low stock warning and total inventory value
- Server-side validation

## How to run
1. Run `database.sql` in MySQL
2. Run `npm install`
3. Create a `.env` file:

   ```
   DB_PASSWORD=your_mysql_password
   SESSION_SECRET=a_long_random_text
   ```

4. Create your user (password with 8+ characters):

   ```
   node --env-file=.env create-user.js admin your_password
   ```

5. Start the server:

   ```
   node --env-file=.env server.js
   ```

6. Open http://localhost:3000