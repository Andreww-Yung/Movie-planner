//Adds a new service using data from the input field
async function addService(){
    //Gets the service name without the white space
    const name = document.getElementById("newServiceName").value.trim();

    //If the names doesn't exists sends the client an error
    if(!name){
        alert("Service name must not be blank.");
        return;
    }

    //Sends a post request to the server to create a new service
    const res = await fetch("/services",{
        method:"POST",
        //Indicates a JSON body
        headers:{"Content-Type":"application/json"},
        //Converts data into a JSON string
        body:JSON.stringify({name})
    });

    //Checks if the request is successful
    if(res.ok){
        alert("Service added successfully.");
        //Reloads the page
        location.reload();
    }else{
        alert("Failed to add service.");
    }
}

//Deletes a service
async function deleteService(id){

    //Asks the user to confirm if they want to delete a service
    if(!confirm("Delete this service?")) return;

    //Sends a delete request to the server with a specific id
    const res = await fetch(`/services/${id}`,{
        method:"DELETE"
    });

    //Checks to see if the request was successful and reloads the page
    if(res.ok){
        alert("Service deleted successfully.");
        location.reload();
    }else{
        alert("Delete failed.");
    }
}