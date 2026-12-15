//{ $match: { del_govora: { $in: ["NOUN", "VERB", "ADJ", "PROPN"] } } },

//5.1 Analiza pogostosti besed

use("seminarska");

db.besede.aggregate([
  { $match: { del_govora: { $in: ["NOUN", "ADJ", "PROPN"] } } },
  { $group: { _id: { video_id: "$video_id", lema: "$lema" }, stevilo: { $sum: 1 } } },
  { $sort: { "_id.video_id": 1, stevilo: -1, "_id.lema": 1 } },
  { $group: { _id: "$_id.video_id", top: { $push: { lema: "$_id.lema", stevilo: "$stevilo" } } } },
  { $project: { _id: 0, video_id: "$_id", top10: { $slice: ["$top", 10] } } }
]);

//5.2 Določanje ključnih besed s TF-IDF

use("seminarska");

db.besede.aggregate([
  { $match: { del_govora: { $in: ["NOUN", "ADJ", "PROPN"] } } },
  { $group: { _id: { video_id: "$video_id", lema: "$lema" }, stevilo: { $sum: 1 } } },
  { $setWindowFields: { partitionBy: "$_id.video_id", output: { skupaj: { $sum: "$stevilo" } } } },
  { $setWindowFields: { partitionBy: "$_id.lema", output: { DF: { $count: {} } } } },
  { $project: { _id: 0, video_id: "$_id.video_id", lema: "$_id.lema", stevilo: 1, DF: 1, TF_IDF: { $multiply: [{ $divide: ["$stevilo", "$skupaj"] }, { $ln: { $divide: [4, "$DF"] } }] } } },
  { $sort: { video_id: 1, TF_IDF: -1, lema: 1 } },
  { $group: { _id: "$video_id", kljucne_besede: { $push: { beseda: "$lema", stevilo: "$stevilo", DF: "$DF", ocena: { $round: ["$TF_IDF", 5] } } } } },
  { $project: { _id: 0, video_id: "$_id", kljucne_besede: { $slice: ["$kljucne_besede", 10] } } },
  { $sort: { video_id: 1 } }
]);