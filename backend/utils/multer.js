const multer = require("multer");

const MAX_SIZE_MB = 5;

const fileFilter = (req, file, cb) => {
  if (file.mimetype === "application/pdf") {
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
  limits: { fileSize: MAX_SIZE_MB * 1024 * 1024, files: 1 },
});
exports.MAX_SIZE_MB = MAX_SIZE_MB;
