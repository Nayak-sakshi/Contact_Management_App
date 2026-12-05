const path = require("path");
const fs = require("fs");
const express = require("express");
const cors = require("cors");
const errorHandler = require("./middleware/errorHandler");
const connectdb = require("./config/dbConnecton");
const dotenv = require('dotenv').config();

connectdb();
const app = express();

const port = process.env.PORT || 5000;

// CORS_ORIGIN: comma-separated list of frontend origins allowed to call the API
// (only needed when the frontend is hosted on a different domain).
const allowedOrigins = (process.env.CORS_ORIGIN || "").split(",").map((o) => o.trim()).filter(Boolean);
app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : false }));

app.use(express.json());
app.use("/api/contacts", require("./routes/contactRoutes"));
app.use("/api/users", require("./routes/userRoutes"));

// Serve the built React frontend (client/dist) from the same server when it exists.
const clientDist = path.join(__dirname, "client", "dist");
if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(clientDist, "index.html")));
}

app.use(errorHandler);

app.listen(port, ()=>{
    console.log(`server running on port ${port}`);
});
