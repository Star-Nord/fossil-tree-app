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
    let alive = taxa;
    while (true) {
        const ids = new Set(alive.map(t => t.id));
        const parentIds = new Set(alive.map(t => t.parent));
        const next = alive.filter(t =>
            t.parent === null ||
            (ids.has(t.parent) && (t.rank === "species" || parentIds.has(t.id)))
        );
        if (next.length === alive.length) break;
        alive = next;
    }

    fs.mkdirSync("data", { recursive: true });

    fs.writeFileSync(
        "data/taxa.json",
        JSON.stringify(alive, null, 4)
    );

    console.log(`Pruned ${taxa.length - alive.length} dead-end or orphaned taxa`);
    console.log(taxa.length + " taxa saved");
}

main();