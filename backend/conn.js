const mongoose = require("mongoose");

// Fail fast instead of letting queries hang for 10s+ when the DB is unreachable.
mongoose.set("bufferTimeoutMS", 5000);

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
