const dns = require('dns');
const env = require('./env');

const PUBLIC_DNS = ['8.8.8.8', '1.1.1.1'];
const SRV_DNS_ERRORS = ['ECONNREFUSED', 'ETIMEOUT', 'ESERVFAIL', 'ENOTFOUND', 'EREFUSED'];

function isSrvLookupFailure(err) {
  return Boolean(err && err.syscall === 'querySrv' && SRV_DNS_ERRORS.includes(err.code));
}

/**
 * mongodb+srv:// URIs need a DNS SRV lookup. Some routers / mobile hotspots refuse SRV
 * queries, so on that specific failure we retry once through public DNS resolvers.
 */
async function connectDB(mongoose) {
  if (!env.mongoUri) {
    throw new Error('MONGO_URI is missing in environment variables.');
  }
  try {
    return await mongoose.connect(env.mongoUri);
  } catch (err) {
    if (!isSrvLookupFailure(err)) throw err;
    console.warn(`[db] SRV lookup failed via ${dns.getServers().join(', ')} (${err.code}); retrying with public DNS.`);
    dns.setServers(PUBLIC_DNS);
    return mongoose.connect(env.mongoUri);
  }
}

module.exports = { connectDB };
