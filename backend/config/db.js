const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // The connection string comes from your .env file
    const conn = await mongoose.connect(process.env.MONGO_URI);
    
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    // Exit the entire Node process if the database fails to connect
    process.exit(1); 
  }
};

module.exports = connectDB;