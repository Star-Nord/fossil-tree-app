require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const Taxon = require("./models/taxon");

const app = express();
app.use(cors());

// what to do on GET request
app.get("/api/taxa", async (req, res) => {
  const taxa = await Taxon.find({}, { _id: 0, __v: 0 });  // removes mongodb id and version from created taxa
  res.json(taxa);
});

mongoose.connect(process.env.MONGODB_URI).then(() => {
  app.listen(3000, () => console.log("API running on http://localhost:3000")); // use http://localhost:3000/api/taxa
});