const path = require("path");
const fs = require("fs");
const express = require("express");
const { connectToDatabase } = require("./mwpDB");
const session = require("express-session");
const {ObjectId} = require("mongodb");

//Initializes express
const app = express();
const PORT = 3000;

//Configures the session middleware
app.use(session({secret: "secret-key", resave: false, saveUninitialized: false}));

////////////////////////Helper functions///////////////////////////////////

//Gets all the services
async function getAllServices(){
  const db = await connectToDatabase();
  return await db.collection("services").find().toArray();
}
//Gets a specific service from its id
async function getServiceById(id){
  const db = await connectToDatabase();
  return await db.collection("services").findOne({id:parseInt(id)});
}

//Updates the services given its id and the updates content
async function updateService(id, updateService){
  const db = await connectToDatabase();
  await db.collection("services").updateOne({id:parseInt(id)}, {$set:updateService});
}

////////////////// Authorization middleware /////////////////////
//Makes sure the user is signed in
function requireLogin(req, res, next) {
  if (!req.session.user) {
    return res.redirect("/login");
  }
  next();
}

//Makes sure the user is a admin
function requireAdmin(req, res, next) {
  if (!req.session.user || !req.session.user.admin) {
    return res.status(403).send("Forbidden: Admins only");
  }
  next();
}


//Sets the view engine to pug
app.set('view engine', 'pug'); 

//Defines the directory where the views are                
app.set('views', path.join(__dirname, 'views'));

//Middleware to parse incoming form data 
app.use(express.urlencoded({ extended: false }));
//Middleware to parse JSON data
app.use(express.json());

//Middleware to make the user visible in all views
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  next();
});

//Renders the login page when the website is visited
app.get("/login", (req, res) => {
  res.render("login", {error: null, user: req.session.user, H_status: "", O_status: "", S_status: "", L_status: "activeNav", V_status: "", U_status: "", P_status: ""});
});

//Handles the post request for user login
app.post("/login", async (req, res) => {
  //Parses the header to get the username and password
  const { username, password } = req.body;
  //Connects to the database
  const db = await connectToDatabase();

  //Finds the user in the database
  const user = await db.collection("users").findOne({ username });

  //Checks to make sure the username exists and that the password matchs the username
  if (!user || user.password !== password) {
    //If doesn't matches then re renders the page with a invalid credentials message
    return res.render("login", {error: "Invalid credentials",user: null});
  }

  //Stores the authenticated user in the session
  req.session.user = user;

  //Redirects the user to the homepage
  res.redirect("/");
});

//Logout the user
app.get("/logout", requireLogin, (req, res) => {
  //Deletes the session
  req.session.destroy();
  //Sends the user to the home page
  res.redirect("/");
});

//Handles the GET register form 
app.get("/register", (req, res) => {
  //Sets the deffault values of the errors for the first try
  res.render("register", { error: null, user: null });
});

//Handles POST requests for user registration
app.post("/register", async (req, res) => {
  //Extracts the data from the request body
  const { username, password, privacy } = req.body;
  //Connects to the database
  const db = await connectToDatabase();

  //Checks to make sure the password and the confirm password matches
  if (password !== req.body.confirmPassword) {
    //Passes a eror into the pug page
    return res.render("register", {error: "Passwords do not match", user: null});
  }

  //Gets the username in the database
  const existing = await db.collection("users").findOne({ username });

  //If the username already exsits then sends a error
  if (existing) {
    //Passes a error into the register pug page
    return res.render("register", {error: "Username already exists", user: null});
  }

  //Creates the new user object
  const newUser = {username, password, privacy: privacy === "on", admin: false};

  //Adds the user to the database
  const result = await db.collection("users").insertOne(newUser);

  //Stores the user in the session with a unique _id
  req.session.user = { ...newUser, _id: result.insertedId };

  //Sends the user to the homepage
  res.redirect("/");
});

//Handles the GET request to view all the users
app.get("/users", requireAdmin, async (req, res) => {
  //Connects to the database
  const db = await connectToDatabase();

  //Gets all the users
  const users = await db.collection("users").find().toArray();

  //If the client expects to recieve JSON, sends a JSON object with hidden sensitive data
  if (req.headers.accept?.includes("application/json")) {
    return res.json(users.map(u => ({id: u._id,username: u.username,privacy: u.privacy})));
  }

  //Renders the user page with the data
  res.render("users", {users, H_status: "", O_status: "", S_status: "", L_status: "", V_status: "", U_status: "activeNav", P_status: ""});
});

//Handles the DELETE requests for users, and passes the requireAdmin middleware
app.delete("/users/:uID", requireAdmin, async (req, res) => {
  //Connects to the database
  const db = await connectToDatabase();
  //Deletes the user using the _id from the database
  await db.collection("users").deleteOne({_id: new ObjectId(req.params.uID)});

  //Sends a message to the client saying the user is deleted
  res.json({ message: "User deleted" });
});

//Handles the GET requests for user profile, and passes the requireLogin middleware
app.get("/users/:uID", requireLogin, async (req, res) => {
  //Connects to the database
  const db = await connectToDatabase();

  //Finds the user in the collection using the _id
  const user = await db.collection("users").findOne({_id: new ObjectId(req.params.uID)});

  //Gets the orders for the specific user
  const orders = await db.collection("orders").find({ user: user._id }).toArray();

  //Renders the userprofile page and sets the User status to active
  res.render("userProfile", {user, orders, H_status: "", O_status: "", S_status: "", L_status: "", V_status: "", U_status: "", P_status: "activeNav"});
});

//Handles the PUT request for users to update a profile
app.put("/users/:uID", requireLogin, async (req, res) => {
  //Connects to the database
  const db = await connectToDatabase();

  //Gets the needed parameters from the body
  const {username, password, privacy} = req.body;

  //Updates the userprofile
  await db.collection("users").updateOne({ _id: new ObjectId(req.params.uID) }, {$set: {username, password, privacy}});

  //Sends a message to the client
  res.json({ message: "Updated successfully" });
});

//Serves the staic images
app.use('/images', express.static(path.join(__dirname, 'images')));
//Serves the CSS file
app.use('/style', express.static(path.join(__dirname, 'style')));
//Serves the javascript files
app.use('/js', express.static(path.join(__dirname, 'js')));

//Handles the requests for the home page and sets the home status to active
app.get(['/', '/home'], (req, res) => {
  res.render('home', {H_status: "activeNav", O_status: "", S_status: ""});
});
//Handles the request for the order form and sets the order form status to active
app.get(['/orderForm'], requireLogin, (req, res) => {
  res.render('orderForm', {H_status: "", O_status: "activeNav", S_status: "", L_status: "", V_status: "", U_status: "", P_status: ""});
});

//Handles the request for the stats page and sets its status to active
app.get('/stats', requireLogin, async (req, res) => {
  //Connects to the database
  const db = await connectToDatabase();

  //Gets a list of all services
  const services = await db.collection("services").find().toArray();
  //Gets a list of all the orders
  const orders = await db.collection("orders").find().toArray();

  //Initializes a stats object
  let stats = {};

  //Initialize stats for each service
  services.forEach(service => {
    stats[service.name] = {totalMovies: 0, totalRevenue: 0, totalOrders: 0, movieFrequency: {}};
  });

  //Process each order to calculate the stats
  orders.forEach(order => {
    //Groups movies by service
    const moviesByService = order.movies || {};
    //Gets the total fees
    const fees = order.fees || {};

    //Loops thorugh each service
    Object.keys(moviesByService).forEach(serviceName => {
      const movies = moviesByService[serviceName];

      //Skip if the movie or service doesn't exist in stats
      if (!movies || movies.length === 0) return;
      if (!stats[serviceName]) return;

      //Increments the number of orders for this service
      stats[serviceName].totalOrders++;

      //Calculates the total cost of the movies in this order
      const movieSubtotal = movies.reduce((sum, m) => sum + m.price, 0);
      //Calculates the service fee if there is
      const serviceFee = fees[serviceName] || 0;

      //Adds the subtotal and service fee to the total revenu for a specific service
      stats[serviceName].totalRevenue += (movieSubtotal + serviceFee);

      //Loops thorughe ach movie
      movies.forEach(movie => {
        //Increments the total movie count
        stats[serviceName].totalMovies++;

        //Initialize movie frequency if not already created
        if (!stats[serviceName].movieFrequency[movie.title]) {
          stats[serviceName].movieFrequency[movie.title] = 0;
        }
        //Increment movie count fot this movie
        stats[serviceName].movieFrequency[movie.title]++;
      });
    });
  });

  //Converts the stats object into an array
  const result = Object.keys(stats).map(serviceName => {
    const s = stats[serviceName];

    //Deffault values if there is no movie
    let mostPopular = "None";
    let highest = 0;

    //Finds the most frequently ordered movie
    for (let title in s.movieFrequency) {
      if (s.movieFrequency[title] > highest) {
        highest = s.movieFrequency[title];
        mostPopular = title;
      }
    }

    
    return {
      name: serviceName,
      totalMovies: s.totalMovies,
      totalRevenue: s.totalRevenue,
      averageOrder: s.totalOrders === 0 ? 0: s.totalRevenue / s.totalOrders,
      mostPopular
    };
  }); 
  //Renders the stats page and passes the needed variables
  res.render("stats", {stats: result, H_status: "", O_status: "", S_status: "activeNav", L_status: "", V_status: "", U_status: "", P_status: ""});
});


//Handles the post request when a order has been submitted
app.post("/submit-order", requireLogin, async (req, res) => {
  //Connects to the database
  const db = await connectToDatabase();

  //Gets the order data
  const order = req.body;

  //Attaches the user id to the order, and converts it the _id
  order.user = new ObjectId(req.session.user._id);

  //Adds the order into the orders collection
  await db.collection("orders").insertOne(order);

  //Sends the client a response saying the order has been sumitted
  res.json({ message: "Order submitted" });
});


//Handles get request for service
app.get("/service", requireLogin, async (req, res) => {
  //Gets the service id from the query parameter
  const id = req.query.id;

  //Cehcks to see if there is no id
  if (!id) {
    //Gets all the services
    const services = await getAllServices();

    //Extracts the important parts of each service
    const basicInfo = services.map(s => ({
      id: s.id,
      name: s.name,
      minOrder: s.minOrder,
      serviceFee: s.serviceFee
    }));

    //Sends the basic info
    return res.json(basicInfo);
  }
  //If a id is porvided it gets that service using it
  const service = await getServiceById(id);

  //If the service doesnt exist sends a error
  if (!service) {
    return res.status(404).json({ error: "Service not found" });
  }
  //Returns the full service details
  res.json(service);
});

//Handles get requests for services
app.get("/services", requireAdmin, async (req, res) => {
  //Gets all the services from the database
  const services = await db.collection("services").find().toArray();

  //Creates a simplified version of each service
  const basicServices = services.map(s => ({
    id: s.id,
    name: s.name
  }));

  //Checks to see if the client only accepts JSON it returns the data as JSON
  if (req.accepts("json") && !req.accepts("html")) {
    return res.json({count: basicServices.length, services: basicServices});
  }
  //Renders the service page and passes the necessary variables
  res.render("services", {services, H_status: "", O_status: "", S_status: "", L_status: "", V_status: "activeNav", U_status: "", P_status: ""});
});

//Handles the post requests to create a new service
app.post("/services", requireAdmin, async (req, res) => {
  //Gets and cleans the name from the request body
  const name = req.body.name?.trim();

  //If there is no name it returns a error
  if (!name) {
    return res.status(400).send("Service name cannot be blank");
  }

  //Gets all the services from the database
  const services = await db.collection("services").find().toArray();

  //Creates a new unique id, if the service exists take the highest id and add 1 , otherwise start at one
  const newID = services.length ? Math.max(...services.map(s => s.id)) + 1 : 1;

  //Creates a new service object with deffault values
  const newService = {
    id: newID,
    name,
    minOrder: 0,
    serviceFee: 0,
    genres: {}
  };
  //Inserts the new service into the collection
  await db.collection("services").insertOne(newService);

  //Sends a message to the client saying the service was added successfully
  res.json({ message: "Service added successfully" });
});

//Handles delete requests to delete a service 
app.delete("/services/:sID", requireAdmin, async (req, res) => {
  //Gets the ID from the url and converts it to a int
  const sID = parseInt(req.params.sID);

  //Deletes the service using the id
  const result = await db.collection("services").deleteOne({ id: sID });

  //Returns a error if the service cant be deleted
  if (result.deletedCount === 0) {
    return res.status(404).send("Service not found");
  }

  //Sends the client a message saying the service was deleted
  res.json({ message: "Service deleted successfully" });
});

//Handles get requests for a service
app.get("/services/:sID", requireLogin, async (req, res) => {
  //Gets the id from the url and converts it to a int
  const sID = parseInt(req.params.sID);

  //Finds the service in the collection using the id
  const service = await db.collection("services").findOne({ id: sID });

  //If the service cant be found it returns a error
  if (!service) {
    return res.status(404).send("Service not found");
  }

  //Checks to see if the client accepts JSON, if so returns a JSON object
  if (req.headers.accept?.includes("application/json")) {
    return res.json(service);
  }

  //Renders the serviceInfo page with its required variables passed
  res.render("serviceInfo", {service, H_status: "", O_status: "", S_status: "", V_status: "activeNav", U_status: "", P_status: ""});
});

//Handles put requests to update existing services
app.put("/services/:sID", requireAdmin, express.json(), (req, res) => {
  //Extracts the service id 
  const sID = parseInt(req.params.sID);

  //Finds the service with the id
  const service = services.find(s => s.id === sID);

  //If service cant be found sends the client a error
  if (!service) {
    return res.status(404).send("Service not found");
  }

  //Deconstructs the updates values from the body 
  const {name, serviceFee, minOrder} = req.body;

  //Updates the properties
  service.name = name;
  service.serviceFee = Number(serviceFee);
  service.minOrder = Number(minOrder);

  //Sends a success message to the client
  res.json({ message: "Service updated successfully" });
});

//Handles post requests to create a new genre 
app.post("/services/:sID/genres", requireAdmin, express.json(), (req, res) => {
  //Extracts the service id from the url
  const sID = parseInt(req.params.sID);

  //Finds the service with the matching id
  const service = services.find(s => s.id === sID);
  
  //If the service doesnt exists returns a 404 service not found error to the client
  if (!service){ 
    return res.status(404).send("Service not found");
  }

  //Extracts and cleans the genre name from the request body
  const genre = req.body.genre?.trim();

  //Checks to make sure a genre name was provided
  if (!genre){
    return res.status(400).send("Genre name required");
  }

  //Checks to make sure the genre doesn't exist already
  if (service.genres[genre]) {
    return res.status(400).send("Genre already exists");
  } 

  //Adds the new genre as a key with a empty array
  service.genres[genre] = [];

  //Sends a success message to the client
  res.json({ message: "Genre added successfully" });
});

//Handles post requests to create a new movie
app.post("/services/:sID/movies", requireAdmin, async (req, res) => {
  //Gets the service ID from the URL
  const sID = req.params.sID;
  //Extracts the genre and movie object from the request body
  const {genre, movie} = req.body;

  //Gets the service using the id
  const service = await getServiceById(sID);

  //If the service doesnt exist returns a error
  if (!service) return res.status(404).send("Service not found");
  //If the genre doesnt exist it returns a error
  if (!service.genres[genre]) return res.status(400).send("Invalid genre");

  //Get all movies across all genres and converts it to a single array
  const allMovies = Object.values(service.genres).flat();
  //Finds the current highest movie id
  const maxID = allMovies.length ? Math.max(...allMovies.map(m => m.id)) : 0;

  //Assign a new unique id for the new movie
  movie.id = maxID + 1;

  //Adds the new movie to the correct genre
  service.genres[genre].push(movie);

  //Updates the service in the database with the new movie
  await updateService(sID, service);

  //Sends a message saying the movie was added successfully
  res.json({ message: "Movie added successfully" });
});

//Handle DELETE request to remove a movie from a service (admin only)
app.delete("/services/:sID/movies/:mID", requireAdmin, async (req, res) => {
  // Convert params to numbers
  const sID = parseInt(req.params.sID);
  const mID = parseInt(req.params.mID);

  // Get the service from the database
  const service = await getServiceById(sID);

  // If service not found
  if (!service) {
    return res.status(404).send("Service not found");
  }

  let deleted = false;

  // Loop through genres to find and remove the movie
  for (let genre in service.genres) {
    const movies = service.genres[genre];

    const index = movies.findIndex(m => m.id === mID);

    if (index !== -1) {
      movies.splice(index, 1); // Remove movie
      deleted = true;
      break;
    }
  }

  // If movie not found
  if (!deleted) {
    return res.status(404).send("Movie not found");
  }

  // Save updated service back to database
  await updateService(sID, service);

  res.json({ message: "Movie deleted successfully" });
});


async function startServer(){
  //Connects the database
  db = await connectToDatabase();

  //Debug provided in the assignment
  let c = await db.collection("services").find();
  console.log("Here are the streaming services in the database:");
  for await (const p of c) console.log(JSON.stringify(p, null, 2));

  c = await db.collection("users").find();
  console.log("Here are the users in the database:");
  for await (const p of c) console.log(JSON.stringify(p, null, 2));

  c = await db.collection("orders").find();
  console.log("Here are the orders in the database:");
  for await (const p of c) console.log(JSON.stringify(p, null, 2));

  //Logs the url for the website
  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

//Runs the startServer function
startServer();
