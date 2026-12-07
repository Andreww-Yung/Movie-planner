//State management
let streamingServices = [];   
let currentOrder = {};
let activeService = null;
let activeGenre = "All";
let hasSubmitted = false;

//DOM Elements 
const serviceSelect = document.getElementById('serviceSelect');
const mainContent = document.getElementById('main-content');
const movieHeading = document.getElementById('movie-heading');
const movieList = document.getElementById('movie-list');
const genreNav = document.getElementById('genre-nav');
const orderSummary = document.getElementById('order-summary');

//Loads services from the server
function init() {
  //Sends a get request for services
  fetch("/service")
    //Converts from JSOn to JS
    .then(res => res.json())
    //After it recieves the data
    .then(service => { 
      //Stores the fetched services
      streamingServices = service;

      //Loops thorugh each streaming service
      service.forEach(service => {
        //Gets the dropdown element
        const option = document.createElement('option');
        //Sets the id value and name
        option.value = service.id; 
        option.textContent = service.name;
        //Adds to the dropdown option
        serviceSelect.appendChild(option);

        //Initialize a empty array to trakc selected movies for this service
        currentOrder[service.name] = [];
      });
    })
    //Catches and logs a error if it occurs
    .catch(err => console.error("Error loading services:", err));
}

//Triggered when a new option is selected in the dropdown
serviceSelect.addEventListener('change', (e) => {
  //Selected service id 
  const serviceId = e.target.value;
  //Terminates if no valid id is selected
  if (!serviceId) return;

  //Sends a request to the server to fetch the all the service data
  fetch(`/service?id=${serviceId}`)
    //Checks to make sure the response is valid
    .then(res => {
      //Throws a error if not valid
      if (!res.ok) throw new Error("Service not found");
      return res.json();
    })
    //If the response is valid
    .then(serviceData => {
      //Stores the selected service as the active service
      activeService = serviceData;
      //Sets active genres to all
      activeGenre = "All";

      //Shows the main content
      mainContent.classList.remove('hidden');

      //Renders all the necessary content
      renderServiceDetails();
      renderGenres();
      renderMovies();
      updateOrderDisplay();
    })
    //Catches and logs any errors
    .catch(err => console.error("Error loading service:", err));
});


//Renders selected streaming service deatils
function renderServiceDetails() {
  //Gets the html element
  const info = document.getElementById('service-info');
  //If no service has been selected or the element does not exist
  if (!info || !activeService) return;
  //Template for the service info section
  info.innerHTML = `
    <h3>${activeService.name}</h3>
    <p>
      Min Order: $${activeService.minOrder.toFixed(2)} |
      Service Fee: $${activeService.serviceFee.toFixed(2)}
    </p>
  `;
}

//Renders the genre header based on the streaming service
function renderGenres() {
  //Clears previous displayed genres
  genreNav.innerHTML = '';
  //If there is no active service or the service has no genres it returns the function
  if (!activeService || !activeService.genres) return;

  //Stores the genres as a object
  const genres = ["All", ...Object.keys(activeService.genres)];
  //Loops through each genre and creates a clickable button
  genres.forEach(genre => {
    //Creates a span element for each genre tab
    const span = document.createElement('span');
    span.className = 'genre-item';
    span.textContent = genre;

    //Defines what heppens when the button is clicked
    span.onclick = () => {  
      //Updates the active genre
      activeGenre = genre;
      //Updates the movie heading to reflect the selected genre
      movieHeading.textContent = `${genre} Movies`;
      //Renders the movies
      renderMovies();
    };
    //Adds the genre tab to the genre navigation bar
    genreNav.appendChild(span);
  });
}

//Renders the list of movies
function renderMovies() {
  movieList.innerHTML = '';
  if (!activeService) return;

  let moviesToShow = [];

  if (activeGenre === "All") {
    moviesToShow = Object.values(activeService.genres)
      .filter(arr => Array.isArray(arr))
      .flat();
  } else {
    moviesToShow = activeService.genres[activeGenre] || [];
  }

  console.log("Active Genre:", activeGenre);
  console.log("Movies count:", moviesToShow.length);

  moviesToShow.forEach(movie => {
    const li = document.createElement('li');
    li.className = 'movie-card';

    const serviceName = activeService.name;
    const isSelected = currentOrder[serviceName].some(m => m.id === movie.id);
    const imgPath = isSelected ? 'images/selected.svg' : 'images/unselected.svg';

    li.innerHTML = `
      <div>
        <strong>${movie.title} (${movie.year})</strong><br>
        <small>${movie.description}</small><br>
        <span>$${Number(movie.price).toFixed(2)}</span>
      </div>
      <img src="${imgPath}" 
           style="cursor:pointer;"
           onclick='toggleMovie(${JSON.stringify(movie)})'>
    `;

    movieList.appendChild(li);
  });
}

//Adds and removes movies
function toggleMovie(movie) {
  //If no service is selected it returns the function
  if (!activeService) return;

  //Gets the service name
  const serviceName = activeService.name;
  //Gets the index of the specific movie
  const index = currentOrder[serviceName].findIndex(m => m.id === movie.id);

  //if the movie is already in the list it removes it
  if (index > -1) {
    currentOrder[serviceName].splice(index, 1);
  } else {
    //Else it adds it
    currentOrder[serviceName].push(movie);
  }

  //Updates the movie list and order display
  renderMovies();
  updateOrderDisplay();
}

//Updates the order display
function updateOrderDisplay() {
  //Clears the previous html
  orderSummary.innerHTML = '';

  //Initializes the subtotal, total fees, and fee break down
  let subtotal = 0;
  let totalFees = 0;
  let feesBreakdown = [];

  //Loops through each streaming service in the current order object
  Object.keys(currentOrder).forEach(sName => {
    //Gets the list of movies for a specific streaming service
    const movies = currentOrder[sName];
    //Makes sure atleast one movie is selected
    if (movies.length > 0) {
      //Gets the service details from streaminService
      const service = streamingServices.find(s => s.name === sName);

      //If the service is valid it adds the fee to the total fee
      if (service) {
        totalFees += service.serviceFee;
        feesBreakdown.push(`$${service.serviceFee.toFixed(2)}`);
      }
      //Loops through each selected movie for this service
      movies.forEach(m => {
        //Adds up the subtotal
        subtotal += m.price;  
        
        //Creates a div element for each movie int he summary
        const div = document.createElement('div');
        div.className = 'order-item';
        div.innerHTML = `
          <img src="images/remove.svg" 
               style="cursor:pointer;"
               onclick="confirmRemove('${sName}', ${m.id})">
          ${m.title} (${m.year}) - $${m.price.toFixed(2)}
        `;
        //Adds the movie item to the order summary section in orderForm.html
        orderSummary.appendChild(div);
      });
    }
  });
  //Calculates the subtotal
  const finalSubtotal = subtotal + totalFees;
  //Adds calculates the tax
  const tax = finalSubtotal * 0.13;
  //Adds the tax to the subtotal to get the actual total
  const total = finalSubtotal + tax;

  //Updates the totals display with updated values 
  document.getElementById('order-totals').innerHTML = `
    <hr>
    <p>Service Fees: (${feesBreakdown.join(' + ')}) = $${totalFees.toFixed(2)}</p>
    <p>Subtotal: $${finalSubtotal.toFixed(2)}</p>
    <p>Tax (13%): $${tax.toFixed(2)}</p>
    <h4>Total: $${total.toFixed(2)}</h4>
  `;
  //Checks the minimum order requirements
  checkMinimums(subtotal);
}

//Removes an item from the order
function confirmRemove(sName, mId) {
  //Shows a confirmation pop up
  if (confirm("Remove this movie from your order?")) {
    //Filters current order to find the selected movie with the same name to remove it
    currentOrder[sName] = currentOrder[sName].filter(m => m.id !== mId);
    
    //Renders the new movie and order display
    renderMovies();
    updateOrderDisplay();
  }
}

//Check the minimums are met
function checkMinimums() {
  //Gets the DOM elements
  const msgDiv = document.getElementById('minimum-messages');
  const submitDiv = document.getElementById('submit-container');

  //Resets the html in the DOM elements
  msgDiv.innerHTML = '';
  submitDiv.innerHTML = '';

  //Keeps track of if all minimums are met
  let allMet = true;
  //Keeps track of whether the user has selected atleast one movie
  let anyItems = false;

  //Loops through each streaming service
  streamingServices.forEach(s => {
    //Gets the list of movies currently selected for a specific service
    const items = currentOrder[s.name];

    //Only checks the minimums if the user selected movies from this service
    if (items && items.length > 0) {
      //Order contains atleast one item
      anyItems = true;
      //Calculates the subtotal of movies for this service
      const currentTotal = items.reduce((sum, m) => sum + m.price, 0);
      //Check if the subtotal is below the minimum 
      if (currentTotal < s.minOrder) {
        //Sets the requirements all met to false
        allMet = false;
        //Calculates how much more the user needs
        const remaining = s.minOrder - currentTotal;
        //Displays a warning message for that service
        msgDiv.innerHTML += `
          <p class="warning">
            ${s.name}: Add $${remaining.toFixed(2)} more to reach minimum.
          </p>`;
      }
    }
  });

  //If all the requirements are met a submit button appears
  if (allMet && anyItems) {
    //Gets the DOM element
    const btn = document.createElement('button');
    //Adds the button
    btn.textContent = "Submit Order";
    //Adds the click handler to post a request to the server to submit the form
    btn.onclick = submitOrder;  
    //Adds the actual button to the page
    submitDiv.appendChild(btn);
  }
}

//Submits the order to the server
function submitOrder() {

  //Prevents duplicate requests if the user presses the button twice
  if (hasSubmitted) return;
  hasSubmitted = true;

  //Initializes subtotal amd fees
  let subtotal = 0;
  let fees = {};

  //Loops through each streaming service the current order
  Object.keys(currentOrder).forEach(sName => {
    //Gets the list of movies selected for this order
    const movies = currentOrder[sName];
    //Only processes services with movies selected in them
    if (movies.length > 0) {
      //Find the corresponding details for the service
      const service = streamingServices.find(s => s.name === sName);
      //Adds the total movie prices for the service to the subtotal
      subtotal += movies.reduce((sum, m) => sum + m.price, 0);
      //Stores the service fee
      fees[sName] = service.serviceFee;
    }
  });
  //Calculates the total service fees by summing all individual service fees
  const totalFees = Object.values(fees).reduce((a, b) => a + b, 0);
  //Calculates the subtotal including service fees 
  const finalSubtotal = subtotal + totalFees;
  //Calculates the tax 
  const tax = finalSubtotal * 0.13;
  //Calculates the subtotal including the tax
  const total = finalSubtotal + tax;
  //Creates the order object to be sent to the server
  const orderData = {
    fees,
    subtotal: finalSubtotal,
    tax,
    total,
    movies: currentOrder
  };
  //Sends the data to the server using post
  fetch("/submit-order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(orderData)
  })
    //Converts the server response to JSON
    .then(res => res.json())
    //If the oder was succesful it alerts the user
    .then(() => {
      alert("Order Submitted Successfully!");
      //Responds with the stats page
      window.location.href = "/stats"
      //Resets the page
      //resetOrderPage();
    })
    //Handles errors during submitting
    .catch(err => {
      console.error("Error submitting order:", err);
      //Allows the user to re submit if a error occurs
      hasSubmitted = false; 
    });
}

//Resets the oder page
function resetOrderPage() {
  //Clears orders
  Object.keys(currentOrder).forEach(service => {
    currentOrder[service] = [];
  });

  //Resets the global state variables
  activeService = null;
  activeGenre = "All";
  //Resets the dropdown menu
  serviceSelect.value = "";

  //Hides the main content section
  mainContent.classList.add("hidden");

  //Resets all html
  movieList.innerHTML = "";
  genreNav.innerHTML = "";
  orderSummary.innerHTML = "";
  document.getElementById("order-totals").innerHTML = "";
  document.getElementById("submit-container").innerHTML = "";
  document.getElementById("minimum-messages").innerHTML = "";

  //Resets hasSubmitted to false to allow new submisions
  hasSubmitted = false;
}

//Starts the app
init();