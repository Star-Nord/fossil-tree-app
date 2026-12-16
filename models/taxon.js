const mongoose = require("mongoose");

const taxonSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: String,
  parent: String,
  rank: String,
  ageMya: Number,
  wikiUrl: String,
});

module.exports = mongoose.model("Taxon", taxonSchema);