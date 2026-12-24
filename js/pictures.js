/* ছবি (pictures) for picture questions. Painted pictures live in images/.
   Use in questions.js as img: "name". To add one, put images/name.jpg here and add the name below. */
var PICTURES = (function () {
  var names = ["ark", "basket", "boat", "cainabel", "calf", "chariot", "coat", "coins", "daniel", "david", "jonah",
    "ladder", "loaves", "magi", "nativity", "ram", "rooster", "tomb", "tree",
    "burningbush", "fleece", "fishnet", "serpent", "handwriting", "jars", "lamps", "well",
    "stones", "walls", "rainbow", "manna", "dove", "sheep",
    "redsea", "tablets", "samaritan", "prodigal", "ruth", "samson"];
  var out = {};
  names.forEach(function (n) { out[n] = '<img src="images/' + n + '.jpg" alt="" width="960" height="540" decoding="async">'; });
  return out;
})();
// Load every picture of a question set ahead of time, so it shows at once.
function preloadPictures(list) {
  (list || []).forEach(function (q) { if (q && q.img && PICTURES[q.img]) { var i = new Image(); i.src = "images/" + q.img + ".jpg"; } });
}
if (typeof module !== "undefined") module.exports = PICTURES;
