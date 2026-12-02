// Import Express
const express = require("express");

// Create a router
const router = express.Router();

// Import the database
const db = require("../database/db");

// Import bcrypt for password hashing
const bcrypt = require("bcryptjs");

// Registration route
router.post("/register", async (req, res) => {

    try {

        // Get information from the registration form
        const { full_name, email, password } = req.body;

        // Check whether all fields are filled in
        if (!full_name || !email || !password) {
            return res.status(400).json({
                message: "Please complete all fields."
            });
        }

        // Check whether the email already exists
        const existingUser = db.prepare(
            "SELECT * FROM users WHERE email = ?"
        ).get(email);

        if (existingUser) {
            return res.status(400).json({
                message: "This email is already registered."
            });
        }

        // Hash the password before saving it
        const hashedPassword = await bcrypt.hash(password, 10);

        // Save the new user in the database
        const insertUser = db.prepare(`
            INSERT INTO users (full_name, email, password, role)
            VALUES (?, ?, ?, ?)
        `);

        insertUser.run(
            full_name,
            email,
            hashedPassword,
            "Employee"
        );

        // Send a success response
        res.status(201).json({
            message: "Registration successful!"
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Something went wrong during registration."
        });

    }

});

// LOGIN ROUTE 
router.post("/login",async (req,res) => {
    try {
        //Get the email and password entered by the user
        const { email,password } = req.body;

        //Check that both fields have been completed
        if(!email || !password) {
            return res.status(400).json({
                message: "Please enter your email and password."
            });
        }

        //Find the employee using their email address
        const user = db.prepare(
            "SELECT * FROM users WHERE email = ?"
        ).get(email.trim().toLowerCase());

        //Check whether the employee exists
        if (!user) {
            return res.status(401).json({
                message: "Invaild email or password."
            });
        }

        //Compare the entered password with the stored password hash
        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        // Check whether the password is correct
        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        //Remember the logged -in user in a session
        req.session.user = {
            id: user.id,
            full_name: user.full_name,
            email: user.email,
            role: user.role
        };

        //Send a successful login response
        res.status(200).json({
            message: "Login successful!",
            user: req.session.user
        });
    }catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Something went wrong during login."
        });
    }
});
// LOGOUT ROUTE
router.post("/logout",(req, res) => {

    //Destroy the users session
    req.session.destroy((error) => {

        if (error) {
            return res.status(500).json({
                message: "Could not log out."
            });
        }
        //Remove the session cookie
        res.clearCookie("connect.sid");

        res.status(200).json({
            message: "Logout successful!"
        });
    });
});
// GET THE LOGGED-IN USER'S DETAILS
router.get("/me", (req, res) => {

    // Check if a user is logged in
    if (!req.session.user) {
        return res.status(401).json({
            message: "Please log in."
        });
    }

    // Return the logged-in user's details
    res.status(200).json(req.session.user);
});
// Export the router
module.exports = router;
