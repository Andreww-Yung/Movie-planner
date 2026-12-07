//Function to update a existing service
async function saveService(id){
    //Gets updated values from the input fields
    const name = document.getElementById("serviceName").value;
    const serviceFee = document.getElementById("serviceFee").value;
    const minOrder = document.getElementById("minOrder").value;

    //Send a PUT request to update the service
    const res = await fetch(`/services/${id}`,{
        method:"PUT",
        headers:{"Content-Type":"application/json"},
        //Sends the updated data
        body:JSON.stringify({name,serviceFee,minOrder})
    });

    //Checks to see if the update was successful 
    if(res.ok){
        alert("Changes saved.");
    }else{
        alert("Failed to save changes.");
    }
}

//Function to add a new genre to a service
async function addGenre(id){
    //Gets the genre name witout whitespace
    const genre = document.getElementById("genreName").value.trim();

    //Makes sure there is a genre inputted
    if(!genre){
        alert("Genre name cannot be blank.");
        return;
    }

    //Sends a POST request to the server
    const res = await fetch(`/services/${id}/genres`,{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({genre})
    });

    //Checks to make sure the request was successful
    if(res.ok){
        alert("Genre added.");
        location.reload();
    }else{
        alert("Failed to add genre.");
    }
}

//Function to add a movie to a selected genre
async function addMovie(id){

    //Gets data from the inputs
    const genre = document.getElementById("genreSelect").value;
    const title = document.getElementById("movieTitle").value;
    const description = document.getElementById("movieDesc").value;
    const year = document.getElementById("movieYear").value;
    const price = document.getElementById("moviePrice").value;

    //Makes sure all the fields have valid inputs
    if(!title || !description || !year || !price){
        alert("All movie fields are required.");
        return;
    }

    //Sends a POST request to the server to create a new movie
    const res = await fetch(`/services/${id}/movies`,{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({genre, movie:{title,description,year,price}})
    });

    //Checks to make sure the request was successful
    if(res.ok){
        alert("Movie added.");
        location.reload();
    }else{
        alert("Failed to add movie.");
    }
}

//Deletes a movie
async function deleteMovie(sID,mID){
    //Sends a alert to confirm the user wants to delete the movie
    if(!confirm("Delete this movie?")) return;

    //Sends a DELETE request to the server for a specific service id and movie id
    const res = await fetch(`/services/${sID}/movies/${mID}`,{
        method:"DELETE"
    });

    //Checks to make sure the request was successful
    if(res.ok){
        alert("Movie deleted.");
        location.reload();
    }else{
        alert("Failed to delete movie.");
    }
}

