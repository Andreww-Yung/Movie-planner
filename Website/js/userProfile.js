//Saves the changes of a user profile
function saveChanges() {
    //DOM elements
    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    const privacy = document.getElementById("privacy").checked;

    //Checks to see if the fields have elements in them
    if (!username || !password || !confirmPassword) {
        alert("All fields are required");
        return;
    }

    //Makes sure the passwords match
    if (password !== confirmPassword) {
        alert("Passwords do not match");
        return;
    }

    //Sends the information to the server
    fetch(window.location.pathname, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({username, password, privacy})
    })
    .then(res => res.json())
    
    //Sends the client a message depending on if the operation was successful or not
    .then(() => {
        alert("Profile updated successfully");
    })
    .catch(() => {
        alert("Error updating profile");
    });
}