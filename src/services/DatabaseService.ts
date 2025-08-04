import { MongoClient, Db, Collection } from 'mongodb';
import { CONFIG } from '../config/constants';
import { StreetDocument } from '../types';

export class DatabaseService {
  private client: MongoClient | null = null;
  private db: Db | null = null;
  private collection: Collection<StreetDocument> | null = null;

  async connect(): Promise<void> {
    try {
      this.client = new MongoClient(CONFIG.MONGODB.URL);
      await this.client.connect();
      
      this.db = this.client.db(CONFIG.MONGODB.DB_NAME);
      this.collection = this.db.collection<StreetDocument>(CONFIG.MONGODB.COLLECTION_NAME);
      
      await this.createIndexes();
      
      console.log('Connected to MongoDB');
    } catch (error) {
      console.error('Failed to connect to MongoDB:', error);
      throw error;
    }
  }

  private async createIndexes(): Promise<void> {
    if (!this.collection) return;

    await this.collection.createIndex({ streetId: 1 }, { unique: true });
    
    await this.collection.createIndex({ city_name: 1, street_name: 1 });
    
    await this.collection.createIndex({ region_name: 1 });
    
    console.log('Database indexes created');
  }

  async insertStreet(street: StreetDocument): Promise<void> {
    if (!this.collection) {
      throw new Error('Collection not initialized. Call connect() first.');
    }

    try {
      await this.collection.replaceOne(
        { streetId: street.streetId },
        street,
        { upsert: true }
      );
    } catch (error) {
      console.error('Error inserting street:', error);
      throw error;
    }
  }

  async getStreetCount(): Promise<number> {
    if (!this.collection) {
      throw new Error('Collection not initialized. Call connect() first.');
    }

    return await this.collection.countDocuments();
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.close();
      console.log('Disconnected from MongoDB');
    }
  }
}