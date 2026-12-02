// CHECK THE LOGGED-IN TECHNICIAN
async function loadTechnicianDetails() {

    try {

        // Ask the server for the logged-in user's details
        const response = await fetch("/api/auth/me");

        // If the user is not logged in, return to login page
        if (!response.ok) {
            window.location.href = "index.html";
            return;
        }

        // Convert the server response into JavaScript data
        const user = await response.json();

        // Check whether the logged-in user is a technician
        if (user.role !== "Technician") {
            alert("Access denied. This page is for technicians only.");

            window.location.href = "index.html";
            return;
        }

        // Display the technician's name
        document.getElementById("welcomeMessage").textContent =
            "Welcome, " + user.full_name + "!";

        // Load tickets assigned to this technician
        loadAssignedTickets();

    } catch (error) {

        console.error("Error loading technician details:", error);

    }
}


// LOAD TICKETS ASSIGNED TO THE TECHNICIAN
async function loadAssignedTickets() {

    try {

        // Request tickets assigned to the logged-in technician
        const response = await fetch("/api/tickets/assigned");

        // Convert the response into JavaScript data
        const tickets = await response.json();

        // Check whether the request was successful
        if (!response.ok) {
            throw new Error(tickets.message || "Could not load assigned tickets.");
        }

        // Display the tickets
        displayAssignedTickets(tickets);

    } catch (error) {

        console.error("Error loading assigned tickets:", error);

        document.getElementById("technicianTicketsList").innerHTML =
            "<tr><td colspan='6'>Could not load assigned tickets.</td></tr>";

    }
}


// DISPLAY ASSIGNED TICKETS IN THE TABLE
function displayAssignedTickets(tickets) {

    // Find the table body in technician.html
    const tableBody = document.getElementById("technicianTicketsList");

    // Clear existing table information
    tableBody.innerHTML = "";

    // GET THE TICKET COMMENTS DROPDOWN
const commentTicketSelect = document.getElementById("commentTicketSelect");

// Clear the dropdown before adding tickets
commentTicketSelect.innerHTML = `
    <option value="">Select a ticket</option>
`;

// Add each assigned ticket to the dropdown
tickets.forEach(ticket => {

    const option = document.createElement("option");

    option.value = ticket.id;

    option.textContent = "Ticket #" + ticket.id + " - " + ticket.title;

    commentTicketSelect.appendChild(option);

});

    // Check whether the technician has any assigned tickets
    if (tickets.length === 0) {

        tableBody.innerHTML =
            "<tr><td colspan='6'>No tickets have been assigned to you yet.</td></tr>";

        return;
    }

    // Loop through every assigned ticket
    tickets.forEach(ticket => {

        // Create a new table row
        const row = document.createElement("tr");

        // Add ticket information to the row
                row.innerHTML = `
    <td>${ticket.id}</td>
    <td>${escapeHTML(ticket.title)}</td>
    <td>${escapeHTML(ticket.category)}</td>
    <td>${escapeHTML(ticket.priority)}</td>
    <td>${escapeHTML(ticket.status)}</td>
    <td>${new Date(ticket.created_at).toLocaleString()}</td>

    <td>
        <select id="status-${ticket.id}">
            <option value="Assigned" ${ticket.status === "Assigned" ? "selected" : ""}>Assigned</option>
            <option value="In Progress" ${ticket.status === "In Progress" ? "selected" : ""}>In Progress</option>
            <option value="Waiting on User" ${ticket.status === "Waiting on User" ? "selected" : ""}>Waiting on User</option>
            <option value="Resolved" ${ticket.status === "Resolved" ? "selected" : ""}>Resolved</option>
        </select>

        <button type="button" onclick="updateTicketStatus(${ticket.id})">
            Update
        </button>
    </td>
`;

        // Add the row to the table
        tableBody.appendChild(row);

    });

}


// PROTECT TEXT FROM HTML INJECTION
function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, function(character) {

        const characters = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return characters[character];

    });

}

// UPDATE THE STATUS OF A TICKET
async function updateTicketStatus(ticketId) {

    try {

        // Get the status selected from the dropdown
        const selectedStatus = document.getElementById("status-" + ticketId).value;

        // Send the new status to the server
        const response = await fetch("/api/tickets/" + ticketId + "/status", {

            method: "PUT",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                status: selectedStatus
            })

        });

        // Convert the server response into JavaScript data
        const result = await response.json();

        // Check whether the update was successful
        if (!response.ok) {
            alert(result.message);
            return;
        }

        // Show a success message
        alert("Ticket status updated successfully!");

        // Reload the tickets to display the new status
        loadAssignedTickets();

    } catch (error) {

        console.error("Error updating ticket status:", error);

        alert("Something went wrong while updating the ticket.");

    }
}

// LISTEN FOR A TICKET SELECTION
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

// LOAD COMMENTS FOR A SELECTED TICKET
async function loadComments(ticketId) {

    try {

        // Ask the server for comments belonging to this ticket
        const response = await fetch("/api/tickets/" + ticketId + "/comments");

        // Convert the response into JavaScript data
        const comments = await response.json();

        // Check whether the request was successful
        if (!response.ok) {
            throw new Error(comments.message || "Could not load comments.");
        }

        // Get the comments display area
        const commentsList = document.getElementById("commentsList");

        // Clear the previous comments
        commentsList.innerHTML = "";

        // Check whether the ticket has comments
        if (comments.length === 0) {

            commentsList.innerHTML = "<p>No comments yet.</p>";

            return;
        }

        // Display each comment
        comments.forEach(comment => {

            const commentBox = document.createElement("div");

            commentBox.innerHTML = `
                <p><strong>${escapeHTML(comment.full_name)}</strong>
                (${escapeHTML(comment.role)})</p>

                <p>${escapeHTML(comment.comment)}</p>

                <small>${new Date(comment.created_at).toLocaleString()}</small>

                <hr>
            `;

            commentsList.appendChild(commentBox);

        });

    } catch (error) {

        console.error("Error loading comments:", error);

        document.getElementById("commentsList").innerHTML =
            "<p>Could not load comments.</p>";

    }

}

// ADD A COMMENT TO A TICKET
async function addComment() {

    try {

        // Get the selected ticket ID
        const ticketId = document.getElementById("commentTicketSelect").value;

        // Get the comment typed by the technician
        const comment = document.getElementById("newComment").value;

        // Check whether a ticket was selected
        if (ticketId === "") {
            alert("Please select a ticket first.");
            return;
        }

        // Check whether the comment is empty
        if (comment.trim() === "") {
            alert("Please write a comment first.");
            return;
        }

        // Send the comment to the server
        const response = await fetch("/api/tickets/" + ticketId + "/comments", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                comment: comment
            })

        });

        // Convert the server response into JavaScript data
        const result = await response.json();

        // Check whether the comment was saved
        if (!response.ok) {
            alert(result.message);
            return;
        }

        // Show a success message
        alert("Comment added successfully!");

        // Clear the comment text box
        document.getElementById("newComment").value = "";

        // Reload the comments
        loadComments(ticketId);

    } catch (error) {

        console.error("Error adding comment:", error);

        alert("Something went wrong while adding the comment.");

    }

}
// RUN THE FUNCTION WHEN THE PAGE OPENS
loadTechnicianDetails();
