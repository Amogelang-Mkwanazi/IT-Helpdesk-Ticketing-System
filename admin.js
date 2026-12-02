// Store all technicians in this variable
let technicians = [];

// Load tickets and technicians when the page opens
document.addEventListener("DOMContentLoaded", function() {
    loadAllTickets();
});

// GET ALL TICKETS AND TECHNICIANS
async function loadAllTickets() {
    try {
        // Request all tickets
        const ticketResponse = await fetch("/api/tickets/all");
        const tickets = await ticketResponse.json();

        if (!ticketResponse.ok) {
            throw new Error(tickets.message || "Could not load tickets.");
        }

        // Request all technicians
        const technicianResponse = await fetch("/api/tickets/technicians");
        technicians = await technicianResponse.json();

        if (!technicianResponse.ok) {
            throw new Error(technicians.message || "Could not load technicians.");
        }

        // Update dashboard numbers
        updateTicketSummary(tickets);

        // Display tickets in the table
        displayAllTickets(tickets);
// Generate the helpdesk reports
generateReports(tickets);


    } catch (error) {
        console.error("Error loading dashboard:", error);

        document.getElementById("ticketsContainer").textContent =
            "Could not load dashboard information. Please try again.";
    }
}

// UPDATE THE DASHBOARD SUMMARY CARDS
function updateTicketSummary(tickets) {
    document.getElementById("totalTickets").textContent = tickets.length;

    document.getElementById("openTickets").textContent =
        tickets.filter(ticket => ticket.status === "Open").length;

    document.getElementById("inProgressTickets").textContent =
        tickets.filter(ticket => ticket.status === "In Progress").length;

    document.getElementById("resolvedTickets").textContent =
        tickets.filter(ticket => ticket.status === "Resolved").length;
}

// DISPLAY ALL TICKETS
function displayAllTickets(tickets) {
    const container = document.getElementById("ticketsContainer");

    if (tickets.length === 0) {
        container.textContent = "No helpdesk tickets have been submitted yet.";
        return;
    }

    let tableHTML = `
        <table>
            <thead>
                <tr>
                    <th>Ticket ID</th>
                    <th>Title</th>
                    <th>Employee</th>
                    <th>Technician</th>
                    <th>Category</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>SLA Deadline</th>
                    <th>Assign</th>
                </tr>
            </thead>
            <tbody>
    `;

    tickets.forEach(ticket => {

        // Check whether the ticket is overdue
        const isOverdue = ticket.sla_due_at &&
            new Date(ticket.sla_due_at) < new Date() &&
            !["Resolved", "Closed"].includes(ticket.status);

        // Create technician dropdown options
        let technicianOptions = `
            <option value="">Choose technician</option>
        `;

        technicians.forEach(technician => {
            const selected =
                ticket.assigned_to === technician.id ? "selected" : "";

            technicianOptions += `
                <option value="${technician.id}" ${selected}>
                    ${escapeHTML(technician.full_name)}
                </option>
            `;
        });

        // Add the ticket to the table
        tableHTML += `
            <tr>
                <td>${ticket.id}</td>
                <td>${escapeHTML(ticket.title)}</td>
                <td>${escapeHTML(ticket.employee_name || "Unknown")}</td>
                <td>${escapeHTML(ticket.technician_name || "Not assigned")}</td>
                <td>${escapeHTML(ticket.category)}</td>
                <td>${escapeHTML(ticket.priority)}</td>
                <td>${escapeHTML(ticket.status)}</td>
                <td>
                    ${ticket.sla_due_at
                        ? new Date(ticket.sla_due_at).toLocaleString()
                        : "Not set"}
                    ${isOverdue ? " (OVERDUE)" : ""}
                </td>
                <td>
                    <select id="technician-${ticket.id}"
                        ${["Resolved", "Closed"].includes(ticket.status) ? "disabled" : ""}>
                        ${technicianOptions}
                    </select>

                    <button
                        onclick="assignTicket(${ticket.id})"
                        ${["Resolved", "Closed"].includes(ticket.status) ? "disabled" : ""}>
                        Assign
                    </button>
                </td>
            </tr>
        `;
    });

    tableHTML += `
            </tbody>
        </table>
    `;

    container.innerHTML = tableHTML;
}

// ASSIGN A TICKET TO A TECHNICIAN
async function assignTicket(ticketId) {
    const selectedTechnician =
        document.getElementById("technician-" + ticketId).value;

    if (!selectedTechnician) {
        alert("Please choose a technician first.");
        return;
    }

    try {
        const response = await fetch(`/api/tickets/${ticketId}/assign`, {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                technician_id: Number(selectedTechnician)
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Could not assign ticket.");
        }

        alert("Ticket assigned successfully!");

        // Reload tickets to show the new assignment
        loadAllTickets();

    } catch (error) {
        console.error("Assignment error:", error);
        alert(error.message);
    }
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
// GENERATE ALL HELPDESK REPORTS
function generateReports(tickets) {

    // Generate each individual report
    generateTechnicianReport(tickets);

    generateResolutionReport(tickets);

    generateCategoryReport(tickets);

}

// GENERATE OPEN TICKETS PER TECHNICIAN REPORT
function generateTechnicianReport(tickets) {

    // Find the report area in our HTML
    const report = document.getElementById("technicianReport");

    // Get all tickets that are still being handled
    const openTickets = tickets.filter(ticket =>
        ["Assigned", "In Progress", "Waiting on User"].includes(ticket.status)
    );

    // Check whether any tickets are being handled
    if (openTickets.length === 0) {
        report.innerHTML = "<p>No active tickets available.</p>";
        return;
    }

    // Create an empty object to store technician ticket counts
    const technicianCounts = {};

    // Count tickets assigned to each technician
    openTickets.forEach(ticket => {

        const technicianName = ticket.technician_name || "Not Assigned";

        // Add one to the technician's count
        if (technicianCounts[technicianName]) {
            technicianCounts[technicianName]++;
        } else {
            technicianCounts[technicianName] = 1;
        }

    });

    // Create a table to display the results
    let tableHTML = `
        <table>
            <thead>
                <tr>
                    <th>Technician</th>
                    <th>Active Tickets</th>
                </tr>
            </thead>
            <tbody>
    `;

    // Add each technician and their ticket count
    for (const technician in technicianCounts) {

        tableHTML += `
            <tr>
                <td>${escapeHTML(technician)}</td>
                <td>${technicianCounts[technician]}</td>
            </tr>
        `;

    }

    tableHTML += `
            </tbody>
        </table>
    `;

    // Display the completed report
    report.innerHTML = tableHTML;

}// GENERATE AVERAGE RESOLUTION TIME REPORT
function generateResolutionReport(tickets) {

    // Find the report area in our HTML
    const report = document.getElementById("resolutionReport");

    // Get only tickets that have been resolved
    const resolvedTickets = tickets.filter(ticket =>
        ticket.resolved_at && ticket.status === "Resolved"
    );

    // Check whether there are resolved tickets
    if (resolvedTickets.length === 0) {
        report.innerHTML = "<p>No resolved tickets available yet.</p>";
        return;
    }

    // Store the total resolution time
    let totalResolutionTime = 0;

    // Calculate the resolution time for every ticket
    resolvedTickets.forEach(ticket => {

        const createdDate = new Date(ticket.created_at);
        const resolvedDate = new Date(ticket.resolved_at);

        // Calculate the difference in milliseconds
        const difference = resolvedDate - createdDate;

        // Convert milliseconds into hours
        const hours = difference / (1000 * 60 * 60);

        totalResolutionTime += hours;

    });

    // Calculate the average resolution time
    const averageHours = totalResolutionTime / resolvedTickets.length;

    // Convert hours into days and remaining hours
    const days = Math.floor(averageHours / 24);
    const hours = Math.round(averageHours % 24);

    // Display the result
    report.innerHTML = `
        <p><strong>Resolved Tickets:</strong> ${resolvedTickets.length}</p>
        <p><strong>Average Resolution Time:</strong>
        ${days} days and ${hours} hours</p>
    `;

}
// GENERATE TICKETS BY CATEGORY REPORT
function generateCategoryReport(tickets) {

    // Find the report area in our HTML
    const report = document.getElementById("categoryReport");

    // Create an object to store category counts
    const categoryCounts = {};

    // Count tickets belonging to each category
    tickets.forEach(ticket => {

        const category = ticket.category;

        if (categoryCounts[category]) {
            categoryCounts[category]++;
        } else {
            categoryCounts[category] = 1;
        }

    });

    // Check whether tickets exist
    if (tickets.length === 0) {
        report.innerHTML = "<p>No tickets available.</p>";
        return;
    }

    // Create a table for the report
    let tableHTML = `
        <table>
            <thead>
                <tr>
                    <th>Category</th>
                    <th>Number of Tickets</th>
                </tr>
            </thead>
            <tbody>
    `;

    // Display each category and its ticket count
    for (const category in categoryCounts) {

        tableHTML += `
            <tr>
                <td>${escapeHTML(category)}</td>
                <td>${categoryCounts[category]}</td>
            </tr>
        `;

    }

    tableHTML += `
            </tbody>
        </table>
    `;

    // Display the completed report
    report.innerHTML = tableHTML;

}