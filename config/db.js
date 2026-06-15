const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const connection = await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB Connected");
    return connection;
  } catch (err) {
    console.error("MongoDB connection failed:", err.message);
    return null;
  }
};

module.exports = connectDB;
