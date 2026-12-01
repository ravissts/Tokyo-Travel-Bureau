const path = require("node:path");
const mongoose = require("mongoose");
require("dotenv").config({ path: path.resolve(__dirname, "../.env"), quiet: true });

const Client = require("../src/models/Client");
const Itinerary = require("../src/models/Itinerary");
const Copy = require("../src/models/ClientAssignedItinerary");
const { applyAssignments, snapshot, withAssignmentTransaction } = require("../src/controllers/clientItineraryController");

const migrate = async () => {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length === 1 && !["--dry-run", "--apply"].includes(args[0]))) {
    throw new Error("Use --dry-run or --apply.");
  }
  const apply = args[0] === "--apply";
  await mongoose.connect(process.env.MONGO_URI, { autoCreate: apply, autoIndex: apply, serverSelectionTimeoutMS: 10000 });
  if (apply) {
    const hello = await mongoose.connection.db.command({ hello: 1 });
    if (!hello.setName && hello.msg !== "isdbgrid") throw new Error("MongoDB transactions are required to apply this migration.");
  }

  const report = { mode: apply ? "apply" : "dry run", clients: 0, resolvable: 0, existingCopies: 0,
    duplicateReferences: 0, missingMasters: 0, historicalTourImages: 0, invalidSnapshots: 0, migrated: 0, failed: 0 };
  for await (const client of Client.find({ isDeleted: false, "itineraries.0": { $exists: true } }).select("itineraries").lean().cursor()) {
    report.clients += 1;
    const sources = new Set(client.itineraries.map(String));
    report.duplicateReferences += client.itineraries.length - sources.size;
    for (const masterItineraryId of sources) {
      const filter = { clientId: client._id, masterItineraryId };
      const existing = await Copy.exists(filter);
      if (existing) report.existingCopies += 1;
      const master = await Itinerary.findById(masterItineraryId).lean();
      if (!master) report.missingMasters += 1;
      if (master?.coverImage || master?.destinationGallery?.length || master?.images?.length) report.historicalTourImages += 1;
      if (!existing) {
        if (!master) continue;
        try {
          await new Copy({ ...filter, ...snapshot(master) }).validate();
        } catch {
          report.invalidSnapshots += 1;
          continue;
        }
        report.resolvable += 1;
      }
      if (apply) {
        try {
          const migrated = await withAssignmentTransaction(async (session) => {
            const current = await Client.findOne({ _id: client._id, isDeleted: false, itineraries: masterItineraryId }).session(session);
            if (!current) return false;
            await applyAssignments(current, [masterItineraryId], [], session, { preserveExisting: true, requireLegacy: true });
            return true;
          });
          if (migrated) report.migrated += 1;
        } catch (error) {
          report.failed += 1;
          console.error("Assignment left in place:", String(client._id), masterItineraryId, error.name);
        }
      }
    }
  }
  console.log(JSON.stringify(report, null, 2));
  if (report.failed) process.exitCode = 1;
};

migrate().catch((error) => {
  console.error("Migration stopped:", error.name, error.code ?? "", error.name === "Error" ? error.message : "");
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
