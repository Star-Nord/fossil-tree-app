
const fs = require("fs");

async function main() {

    const root = "Dinosauria";

    const url = `https://paleobiodb.org/data1.2/taxa/list.json?name=${root}&rel=all_children&show=parent,app&taxon_status=accepted`;

    const response = await fetch(url);
    const data = await response.json();

    console.log(data.records.length + " taxa fetched");

    const ranks = {
        2: "subspecies",
        3: "species",
        4: "subgenus",
        5: "genus",
        6: "subtribe",
        7: "tribe",
        8: "subfamily",
        9: "family",
        10: "superfamily",
        11: "infraorder",
        12: "suborder",
        13: "order",
        14: "superorder",
        15: "infraclass",
        16: "subclass",
        17: "class",
        18: "superclass",
        19: "subphylum",
        20: "phylum",
        21: "superphylum",
        22: "subkingdom",
        23: "kingdom",
        24: "unranked clade",
        25: "informal"
    };

    const taxa = data.records
    .filter(taxon => !["I", "F"].some(flag => taxon.flg?.includes(flag))) // gets rid of Ichnotaxa, oogenuses, etc
    .map(taxon => ({
        id: taxon.oid.replace("txn:", ""), // makes the id the id number for the taxon in pbdb
        name: taxon.nam,
        parent: taxon.nam === root ? null: (taxon.par ? taxon.par.replace("txn:", "") : null), //same as id, but makes the root's parent as null even if it has a parent
        rank: ranks[taxon.rnk] || "unknown",
        ageMya: taxon.fea ?? null,
        wikiUrl: taxon.nam
            ? "https://en.wikipedia.org/wiki/" +
              encodeURIComponent(taxon.nam.replace(/\s+/g, "_"))
            : null
    }))
    .filter(taxon =>
    taxon.rank === "species" ||
    data.records.some(child => child.par === "txn:" + taxon.id)
    );

    fs.mkdirSync("data", { recursive: true });

    fs.writeFileSync(
        "data/taxa.json",
        JSON.stringify(taxa, null, 4)
    );

    console.log(taxa.length + " taxa saved");
}

main();