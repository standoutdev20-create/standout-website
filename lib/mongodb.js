// Database: MongoDB Atlas only. Set MONGO_URL (mongodb+srv://…) and DB_NAME in .env.
import { MongoClient } from 'mongodb'

const uri = process.env.MONGO_URL
const dbName = process.env.DB_NAME || 'standout_website'

if (!uri) {
  console.warn('MONGO_URL is not set — set it in .env to your MongoDB Atlas connection string (mongodb+srv://…)')
}

let clientPromise

function createClientPromise() {
  const client = new MongoClient(uri)
  return client.connect()
}

// Connect lazily on first use so importing this module (e.g. during
// `next build` page-data collection) never needs MONGO_URL or a live DB.
function getClientPromise() {
  if (process.env.NODE_ENV === 'development') {
    // Reuse the connection across hot-reloads in dev so we don't open a new
    // connection pool on every file change.
    if (!global._mongoClientPromise) {
      global._mongoClientPromise = createClientPromise()
    }
    return global._mongoClientPromise
  }
  if (!clientPromise) {
    clientPromise = createClientPromise()
  }
  return clientPromise
}

export async function getDb() {
  const client = await getClientPromise()
  return client.db(dbName)
}
