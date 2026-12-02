const Database = require("better-sqlite3");

// Create or connect to our database
const db = new Database("helpdesk.db");

// Enable foreign keys
db.pragma("foreign_keys = ON");

// Confirm database connection
console.log("Helpdesk database connected successfully!");

// Export database so other files can use it
module.exports = db;
