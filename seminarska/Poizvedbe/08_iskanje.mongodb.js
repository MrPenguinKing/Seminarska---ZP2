// • Poiščite vse videoposnetke, ki obravnavajo kmetijstvo.

use("seminarska");

db.videoposnetki.find(
  { teme: /varnost/i },
  { _id: 0, video_id: 1, naslov: 1, teme: 1 }
);

// • Poiščite videoposnetke, ki vsebujejo vsaj eno od izbranih ključnih besed.

use("seminarska");

db.videoposnetki.find(
  { "kljucne_besede.beseda": { $in: ["robot", "hekar", "pogodba"] } },
  { _id: 0, video_id: 1, naslov: 1 }
);

// • Poiščite videoposnetke, ki imajo skupne ključne besede z določenim videoposnetkom.

use("seminarska");

db.videoposnetki.aggregate([
  { $match: { video_id: "v03" } },
  { $lookup: { from: "videoposnetki", let: { moje: "$kljucne_besede.beseda", id: "$video_id" }, pipeline: [
    { $match: { $expr: { $ne: ["$video_id", "$$id"] } } },
    { $project: { _id: 0, video_id: 1, naslov: 1, skupne: { $setIntersection: ["$$moje", "$kljucne_besede.beseda"] } } }
  ], as: "drugi" } },
  { $unwind: "$drugi" },
  { $project: { _id: 0, video_id: "$drugi.video_id", naslov: "$drugi.naslov", skupne: "$drugi.skupne", stevilo: { $size: "$drugi.skupne" } } },
  { $sort: { stevilo: -1, video_id: 1 } }
]);

// • Poiščite videoposnetke, ki obravnavajo določeno temo in so nastali v izbranem obdobju.

use("seminarska");

db.videoposnetki.find(
  { teme: /pravo/i, datum: { $gte: ISODate("2026-10-01"), $lt: ISODate("2026-11-01") } },
  { _id: 0, video_id: 1, naslov: 1, datum: 1, teme: 1 }
);

// • Poiščite videoposnetke določene vrste, ki obravnavajo izbrano temo.

use("seminarska");

db.videoposnetki.find(
  { vrsta: "informativna oddaja", teme: /informacij/i },
  { _id: 0, video_id: 1, naslov: 1, vrsta: 1, teme: 1 }
);