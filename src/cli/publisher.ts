#!/usr/bin/env node

import { QueueService } from '../services/QueueService';
import { StreetProcessor } from '../services/StreetProcessor';
import { cities } from '../israeliStreets/cities';
import { StreetMessage } from '../types';

async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0 || !args.includes('--city')) {
    console.error('Usage: npm run start:publisher -- --city "City Name"');
    console.error('Available cities:');
    Object.keys(cities).forEach(city => console.error(`  - ${city}`));
    process.exit(1);
  }

  const cityIndex = args.indexOf('--city');
  const cityName = args[cityIndex + 1];

  if (!cities.hasOwnProperty(cityName)) {
    console.error(`Error: City "${cityName}" not found in the list of available cities.`);
    console.error('Available cities:');
    Object.keys(cities).forEach(city => console.error(`  - ${city}`));
    process.exit(1);
  }

  console.log(`Starting publisher for city: ${cityName}`);

  const queueService = new QueueService();

  try {
    await queueService.connect();

    console.log(`Fetching streets for ${cityName}...`);
    const streets = await StreetProcessor.fetchStreetsForCity(cityName);
    console.log(`Found ${streets.length} streets in ${cityName}`);

    let publishedCount = 0;
    for (const street of streets) {
      const message: StreetMessage = {
        streetId: street.streetId,
        city: cityName,
        timestamp: new Date()
      };

      await queueService.publishMessage(message);
      publishedCount++;

      if (publishedCount % 100 === 0) {
        console.log(`Published ${publishedCount}/${streets.length} streets...`);
      }
    }

    console.log(`Successfully published ${publishedCount} streets to the queue`);

  } catch (error) {
    console.error('Error in publisher:', error);
    process.exit(1);
  } finally {
    await queueService.disconnect();
  }
}

process.on('SIGINT', async () => {
  console.log('\nReceived SIGINT, shutting down gracefully...');
  process.exit(0);
});

main().catch(error => {
  console.error('Unhandled error:', error);
  process.exit(1);
});