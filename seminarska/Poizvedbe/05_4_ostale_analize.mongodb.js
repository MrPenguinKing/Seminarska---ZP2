// 1. Besedne vrste – kakšna je jezikovna struktura posameznega videoposnetka?

use("seminarska");

db.besede.aggregate([
  { $group: { _id: { video_id: "$video_id", pos: "$del_govora" }, stevilo: { $sum: 1 } } },
  { $setWindowFields: { partitionBy: "$_id.video_id", output: { skupaj: { $sum: "$stevilo" } } } },
  { $project: { _id: 0, video_id: "$_id.video_id", del_govora: "$_id.pos", delez_pct: { $round: [{ $multiply: [{ $divide: ["$stevilo", "$skupaj"] }, 100] }, 1] } } },
  { $sort: { video_id: 1, delez_pct: -1 } }
]);

// 2. Dolžina stavkov – kakšne so razlike med vrstami videoposnetkov?

use("seminarska");

db.stavki.aggregate([
  { $group: { _id: "$video_id", tip_teksta: { $first: "$tip_teksta" }, stavkov: { $sum: 1 }, povprecje: { $avg: "$stevilo_besed" }, min: { $min: "$stevilo_besed" }, max: { $max: "$stevilo_besed" } } },
  { $project: { _id: 0, video_id: "$_id", tip_teksta: 1, stavkov: 1, povprecje: { $round: ["$povprecje", 2] }, min: 1, max: 1 } },
  { $sort: { video_id: 1 } }
]);

// 3. Primerjava besedišča – kateri videoposnetki imajo podobno vsebino?

use("seminarska");

db.stavki.aggregate([
  { $group: { _id: "$tip_teksta", stavkov: { $sum: 1 }, povprecje: { $avg: "$stevilo_besed" } } },
  { $project: { _id: 0, tip_teksta: "$_id", stavkov: 1, povprecje: { $round: ["$povprecje", 2] } } },
  { $sort: { tip_teksta: 1 } }
]);

// 4. Vsebinski arhiv – kako najdemo videoposnetek na podlagi ključnih besed in tem?

use("seminarska");

db.analize.find(
  { metoda: "TF-IDF" },
  { _id: 0, video_id: 1, besede: "$kljucne_besede.beseda" }
);