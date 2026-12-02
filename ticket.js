// GET THE LOGGED-IN USER'S DETAILS
async function loadUserDetails() {
    try {
        const response = await fetch("/api/auth/me");

        if (!response.ok) {
            window.location.href = "index.html";
            return;
        }

        const user = await response.json();

        document.getElementById("welcomeMessage").textContent =
            "Welcome, " + user.full_name + "!";

    } catch (error) {
        console.error("Error loading user details:", error);
    }
}

loadUserDetails();
// Find the ticket form in our HTML
const ticketForm = document.getElementById("ticketForm");

// Listen for when the employee submits a ticket
ticketForm.addEventListener("submit", async function(event) {

    // Stop the page from refreshing
    event.preventDefault();

    // Collect the information entered by the employee
    const title = document.getElementById("title").value;
    const description = document.getElementById("description").value;
    const category = document.getElementById("category").value;
    const priority = document.getElementById("priority").value;

    try {

        // Send the ticket information to our server
        const response = await fetch("/api/tickets", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                title: title,
                description: description,
                category: category,
                priority: priority
            })
        });

        // Convert the server response into JSON
        const result = await response.json();

        // Display the server's message
        alert(result.message);

        // Clear the form if the ticket was saved
        if (response.ok) {
            ticketForm.reset();
        }

    } catch (error) {

        // Display an error if the server cannot be reached
        console.error("Ticket submission error:", error);

        alert("Could not connect to the server. Please try again.");
    }
});

//Function to load the employees tickets
async function loadTickets() {

    try {
        // Ask the server for the employees tickets
        const response = await fetch("/api/tickets");

        //Convert the response into JSON 
        const tickets = await response.json();
        // Check whether the server returned a successful response
if (!response.ok) {
    throw new Error("Could not load your tickets.");
}

        //Find the table body in our HTML
        const ticketsList = document.getElementById("ticketsList");

        // Find the comments dropdown in our HTML
const commentTicketSelect = document.getElementById("commentTicketSelect");

// Clear the dropdown before adding tickets
commentTicketSelect.innerHTML = `
    <option value="">Select a ticket</option>
`;

        //Clear any existing information
        ticketsList.innerHTML = "";

         // Check whether the employee has submitted tickets
        if (tickets.length === 0) {

            ticketsList.innerHTML = `
                <tr>
                    <td colspan="6">You have not submitted any tickets yet.</td>
                </tr>
            `;

            return;
        }

        // Display each ticket inside the table
        tickets.forEach(function(ticket) {

            const row = document.createElement("tr");

            row.innerHTML = `
                <td>${ticket.id}</td>
                <td>${ticket.title}</td>
                <td>${ticket.category}</td>
                <td>${ticket.priority}</td>
                <td>${ticket.status}</td>
                <td>${new Date(ticket.created_at).toLocaleString()}</td>
            `;

            ticketsList.appendChild(row);
            // Add the ticket to the comments dropdown
const option = document.createElement("option");

option.value = ticket.id;
option.textContent = `Ticket #${ticket.id} - ${ticket.title}`;

commentTicketSelect.appendChild(option);

        });

    } catch (error) {

        console.error("Error loading tickets:", error);

    }
}

// Load tickets when the dashboard opens
loadTickets();
// Listen for when the employee selects a ticket
document.getElementById("commentTicketSelect").addEventListener("change", function() {

    // Get the selected ticket ID
    const ticketId = this.value;

    // Check whether a ticket was selected
    if (ticketId === "") {
        document.getElementById("commentsList").innerHTML =
            "<p>No ticket selected.</p>";

        return;
    }

    // Load comments for the selected ticket
    loadComments(ticketId);

});

// FUNCTION TO LOAD COMMENTS FOR A SELECTED TICKET
async function loadComments(ticketId) {

    try {

        // Ask the server to retrieve comments for this ticket
        const response = await fetch(`/api/tickets/${ticketId}/comments`);

        // Convert the response into JSON
        const comments = await response.json();

        // Find the comments section in our HTML
        const commentsList = document.getElementById("commentsList");

        // Clear the previous comments
        commentsList.innerHTML = "";

        // Check whether the ticket has any comments
        if (comments.length === 0) {

            commentsList.innerHTML = "<p>No comments yet.</p>";

            return;
        }

        // Display each comment
        comments.forEach(function(comment) {

            const commentElement = document.createElement("div");

            commentElement.innerHTML = `
                <p><strong>${comment.full_name}</strong> (${comment.role})</p>
                <p>${comment.comment}</p>
                <small>${new Date(comment.created_at).toLocaleString()}</small>
                <hr>
            `;

            commentsList.appendChild(commentElement);

        });

    } catch (error) {

        console.error("Error loading comments:", error);

    }
}
// FUNCTION TO ADD A COMMENT TO A TICKET
async function addComment() {

    // Get the selected ticket ID
    const ticketId = document.getElementById("commentTicketSelect").value;

    // Get the comment entered by the employee
    const comment = document.getElementById("newComment").value;

    // Check whether a ticket was selected
    if (ticketId === "") {
        alert("Please select a ticket first.");
        return;
    }

    // Check whether the comment is empty
    if (comment.trim() === "") {
        alert("Please enter a comment.");
        return;
    }

    try {

        // Send the comment to the server
        const response = await fetch(`/api/tickets/${ticketId}/comments`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                comment: comment
            })

        });

        // Convert the server response into JSON
        const result = await response.json();

        // Display the server's message
        alert(result.message);

        // If the comment was saved successfully
        if (response.ok) {

            // Clear the comment box
            document.getElementById("newComment").value = "";

            // Reload the comments
            loadComments(ticketId);

        }

    } catch (error) {

        console.error("Error adding comment:", error);

        alert("Could not connect to the server. Please try again.");

    }
}

