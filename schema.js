// Import our database connection
const db = require("./db");

// Create our database tables
db.exec(`

    --  TABLE 1: USERS
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        full_name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        role TEXT NOT NULL CHECK (
            role IN ('Employee', 'Technician', 'Admin')
        ),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- TABLE 2: TICKETS
    CREATE TABLE IF NOT EXISTS tickets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        category TEXT NOT NULL,
        priority TEXT NOT NULL CHECK (
            priority IN ('High', 'Medium', 'Low')
        ),
        status TEXT NOT NULL DEFAULT 'Open' CHECK (
            status IN (
                'Open',
                'Assigned',
                'In Progress',
                'Waiting on User',
                'Resolved',
                'Closed'
            )
        ),
        screenshot_path TEXT,
        created_by INTEGER NOT NULL,
        assigned_to INTEGER,
        sla_due_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        resolved_at DATETIME,

        FOREIGN KEY (created_by) REFERENCES users(id),
        FOREIGN KEY (assigned_to) REFERENCES users(id)
    );

    --  TABLE 3: COMMENTS
    CREATE TABLE IF NOT EXISTS comments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ticket_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        comment TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (ticket_id) REFERENCES tickets(id),
        FOREIGN KEY (user_id) REFERENCES users(id)
    );

    -- TABLE 4: TICKET HISTORY
    CREATE TABLE IF NOT EXISTS ticket_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ticket_id INTEGER NOT NULL,
        changed_by INTEGER NOT NULL,
        old_status TEXT,
        new_status TEXT NOT NULL,
        changed_at DATETIME DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (ticket_id) REFERENCES tickets(id),
        FOREIGN KEY (changed_by) REFERENCES users(id)
    );

`);


// ADD EXTRA COLUMNS TO THE TICKET HISTORY TABLE

// Get the existing columns in the ticket_history table
const historyColumns = db.prepare(`
    PRAGMA table_info(ticket_history)
`).all();

// Add history_type if it does not already exist
if (!historyColumns.some(column => column.name === "history_type")) {

    db.exec(`
        ALTER TABLE ticket_history
        ADD COLUMN history_type TEXT NOT NULL DEFAULT 'Status Change'
    `);

}

// Add details if it does not already exist
if (!historyColumns.some(column => column.name === "details")) {

    db.exec(`
        ALTER TABLE ticket_history
        ADD COLUMN details TEXT
    `);

}

// Confirm that tables were created
console.log("All database tables created successfully!");
