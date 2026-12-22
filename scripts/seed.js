require("dotenv").config();
const mongoose = require("mongoose");
const fs = require("fs");
const Taxon = require("../models/taxon");

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);

  const taxa = JSON.parse(fs.readFileSync("data/taxa.json", "utf8"));
  await Taxon.deleteMany({});   // wipe old data so re-seeding is clean
  await Taxon.insertMany(taxa);
  console.log(`Seeded ${taxa.length} taxa`);

  await mongoose.disconnect();
}

main().catch(e => { console.error("FAILED:", e.message); process.exit(1); });