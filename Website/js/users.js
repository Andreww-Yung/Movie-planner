//Deletes a user
function deleteUser(id) {
    //Confirms they want to delete this user
    if (!confirm("Delete this user?")) return;

    //Sends a delete request to the server with the user id
    fetch("/users/" + id, {
        method: "DELETE"
    })
    .then(res => res.json())
    
    //Sends the client a alert depending on whether the deletion was successful or not
    .then(() => {
        alert("User deleted");
        location.reload();
    })
    .catch(() => alert("Error deleting user"));
}