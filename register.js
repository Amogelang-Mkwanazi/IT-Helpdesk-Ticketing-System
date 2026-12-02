//Find the registration form in our HTML
const registerForm = document.getElementById("registerForm");

//Listen for when the employee submits the form
registerForm.addEventListener("submit",async function (event) {

    //Stop the page from refreshing
    event.preventDefault();

    //Collect the information entered by the employee
    const full_name = document.getElementById("full_name").value;
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    try {
        //send the information to our registration API
        const response = await fetch("/api/auth/register",{

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                full_name: full_name,
                email:email,
                password:password
            })
        });

        //Convert the server respone into JSON
        const result = await  response.json();

        //Display the servers response
        alert(result.message);

        //If registration is successful,go to login page
        if (response.ok) {
            window.location.href = "index.html";
        }
    } catch (error) {
        
        //Display an error if the server cannot be reached
        console.error("Registration error:", error);

        alert("Could not connect to the server. Please try again.")
    }
    
});
console.log("Registration JavaScript is working!");