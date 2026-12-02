// Import Supertest
const request = require("supertest");

// Import our Express application
const app = require("../server");

// Import the database for test cleanup
const db = require("../database/db");

// TEST 1: Check that an unauthorised user cannot access account details
describe("Authentication Tests", () => {

    test("should prevent users from accessing their details when not logged in", async () => {

        // Send a request to the account details route
        const response = await request(app).get("/api/auth/me");

        // Check that the server returns status 401
        expect(response.status).toBe(401);

        // Check the error message
        expect(response.body.message).toBe("Please log in.");

    });

});
// TEST 2: Check that registration requires all fields
test("should reject registration when fields are missing", async () => {

    // Send registration information with missing fields
    const response = await request(app)
        .post("/api/auth/register")
        .send({
            full_name: "Test User",
            email: ""
        });

    // Check that the server returns status 400
    expect(response.status).toBe(400);

    // Check the error message
    expect(response.body.message).toBe("Please complete all fields.");

});
// TEST 3: Check that duplicate email addresses are rejected
test("should reject registration when email already exists", async () => {

    // Remove any previous test account
db.prepare("DELETE FROM users WHERE email = ?")
    .run("autotest@example.com");

    // First, register a test user
    await request(app)
        .post("/api/auth/register")
        .send({
            full_name: "Automation Test User",
            email: "autotest@example.com",
            password: "Test12345"
        });

    // Try to register another user with the same email
    const response = await request(app)
        .post("/api/auth/register")
        .send({
            full_name: "Another Test User",
            email: "autotest@example.com",
            password: "Test12345"
        });

    // Check that the server rejects the duplicate email
    expect(response.status).toBe(400);

    // Check the error message
    expect(response.body.message).toBe("This email is already registered.");

    // Remove the temporary test account
db.prepare("DELETE FROM users WHERE email = ?")
    .run("autotest@example.com");

});
// TEST 4: Check that a user can register successfully
test("should register a new employee successfully", async () => {

    // Remove any previous test account
    db.prepare("DELETE FROM users WHERE email = ?")
        .run("autotest@example.com");

    // Send valid registration information
    const response = await request(app)
        .post("/api/auth/register")
        .send({
            full_name: "Automation Test User",
            email: "autotest@example.com",
            password: "Test12345"
        });

    // Check that registration was successful
    expect(response.status).toBe(201);

    // Check the success message
    expect(response.body.message).toBe("Registration successful!");

    // Check that the new user has the Employee role
    const user = db.prepare(
        "SELECT * FROM users WHERE email = ?"
    ).get("autotest@example.com");

    expect(user.role).toBe("Employee");

    // Remove the temporary test account
    db.prepare("DELETE FROM users WHERE email = ?")
        .run("autotest@example.com");

});
// TEST 5: Check that passwords are stored as hashed passwords
test("should store passwords securely using hashing", async () => {

    // Remove any previous test account
    db.prepare("DELETE FROM users WHERE email = ?")
        .run("autotest@example.com");

    // Register a new test user
    await request(app)
        .post("/api/auth/register")
        .send({
            full_name: "Automation Test User",
            email: "autotest@example.com",
            password: "Test12345"
        });

    // Find the registered user in the database
    const user = db.prepare(
        "SELECT * FROM users WHERE email = ?"
    ).get("autotest@example.com");

    // Check that the stored password is not plain text
    expect(user.password).not.toBe("Test12345");

    // Check that the password is a bcrypt hash
    expect(user.password).toMatch(/^\$2[aby]\$/);

    // Remove the temporary test account
    db.prepare("DELETE FROM users WHERE email = ?")
        .run("autotest@example.com");

});
 // TEST 6: Check that a user can log in successfully
test("should allow a registered user to log in", async () => {

    // Remove any previous test account
    db.prepare("DELETE FROM users WHERE email = ?")
        .run("autotest@example.com");

    // Register a test user first
    await request(app)
        .post("/api/auth/register")
        .send({
            full_name: "Automation Test User",
            email: "autotest@example.com",
            password: "Test12345"
        });

    // Attempt to log in with the correct details
    const response = await request(app)
        .post("/api/auth/login")
        .send({
            email: "autotest@example.com",
            password: "Test12345"
        });

    // Check that login was successful
    expect(response.status).toBe(200);

    // Check the success message
    expect(response.body.message).toBe("Login successful!");

    // Check the user's details
    expect(response.body.user.email).toBe("autotest@example.com");

    // Check that the user has the Employee role
    expect(response.body.user.role).toBe("Employee");

    // Remove the temporary test account
    db.prepare("DELETE FROM users WHERE email = ?")
        .run("autotest@example.com");

});
// TEST 7: Check that incorrect passwords are rejected
test("should reject login with an incorrect password", async () => {

    // Remove any previous test account
    db.prepare("DELETE FROM users WHERE email = ?")
        .run("autotest@example.com");

    // Register a test user
    await request(app)
        .post("/api/auth/register")
        .send({
            full_name: "Automation Test User",
            email: "autotest@example.com",
            password: "Test12345"
        });

    // Attempt login with an incorrect password
    const response = await request(app)
        .post("/api/auth/login")
        .send({
            email: "autotest@example.com",
            password: "WrongPassword"
        });

    // Check that login is rejected
    expect(response.status).toBe(401);

    // Check the error message
    expect(response.body.message).toBe("Invalid email or password.");

    // Remove the temporary test account
    db.prepare("DELETE FROM users WHERE email = ?")
        .run("autotest@example.com");

});

// TEST 8: Check that unregistered email addresses are rejected
test("should reject login with an unknown email address", async () => {

    // Attempt to log in using an email that does not exist
    const response = await request(app)
        .post("/api/auth/login")
        .send({
            email: "unknown@example.com",
            password: "Test12345"
        });

    // Check that login is rejected
    expect(response.status).toBe(401);

    // Check the error message
    expect(response.body.message).toBe("Invaild email or password.");

});
// TEST 9: Check that logged-in users can access their details
test("should return the details of a logged-in user", async () => {

    // Remove any previous test account
    db.prepare("DELETE FROM users WHERE email = ?")
        .run("autotest@example.com");

    // Register a test user
    await request(app)
        .post("/api/auth/register")
        .send({
            full_name: "Automation Test User",
            email: "autotest@example.com",
            password: "Test12345"
        });

    // Create an agent to remember the login session
    const agent = request.agent(app);

    // Log in
    await agent
        .post("/api/auth/login")
        .send({
            email: "autotest@example.com",
            password: "Test12345"
        });

    // Request the logged-in user's details
    const response = await agent.get("/api/auth/me");

    // Check that the request was successful
    expect(response.status).toBe(200);

    // Check the returned user information
    expect(response.body.full_name).toBe("Automation Test User");
    expect(response.body.email).toBe("autotest@example.com");
    expect(response.body.role).toBe("Employee");

    // Remove the temporary test account
    db.prepare("DELETE FROM users WHERE email = ?")
        .run("autotest@example.com");

});

// TEST 10: Check that a logged-in user can log out
test("should allow a user to log out successfully", async () => {

    // Create an agent to remember the login session
    const agent = request.agent(app);

    // Log in using the seeded test technician account
    await agent
        .post("/api/auth/login")
        .send({
            email: "technician@test.com",
            password: "Tech12345"
        });

    // Log out
    const response = await agent.post("/api/auth/logout");

    // Check that logout was successful
    expect(response.status).toBe(200);

    // Check the success message
    expect(response.body.message).toBe("Logout successful!");

    // Check that the user is no longer logged in
    const accountResponse = await agent.get("/api/auth/me");

    expect(accountResponse.status).toBe(401);

});