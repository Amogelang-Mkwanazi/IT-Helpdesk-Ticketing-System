const express = require("express");
const router = express.Router();

//Connect to our SQLite database
const db = require("../database/db");

//Create a new ticket
router.post("/",(req,res) => {

    try {
        //Check whether the employee is  logged in 
        if (!req.session.user) {
            return res.status(401).json({
                message: "Please log in before submitting a ticket."
            });
        }

        // Collect information sent from the dashboard
        const {title,description,category,priority } = req.body;

        //Check that all fields have been completed
        if (!title || !description || !category || !priority) {
            return res.status(400).json({
                message: "Please complete all ticket fields."
            });
        }

        //Check that the priority is valid
        const validPriorities = ["High","Medium","Low"];

        if (!validPriorities.includes(priority)) {
            return res.status(400).json({
                message: "Invalid ticket priority."
            });
        }

        //Set the SLA time according to priority
        const slaHours = {
            High: 4,
            Medium: 24,
            Low: 72
        };

        //Calculate the ticket deadline
        const slaDueAt = new Date(
            Date.now() + slaHours[priority] * 60 * 60 *1000
        ).toISOString();

        //Save the ticket in the database
        const insertTicket = db.prepare(`
            INSERT INTO tickets
            (title,description,category,priority,created_by,sla_due_at)
            VALUES (?, ?, ?, ?, ?, ?)
        `);

        const result = insertTicket.run(
            title.trim(),
            description.trim(),
            category,
            priority,
            req.session.user.id,
            slaDueAt
        );

        //Send a success message
        res.status(201).json({
            message: "Ticket submitted successfully!",
            ticketId: result.lastInsertRowid
        });
    } catch (error) {
        console.error("Ticket submission error:", error);

        res.status(500).json({
            message: "Something went wrong while submitting your tickets."
        });
    }
});

//Get all tickets belonging to the logged-in employee

router.get("/",(req,res) => {

    try {
        //Check whether the employee is logged in
        if (!req.session.user) {
            return res.status(401).json({
                message: "Please log in to view your tickets."
            });
        }

        //Find tickets created by this employee
        const tickets = db.prepare(`
            SELECT *
            FROM tickets
            WHERE created_by = ?
            ORDER BY created_at DESC
            `).all(req.session.user.id);

            //Send the tickets back to the browser
            res.status(200).json(tickets);
    } catch (error) {
        console.error("Error retrieving tickets:", error);
        res.status(500).json({
            message:"Could not retrieve your tickets."
        });
    }
});


// GET TICKETS ASSIGNED TO THE LOGGED-IN TECHNICIAN

router.get("/assigned", (req, res) => {

    try {

        // Check whether the user is logged in
        if (!req.session.user) {
            return res.status(401).json({
                message: "Please log in first."
            });
        }

        // Check whether the user is a Technician
        if (req.session.user.role !== "Technician") {
            return res.status(403).json({
                message: "Access denied. Technicians only."
            });
        }

        // Retrieve tickets assigned to this Technician
        const tickets = db.prepare(`
            SELECT *
            FROM tickets
            WHERE assigned_to = ?
            ORDER BY created_at DESC
        `).all(req.session.user.id);

        // Send tickets back to the browser
        res.status(200).json(tickets);

    } catch (error) {

        console.error("Error retrieving assigned tickets:", error);

        res.status(500).json({
            message: "Could not retrieve assigned tickets."
        });
    }
});

// GET ALL TICKETS FOR THE ADMIN DASHBOARD

router.get("/all", (req, res) => {

    try {

        // Check whether the user is logged in
        if (!req.session.user) {
            return res.status(401).json({
                message: "Please log in first."
            });
        }

        // Check whether the user is an Admin
        if (req.session.user.role !== "Admin") {
            return res.status(403).json({
                message: "Access denied. Admins only."
            });
        }

        // Retrieve all tickets and the names of the people involved
        const tickets = db.prepare(`
            SELECT
                tickets.*,
                employees.full_name AS employee_name,
                technicians.full_name AS technician_name

            FROM tickets

            LEFT JOIN users AS employees
                ON tickets.created_by = employees.id

            LEFT JOIN users AS technicians
                ON tickets.assigned_to = technicians.id

            ORDER BY tickets.created_at DESC
        `).all();

        // Send all tickets back to the Admin Dashboard
        res.status(200).json(tickets);

    } catch (error) {

        console.error("Error retrieving all tickets:", error);

        res.status(500).json({
            message: "Could not retrieve all tickets."
        });
    }
});

 // ASSIGN A TICKET TO A TECHNICIAN

router.post("/:id/assign", (req, res) => {

    try {

        // Check whether the user is logged in
        if (!req.session.user) {
            return res.status(401).json({
                message: "Please log in first."
            });
        }

        // Only Admin users can assign tickets
        if (req.session.user.role !== "Admin") {
            return res.status(403).json({
                message: "Access denied. Admins only."
            });
        }

        // Get the ticket ID from the URL
        const ticketId = Number(req.params.id);

        // Get the selected Technician ID
        const { technician_id } = req.body;
        const technicianId = Number(technician_id);

        // Validate the IDs
        if (!Number.isInteger(ticketId) || ticketId <= 0 ||
            !Number.isInteger(technicianId) || technicianId <= 0) {

            return res.status(400).json({
                message: "Invalid ticket or technician ID."
            });
        }

        // Check whether the Technician exists
        const technician = db.prepare(`
            SELECT id FROM users
            WHERE id = ? AND role = 'Technician'
        `).get(technicianId);

        if (!technician) {
            return res.status(404).json({
                message: "Technician not found."
            });
        }

        // Find the ticket
        const ticket = db.prepare(`
            SELECT * FROM tickets WHERE id = ?
        `).get(ticketId);

        if (!ticket) {
            return res.status(404).json({
                message: "Ticket not found."
            });
        }

        // Do not assign closed or resolved tickets
        if (["Resolved", "Closed"].includes(ticket.status)) {
            return res.status(400).json({
                message: "Resolved or closed tickets cannot be assigned."
            });
        }

        // Update the ticket assignment and status
        const updateTicket = db.prepare(`
            UPDATE tickets
            SET assigned_to = ?, status = 'Assigned'
            WHERE id = ?
        `);

        updateTicket.run(technicianId, ticketId);

        // Record the status change in ticket history
        if (ticket.status !== "Assigned") {

            db.prepare(`
                INSERT INTO ticket_history
                (ticket_id, changed_by, old_status, new_status)
                VALUES (?, ?, ?, ?)
            `).run(
                ticketId,
                req.session.user.id,
                ticket.status,
                "Assigned"
            );

        }

        // Send a success message
        res.status(200).json({
            message: "Ticket assigned successfully!"
        });

    } catch (error) {

        console.error("Ticket assignment error:", error);

        res.status(500).json({
            message: "Could not assign the ticket."
        });

    }

});

// GET ALL TECHNICIANS FOR THE ADMIN DASHBOARD

router.get("/technicians", (req, res) => {

    try {

        // Check whether the user is logged in
        if (!req.session.user) {
            return res.status(401).json({
                message: "Please log in first."
            });
        }

        // Only Admin users can view the technician list
        if (req.session.user.role !== "Admin") {
            return res.status(403).json({
                message: "Access denied. Admins only."
            });
        }

        // Retrieve all registered Technicians
        const technicians = db.prepare(`
            SELECT id, full_name
            FROM users
            WHERE role = 'Technician'
            ORDER BY full_name ASC
        `).all();

        // Send the technicians to the browser
        res.status(200).json(technicians);

    } catch (error) {

        console.error("Error retrieving technicians:", error);

        res.status(500).json({
            message: "Could not retrieve technicians."
        });

    }

});


 // UPDATE THE STATUS OF AN ASSIGNED TICKET

router.put("/:id/status", (req, res) => {

    try {

        // Check whether the user is logged in
        if (!req.session.user) {
            return res.status(401).json({
                message: "Please log in first."
            });
        }

        // Only Technicians can update ticket statuses
        if (req.session.user.role !== "Technician") {
            return res.status(403).json({
                message: "Access denied. Technicians only."
            });
        }

        // Get the ticket ID from the URL
        const ticketId = Number(req.params.id);

        // Get the new status from the request
        const { status } = req.body;

        // List of allowed ticket statuses
        const validStatuses = [
            "Open",
            "Assigned",
            "In Progress",
            "Waiting on User",
            "Resolved",
            "Closed"
        ];

        // Check whether the ticket ID is valid
        if (!Number.isInteger(ticketId) || ticketId <= 0) {
            return res.status(400).json({
                message: "Invalid ticket ID."
            });
        }

        // Check whether the new status is valid
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid ticket status."
            });
        }

        // Find the ticket assigned to this Technician
        const ticket = db.prepare(`
            SELECT * FROM tickets
            WHERE id = ? AND assigned_to = ?
        `).get(ticketId, req.session.user.id);

        // Check whether the ticket exists
        if (!ticket) {
            return res.status(404).json({
                message: "Assigned ticket not found."
            });
        }

        // Do not change an already closed ticket
        if (ticket.status === "Closed") {
            return res.status(400).json({
                message: "Closed tickets cannot be updated."
            });
        }

        // Update the ticket status
        db.prepare(`
            UPDATE tickets
            SET status = ?,
                resolved_at = CASE
                    WHEN ? = 'Resolved' THEN CURRENT_TIMESTAMP
                    ELSE NULL
                END
            WHERE id = ?
        `).run(status, status, ticketId);

        // Record the status change in ticket history
        if (ticket.status !== status) {

            db.prepare(`
                INSERT INTO ticket_history
                (ticket_id, changed_by, old_status, new_status)
                VALUES (?, ?, ?, ?)
            `).run(
                ticketId,
                req.session.user.id,
                ticket.status,
                status
            );

        }

        // Send a success message
        res.status(200).json({
            message: "Ticket status updated successfully!"
        });

    } catch (error) {

        console.error("Ticket status update error:", error);

        res.status(500).json({
            message: "Could not update ticket status."
        });

    }

});

// ADD A COMMENT TO A TICKET
router.post("/:id/comments", (req, res) => {

    try {

        // Check whether the user is logged in
        if (!req.session.user) {
            return res.status(401).json({
                message: "Please log in first."
            });
        }

        // Get the ticket ID from the URL
        const ticketId = Number(req.params.id);

        // Get the comment from the request
        const { comment } = req.body;

        // Check that the comment is not empty
        if (!comment || !comment.trim()) {
            return res.status(400).json({
                message: "Please enter a comment."
            });
        }

        // Check that the ticket exists
        const ticket = db.prepare(`
            SELECT * FROM tickets WHERE id = ?
        `).get(ticketId);

        if (!ticket) {
            return res.status(404).json({
                message: "Ticket not found."
            });
        }

        // Check whether the user is allowed to comment
        const user = req.session.user;

        if (
            user.role === "Employee" && ticket.created_by !== user.id ||
            user.role === "Technician" && ticket.assigned_to !== user.id
        ) {
            return res.status(403).json({
                message: "You are not allowed to comment on this ticket."
            });
        }

        // Save the comment in the database
        db.prepare(`
            INSERT INTO comments (ticket_id, user_id, comment)
            VALUES (?, ?, ?)
        `).run(ticketId, user.id, comment.trim());

        // ALSO RECORD THE COMMENT IN TICKET HISTORY
db.prepare(`
    INSERT INTO ticket_history
    (ticket_id, changed_by, old_status, new_status, history_type, details)
    VALUES (?, ?, ?, ?, ?, ?)
`).run(
    ticketId,
    user.id,
    ticket.status,
    ticket.status,
    "Comment",
    comment.trim()
);

        // Send a success message
        res.status(201).json({
            message: "Comment added successfully!"
        });

    } catch (error) {

        console.error("Add comment error:", error);

        res.status(500).json({
            message: "Could not add comment."
        });

    }

});

// GET ALL COMMENTS FOR A TICKET
router.get("/:id/comments", (req, res) => {

    try {

        // Check whether the user is logged in
        if (!req.session.user) {
            return res.status(401).json({
                message: "Please log in first."
            });
        }

        // Get the ticket ID
        const ticketId = Number(req.params.id);

        // Find the ticket
        const ticket = db.prepare(`
            SELECT * FROM tickets WHERE id = ?
        `).get(ticketId);

        if (!ticket) {
            return res.status(404).json({
                message: "Ticket not found."
            });
        }

        // Check whether the user can view this ticket
        const user = req.session.user;

        if (
            user.role === "Employee" && ticket.created_by !== user.id ||
            user.role === "Technician" && ticket.assigned_to !== user.id
        ) {
            return res.status(403).json({
                message: "You are not allowed to view these comments."
            });
        }

        // Retrieve all comments and the names of their authors
        const comments = db.prepare(`
            SELECT
                comments.id,
                comments.comment,
                comments.created_at,
                users.full_name,
                users.role
            FROM comments
            JOIN users ON comments.user_id = users.id
            WHERE comments.ticket_id = ?
            ORDER BY comments.created_at ASC
        `).all(ticketId);

        // Send the comments to the browser
        res.status(200).json(comments);

    } catch (error) {

        console.error("Load comments error:", error);

        res.status(500).json({
            message: "Could not load comments."
        });

    }

});

// Export the ticket routes
module.exports = router;