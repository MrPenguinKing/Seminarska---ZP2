// 1. Katere besede se najpogosteje pojavljajo v vseh štirih videoposnetkih?

use("seminarska");

const VSEBINSKE = ["NOUN", "VERB", "ADJ", "PROPN"];

db.besede.aggregate([
  { $match: { del_govora: { $in: VSEBINSKE } } },
  { $group: { _id: { lema: "$lema", video_id: "$video_id" }, n: { $sum: 1 } } },
  { $group: { _id: "$_id.lema", skupaj: { $sum: "$n" }, DF: { $sum: 1 } } },
  { $match: { DF: 4 } },
  { $sort: { skupaj: -1, _id: 1 } },
  { $limit: 10 },
  { $project: { _id: 0, lema: "$_id", skupaj: 1 } }
]);

// 2. Katere ključne besede so značilne samo za posamezen videoposnetek?

use("seminarska");

db.analize.aggregate([
  { $match: { metoda: "TF-IDF" } },
  { $unwind: "$kljucne_besede" },
  { $match: { "kljucne_besede.DF": 1 } },
  { $group: { _id: "$video_id", uniktame: { $push: "$kljucne_besede.beseda" } } },
  { $sort: { _id: 1 } }
]);

// 3. Kateri videoposnetki imajo največ skupnih ključnih besed?

use("seminarska");

db.analize.aggregate([
  { $match: { metoda: "TF-IDF" } },
  { $unwind: "$kljucne_besede" },
  { $group: { _id: "$kljucne_besede.beseda", videi: { $addToSet: "$video_id" } } },
  { $match: { $expr: { $gt: [{ $size: "$videi" }, 1] } } },
  { $project: { _id: 0, beseda: "$_id", videi: 1 } }
]);

// 4. Ali se pri videoposnetkih iste vrste pojavljajo podobne teme?

use("seminarska");

db.videoposnetki.aggregate([
  { $unwind: "$teme" },
  { $group: { _id: "$vrsta", videi: { $addToSet: "$video_id" }, teme: { $addToSet: "$teme" } } },
  { $sort: { _id: 1 } }
]);

// 5. Ali se o isti temi v informativnih poročilih in dokumentarnih filmih uporablja podobno
// besedišče?

use("seminarska");

db.besede.aggregate([
  { $match: { del_govora: { $in: VSEBINSKE } } },
  { $group: { _id: { tip: "$tip_teksta", lema: "$lema" }, stevilo: { $sum: 1 } } },
  { $sort: { "_id.tip": 1, stevilo: -1, "_id.lema": 1 } },
  { $group: { _id: "$_id.tip", top: { $push: { lema: "$_id.lema", stevilo: "$stevilo" } } } },
  { $project: { _id: 0, tip_teksta: "$_id", top5: { $slice: ["$top", 5] } } }
]);