use("seminarska");

db.analize.deleteMany({});
db.videoposnetki.createIndex({ video_id: 1 }, { unique: true });

const TEME = {
  v01: ["robotika", "računalniški vid", "strojno učenje"],
  v02: ["kibernetska varnost", "zlorabe UI"],
  v03: ["pravo", "ponarejene vsebine", "osebni podatki"],
  v04: ["resničnost informacij", "raba UI", "UI v EU"]
};

const tfidf = db.besede.aggregate([
  { $match: { del_govora: { $in: ["NOUN", "VERB", "ADJ", "PROPN"] } } },
  { $group: { _id: { video_id: "$video_id", lema: "$lema" }, stevilo: { $sum: 1 } } },
  { $setWindowFields: { partitionBy: "$_id.video_id", output: { skupaj: { $sum: "$stevilo" } } } },
  { $setWindowFields: { partitionBy: "$_id.lema", output: { DF: { $count: {} } } } },
  { $project: { _id: 0, video_id: "$_id.video_id", lema: "$_id.lema", stevilo: 1, DF: 1, TF_IDF: { $multiply: [{ $divide: ["$stevilo", "$skupaj"] }, { $ln: { $divide: [4, "$DF"] } }] } } },
  { $sort: { video_id: 1, TF_IDF: -1, lema: 1 } },
  { $group: { _id: "$video_id", kljucne_besede: { $push: { beseda: "$lema", stevilo: "$stevilo", DF: "$DF", ocena: { $round: ["$TF_IDF", 5] } } } } },
  { $project: { _id: 0, video_id: "$_id", kljucne_besede: { $slice: ["$kljucne_besede", 10] } } },
  { $sort: { video_id: 1 } }
]).toArray();

db.analize.insertMany(tfidf.map(d => ({
  video_id: d.video_id,
  metoda: "TF-IDF",
  kljucne_besede: d.kljucne_besede,
  teme: TEME[d.video_id]
})));

const pogostost = db.besede.aggregate([
  { $match: { del_govora: { $in: ["NOUN", "VERB", "ADJ", "PROPN"] } } },
  { $group: { _id: { video_id: "$video_id", lema: "$lema" }, stevilo: { $sum: 1 } } },
  { $sort: { "_id.video_id": 1, stevilo: -1, "_id.lema": 1 } },
  { $group: { _id: "$_id.video_id", top: { $push: { beseda: "$_id.lema", ocena: "$stevilo" } } } },
  { $project: { _id: 0, video_id: "$_id", kljucne_besede: { $slice: ["$top", 10] } } },
  { $sort: { video_id: 1 } }
]).toArray();

db.analize.insertMany(pogostost.map(d => ({
  video_id: d.video_id,
  metoda: "pogostost",
  kljucne_besede: d.kljucne_besede
})));

Object.keys(TEME).forEach(id => {
  db.analize.updateOne({ video_id: id, metoda: "TF-IDF" }, { $set: { teme: TEME[id] } });
});

db.analize.aggregate([
  { $match: { metoda: "TF-IDF" } },
  { $project: { _id: 0, video_id: 1, kljucne_besede: 1, teme: 1 } },
  { $merge: { into: "videoposnetki", on: "video_id", whenMatched: "merge", whenNotMatched: "discard" } }
]);