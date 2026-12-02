// Find the login form in our HTML
const loginForm = document.getElementById("loginForm");

// Listen for when the employee submits the form
loginForm.addEventListener("submit", async function(event) {

    // Stop the page from refreshing
    event.preventDefault();

    // Collect the email and password
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    try {
        // Send the login details to our server
        const response = await fetch("/api/auth/login", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                email: email,
                password: password
            })
        });

        // Convert the server response into JSON
        const result = await response.json();

        // Display the server's message
        alert(result.message);

    if (response.ok) {

    console.log("Logged in user:", result.user);

    // Check the user's role
    if (result.user.role === "Technician") {

        // Open the Technician Dashboard
        window.location.href = "technician.html";

    } else if (result.user.role === "Admin") {

        // Open the Admin Dashboard
        window.location.href = "admin.html";

    } else {

        // Open the Employee Dashboard
        window.location.href = "dashboard.html";

    }
}
    } catch (error) {

        // Display an error if the server cannot be reached
        console.error("Login error:", error);

        alert("Could not connect to the server. Please try again.");
    }
});

// LOGOUT FUNCTION
async function logout() {

    try {

        // Send a logout request to the server
        const response = await fetch("/api/auth/logout", {
            method: "POST"
        });

        // Convert the server response into JSON
        const result = await response.json();

        // Display the logout message
        alert(result.message);

        // Return to the login page
        if (response.ok) {
            window.location.href = "index.html";
        }

    } catch (error) {

        console.error("Logout error:", error);

        alert("Could not log out. Please try again.");
    }
}
