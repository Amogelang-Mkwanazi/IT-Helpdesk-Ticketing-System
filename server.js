const express = require("express");
const session = require("express-session");

// Load the database tables and updates
require("./database/schema");

const app = express();
const PORT = 3000;

// Allow the server to receive JSON information
app.use(express.json());

app.use((req, res, next) => {
    console.log("Request received:",req.method, req.url);
    next();
});

// Allow the server to receive form information
app.use(express.urlencoded({ extended: true }));

// Set up user sessions
app.use(session({
    secret: "helpdesk-secret-key",
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false,
        sameSite: "lax"
    }
}));

// Make the public folder available
const path = require("path");
// PROTECT THE EMPLOYEE DASHBOARD
app.get("/dashboard.html", (req, res) => {

    // Check whether the user is logged in
    if (!req.session.user) {
        return res.redirect("/");
    }

    // Allow logged-in users to open the dashboard
    res.sendFile(path.join(__dirname, "public", "dashboard.html"));
});

// PROTECT THE TECHNICIAN DASHBOARD
app.get("/technician.html", (req, res) => {

    // Check whether the user is logged in
    if (!req.session.user) {
        return res.redirect("/");
    }

    // Check whether the user has the Technician role
    if (req.session.user.role !== "Technician") {
        return res.redirect("/dashboard.html");
    }

    // Allow technicians to open their dashboard
    res.sendFile(path.join(__dirname, "public", "technician.html"));
});
// PROTECT THE ADMIN DASHBOARD
app.get("/admin.html", (req, res) => {

    // Check whether the user is logged in
    if (!req.session.user) {
        return res.redirect("/");
    }

    // Check whether the user has the Admin role
    if (req.session.user.role !== "Admin") {
        return res.redirect("/dashboard.html");
    }

    // Allow Admin users to open the dashboard
    res.sendFile(path.join(__dirname, "public", "admin.html"));
});

// TEST: Check whether the technician JavaScript file exists

app.get("/test-technician-file", (req, res) => {

    const fs = require("fs");

    const folderPath = path.join(__dirname, "public", "js");

    // Read all filenames inside the js folder
    const files = fs.readdirSync(folderPath);

    // Send the filenames to the browser
    res.json(files);

});

app.use(express.static(path.join(__dirname, "public")));

// Connect authentication routes
const authRoutes = require("./routes/auth");
app.use("/api/auth", authRoutes);

// Connect ticket routes
const ticketRoutes = require("./routes/tickets");
app.use("/api/tickets", ticketRoutes);


// Start the server
//app.listen(PORT, () => {
//    console.log(`IT Helpdesk Server is running on http://localhost:${PORT}`);
//});

// START THE SERVER
// Only start the server when this file is run directly
if (require.main === module) {

    const server = app.listen(PORT, () => {
        console.log(`IT Helpdesk Server is running on http://localhost:${PORT}`);
    });

    server.on("error", (error) => {
        console.log("Server error:", error);
    });

    server.on("close", () => {
        console.log("Server has closed!");
    });

}

// Export the app so Jest and Supertest can use it
module.exports = app;