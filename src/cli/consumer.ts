#!/usr/bin/env node

import { QueueService } from '../services/QueueService';
import { DatabaseService } from '../services/DatabaseService';
import { StreetProcessor } from '../services/StreetProcessor';
import { StreetMessage } from '../types';
import { CONFIG } from '../config/constants';

async function main() {
  console.log('Starting consumer service...');

  const queueService = new QueueService();
  const databaseService = new DatabaseService();

  try {
    await queueService.connect();
    await databaseService.connect();

    let processedCount = 0;
    let errorCount = 0;

    await queueService.consumeMessages(async (message: StreetMessage) => {
      const startTime = Date.now();
      try {
        console.log(`\n[Consumer] Processing street ${message.streetId} from ${message.city}...`);

        const streetDocument = await StreetProcessor.fetchAndTransformStreet(
          message.streetId,
          message.city
        );

        console.log(`[Consumer] Saving to MongoDB...`);
        await databaseService.insertStreet(streetDocument);

        processedCount++;
        const duration = Date.now() - startTime;
        console.log(`[Consumer] ✓ Successfully processed street ${message.streetId} - "${streetDocument.street_name}" (Total: ${processedCount}, Duration: ${duration}ms)`);
        
        if (CONFIG.API.RATE_LIMIT_DELAY > 0) {
          await new Promise(resolve => setTimeout(resolve, CONFIG.API.RATE_LIMIT_DELAY));
        }

      } catch (error: any) {
        errorCount++;
        const duration = Date.now() - startTime;
        console.error(`[Consumer] ✗ Failed to process street ${message.streetId} after ${duration}ms:`, {
          error: error.message,
          code: error.code,
          response: error.response?.data || error.response?.status || 'No response data'
        });
        
        if (error.response?.status === 503 || error.code === 'ERR_BAD_RESPONSE') {
          console.error(`[Consumer] API returned 503 - Service Unavailable. Message will be requeued.`);
        }
        
        throw error;
      }
    });

    setInterval(async () => {
      const totalInDb = await databaseService.getStreetCount();
      console.log(`\n📊 Statistics:`);
      console.log(`   - Processed: ${processedCount}`);
      console.log(`   - Errors: ${errorCount}`);
      console.log(`   - Total in DB: ${totalInDb}`);
      console.log(`   - Success rate: ${processedCount > 0 ? ((processedCount / (processedCount + errorCount)) * 100).toFixed(2) : 0}%\n`);
    }, 30000);

    console.log('Consumer is running. Press Ctrl+C to stop.');

  } catch (error) {
    console.error('Error in consumer:', error);
    process.exit(1);
  }
}

let isShuttingDown = false;

process.on('SIGINT', async () => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log('\nReceived SIGINT, shutting down gracefully...');
  
  setTimeout(() => {
    console.log('Forcing shutdown...');
    process.exit(0);
  }, 5000);
});

main().catch(error => {
  console.error('Unhandled error:', error);
  process.exit(1);
});