const db = require("./db");
const bcrypt = require("bcryptjs");

// CREATE TEST USERS
async function seedUsers() {

    // Technician account details
    const technicianName = "Test Technician";
    const technicianEmail = "technician@test.com";
    const technicianPassword = "Tech12345";

    // Admin account details
    const adminName = "Test Admin";
    const adminEmail = "admin@test.com";
    const adminPassword = "Admin12345";

    // Hash the passwords before saving them
    const technicianHashedPassword =
        await bcrypt.hash(technicianPassword, 10);

    const adminHashedPassword =
        await bcrypt.hash(adminPassword, 10);

    // Prepare the SQL command to insert users
    const insertUser = db.prepare(`
        INSERT INTO users (full_name, email, password, role)
        VALUES (?, ?, ?, ?)
    `);

    // Check whether the Technician account already exists
    const existingTechnician = db.prepare(
        "SELECT id FROM users WHERE email = ?"
    ).get(technicianEmail);

    if (!existingTechnician) {
        insertUser.run(
            technicianName,
            technicianEmail,
            technicianHashedPassword,
            "Technician"
        );

        console.log("Technician account created!");
    } else {
        console.log("Technician account already exists.");
    }

    // Check whether the Admin account already exists
    const existingAdmin = db.prepare(
        "SELECT id FROM users WHERE email = ?"
    ).get(adminEmail);

    if (!existingAdmin) {
        insertUser.run(
            adminName,
            adminEmail,
            adminHashedPassword,
            "Admin"
        );

        console.log("Admin account created!");
    } else {
        console.log("Admin account already exists.");
    }

    console.log("Database seeding completed!");
    
    db.close();
}

// Run the seed function
seedUsers().catch(error => {
    console.error("Error creating test users:", error);
    db.close();
});
