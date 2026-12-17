const multer = require("multer");

const MAX_SIZE_MB = 5;

// The browser-sent type is only a first filter; the controller also checks
// the file really starts with the PDF signature.
const fileFilter = (req, file, cb) => {
  if (file.mimetype === "application/pdf" && file.fieldname === "resume") {
    cb(null, true);
  } else {
    const err = new Error("Only PDF files are allowed");
    err.status = 400;
    cb(err, false);
  }
};

exports.upload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: {
    fileSize: MAX_SIZE_MB * 1024 * 1024,
    files: 1,
    fields: 2,
    parts: 3,
    fieldNameSize: 50,
    fieldSize: 30 * 1024,
  },
});
exports.MAX_SIZE_MB = MAX_SIZE_MB;
