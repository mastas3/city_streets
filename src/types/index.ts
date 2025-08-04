export interface StreetMessage {
  streetId: number;
  city: string;
  timestamp: Date;
}

export interface StreetDocument {
  streetId: number;
  region_code: number;
  region_name: string;
  city_code: number;
  city_name: string;
  street_code: number;
  street_name: string;
  street_name_status: string;
  official_code: number;
  created_at: Date;
  updated_at: Date;
}