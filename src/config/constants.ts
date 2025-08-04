export const CONFIG = {
  MONGODB: {
    URL: process.env.MONGODB_URL || 'mongodb://localhost:27017',
    DB_NAME: 'israeli_streets',
    COLLECTION_NAME: 'streets'
  },
  RABBITMQ: {
    URL: process.env.RABBITMQ_URL || 'amqp://guest:guest@localhost:5672',
    QUEUE_NAME: 'street_processing',
    PREFETCH_COUNT: 1
  },
  API: {
    RETRY_ATTEMPTS: 3,
    RETRY_DELAY: 1000,
    RATE_LIMIT_DELAY: 500
  }
};