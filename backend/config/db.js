const mongoose = require('mongoose');

// Defence-in-depth against NoSQL operator injection: any `$`-prefixed keys in
// query filters built from user input are neutralised by Mongoose.
mongoose.set('sanitizeFilter', true);
mongoose.set('strictQuery', true);

const connectDB = async (uri) => {
  try {
    const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
