const mongoose = require("mongoose");

// Fail fast instead of letting queries hang for 10s+ when the DB is unreachable.
mongoose.set("bufferTimeoutMS", 5000);
// Strip query operators ($ne, $gt, ...) from filter values that come from
// user input, blocking NoSQL injection. Use mongoose.trusted() to opt out.
mongoose.set("sanitizeFilter", true);

const connectDB = async () => {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not set");
  }
  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
    maxPoolSize: 10,
  });
  console.log("Database connected");
};

module.exports = connectDB;
