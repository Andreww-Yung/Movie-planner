# Streaming Service & Order Management Web App

A Node.js and Express web application using **Pug** templates, **MongoDB**, and **express-session** for user authentication, streaming service/genre/movie catalog management, order submission, and service statistics.

## Features

* **Authentication & Sessions:** User registration (`/register`), login (`/login`), and logout (`/logout`) backed by MongoDB (`users` collection) and `express-session`.
* **Role-Based Access Control:** `requireLogin` protects authenticated routes, while `requireAdmin` (`req.session.user.admin`) restricts administrative views and mutations.
* **User & Profile Management:** View user profiles and order history (`/users/:uID`), update profile details (`PUT /users/:uID`), and list or delete users as an admin (`/users`, `DELETE /users/:uID`).
* **Service, Genre & Movie Catalog:** Browse services (`/service`, `/services`, `/services/:sID`) and manage services, genres, and movies (`POST /services`, `DELETE /services/:sID`, `POST /services/:sID/genres`, `POST /services/:sID/movies`, `DELETE /services/:sID/movies/:mID`).
* **Ordering & Analytics:** Submit orders tied to the logged-in user (`POST /submit-order`) and view per-service order counts, total movies, total revenue (including fees), average order value, and most popular movie (`/stats`).

## Project Structure

```text
Website/
├── initializeDatabase.js          # Database initialization / seeding script
├── mwpDB.js                       # MongoDB connection helper (connectToDatabase)
├── package.json                   # Project dependencies and metadata
├── README.txt                     # Original project notes
├── server.js                      # Express routes, middleware, stats calculation, and startup
├── streamingServices/             # Seed data for streaming services
│   ├── cinemaTime.json
│   ├── movieVerse.json
│   └── streamIt.json
├── js/                            # Client-side scripts
│   ├── interact.js
│   ├── serviceInfo.js
│   ├── services.js
│   ├── userProfile.js
│   └── users.js
├── style/                         # Stylesheets
│   └── style.css
├── views/                         # Pug templates
│   ├── home.pug
│   ├── login.pug
│   ├── orderForm.pug
│   ├── register.pug
│   ├── serviceInfo.pug
│   ├── services.pug
│   ├── stats.pug
│   ├── userProfile.pug
│   ├── users.pug
│   └── partials/
│       └── header.pug
└── images/                        # Static images and SVG UI icons
    ├── background.jpg
    ├── logo.svg
    ├── remove.svg
    ├── selected.svg
    └── unselected.svg
```

## Prerequisites & Setup

1. **Install dependencies:**
   Inside `Website/`, install the required packages (`package.json`) and ensure MongoDB is running:
   ```bash
   npm install
   ```
2. **Initialize the database & configure connection:**
   Check `mwpDB.js` for your MongoDB connection settings and run `initializeDatabase.js` to seed data (such as `cinemaTime.json`, `movieVerse.json`, and `streamIt.json`) into the `users`, `services`, and `orders` collections.
   ```bash
   node initializeDatabase.js
   ```
3. **Start the server:**
   ```bash
   node server.js
   ```
   The app listens on `http://localhost:3000` and logs current documents from `services`, `users`, and `orders` on startup.

## Default Admin Account

* **Username:** `admin`
* **Password:** `admin`

## Key Routes

| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/`, `/home` | Public | Renders the home page (`home.pug`) |
| `GET`, `POST` | `/login` | Public | Renders login form (`login.pug`) / authenticates user session |
| `GET` | `/logout` | Logged in | Destroys session and redirects to `/` |
| `GET`, `POST` | `/register` | Public | Renders registration form (`register.pug`) / creates a new user |
| `GET` | `/orderForm` | Logged in | Renders the order form (`orderForm.pug`) |
| `POST` | `/submit-order` | Logged in | Inserts a new order into `orders` |
| `GET` | `/stats` | Logged in | Computes and renders service order & revenue stats (`stats.pug`) |
| `GET` | `/service` | Logged in | Returns all services (summary) or a single service by `?id=` |
| `GET`, `POST` | `/services` | Admin | Lists/renders services (`services.pug`) or creates a new service |
| `GET`, `PUT`, `DELETE` | `/services/:sID` | Varies* | Views (`requireLogin`, `serviceInfo.pug`), updates (`requireAdmin`), or deletes (`requireAdmin`) a service |
| `POST` | `/services/:sID/genres` | Admin | Adds a new genre to a service |
| `POST`, `DELETE` | `/services/:sID/movies`, `.../movies/:mID` | Admin | Adds or removes a movie within a service's genre |
| `GET` | `/users` | Admin | Lists users (`users.pug` or JSON summary) |
| `GET`, `PUT` | `/users/:uID` | Logged in | Views (`userProfile.pug`) or updates a user profile |
| `DELETE` | `/users/:uID` | Admin | Deletes a user by ObjectId |

*\*`GET /services/:sID` requires login; `PUT` and `DELETE` on `/services/:sID` require admin.*

## Notes for Production

* **Session Secret:** Replace the hardcoded `"secret-key"` in `express-session` with an environment variable before deploying.
* **Password Handling & Route Bugs:** Passwords are currently compared in plaintext (`user.password !== password`), and `PUT /services/:sID` and `POST /services/:sID/genres` reference a top-level `services` variable that isn't fetched via `getAllServices()` / `getServiceById()` in those handlers—worth tightening up before production use.
````[cite: 2]
