import { StreetsService, Street } from '../israeliStreets';
import { StreetDocument } from '../types';
import { retryWithBackoff } from '../utils/retry';

export class StreetProcessor {
  static async fetchAndTransformStreet(streetId: number, cityName: string): Promise<StreetDocument> {
    try {
      console.log(`[StreetProcessor] Fetching details for street ID: ${streetId}`);
      
      const street: Street = await retryWithBackoff(
        () => StreetsService.getStreetInfoById(streetId),
        3,
        2000
      );
      
      const document: StreetDocument = {
        streetId: street.streetId,
        region_code: street.region_code,
        region_name: street.region_name,
        city_code: street.city_code,
        city_name: street.city_name || cityName,
        street_code: street.street_code,
        street_name: street.street_name,
        street_name_status: street.street_name_status,
        official_code: street.official_code,
        created_at: new Date(),
        updated_at: new Date()
      };
      
      console.log(`[StreetProcessor] Successfully transformed street: ${street.street_name} (ID: ${streetId})`);
      return document;
    } catch (error: any) {
      console.error(`[StreetProcessor] Error fetching street ${streetId}:`, {
        message: error.message,
        code: error.code,
        response: error.response?.data || error.response?.status
      });
      throw error;
    }
  }

  static async fetchStreetsForCity(city: string): Promise<Array<{streetId: number, street_name: string}>> {
    try {
      const result = await StreetsService.getStreetsInCity(city as any);
      return result.streets;
    } catch (error) {
      console.error(`Error fetching streets for city ${city}:`, error);
      throw error;
    }
  }
}