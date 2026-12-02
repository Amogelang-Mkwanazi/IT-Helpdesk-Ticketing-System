// LOGOUT FUNCTION
window.logout = async function() {
    try {
        const response = await fetch("/api/auth/logout", {
            method: "POST"
        });

        const result = await response.json();

        alert(result.message);

        if (response.ok) {
            window.location.href = "index.html";
        }

    } catch (error) {
        console.error("Logout error:", error);
        alert("Could not log out. Please try again.");
    }
};