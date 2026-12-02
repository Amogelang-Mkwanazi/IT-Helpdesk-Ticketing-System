const request = require("supertest");
const app = require("../server");
const db = require("../databse/db");
// TICKET MANAGEMENT TESTS
describe("Ticket Management Tests", () => {
    
       // CLEAN UP TEMPORARY TEST DATA AFTER EACH TEST
    afterEach(() => {

        // Find the temporary employee
        const user = db.prepare(`
            SELECT id FROM users
            WHERE email = ?
        `).get("tickettest@example.com");

        if (user) {

            // Find tickets created by the temporary employee
            const tickets = db.prepare(`
                SELECT id FROM tickets
                WHERE created_by = ?
            `).all(user.id);

            // Remove comments and history belonging to those tickets
            tickets.forEach(ticket => {

                db.prepare(`
                    DELETE FROM comments
                    WHERE ticket_id = ?
                `).run(ticket.id);

                db.prepare(`
                    DELETE FROM ticket_history
                    WHERE ticket_id = ?
                `).run(ticket.id);

            });

            // Remove the temporary tickets
            db.prepare(`
                DELETE FROM tickets
                WHERE created_by = ?
            `).run(user.id);

            // Remove the temporary employee
            db.prepare(`
                DELETE FROM users
                WHERE id = ?
            `).run(user.id);

        }

    }); 
    
    // TEST 1: Prevent users who are not logged in from creating tickets
    test("should prevent an unauthenticated user from creating a ticket", async () => {

        const response = await request(app)
            .post("/api/tickets")
            .send({
                title: "Computer problem",
                description: "My computer is not switching on.",
                category: "Hardware",
                priority: "High"
            });

        expect(response.status).toBe(401);

        expect(response.body.message).toBe(
            "Please log in before submitting a ticket."
        );

    });

});

    // TEST 2: Allow a logged-in employee to create a ticket
    test("should allow an employee to create a ticket", async () => {

        // Create a temporary employee account
        const email = "tickettest@example.com";

        const registerResponse = await request(app)
            .post("/api/auth/register")
            .send({
                full_name: "Ticket Test Employee",
                email: email,
                password: "Test12345"
            });

        expect(registerResponse.status).toBe(201);

        // Log in as the employee
        const agent = request.agent(app);

        const loginResponse = await agent
            .post("/api/auth/login")
            .send({
                email: email,
                password: "Test12345"
            });

        expect(loginResponse.status).toBe(200);

        // Submit a new ticket
        const ticketResponse = await agent
            .post("/api/tickets")
            .send({
                title: "Computer problem",
                description: "My computer is not switching on.",
                category: "Hardware",
                priority: "High"
            });

        // Check whether the ticket was created successfully
        expect(ticketResponse.status).toBe(201);

        expect(ticketResponse.body.message).toBe(
            "Ticket submitted successfully!"
        );

        // Check that a ticket ID was returned
        expect(ticketResponse.body.ticketId).toBeDefined();

    });
