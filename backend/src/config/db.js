const env = require('./env');

async function connectDB(mongoose) {
  if (!env.mongoUri) {
    throw new Error('MONGO_URI is missing in environment variables.');
  }
  const conn = await mongoose.connect(env.mongoUri);
  return conn;
}

module.exports = { connectDB };
