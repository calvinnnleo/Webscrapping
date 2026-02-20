export interface WeatherData {
  lokasi: {
    provinsi: string;
    kota: string;
    kecamatan: string;
    desa: string;
    lat: number;
    lon: number;
  };
  data: Array<{
    cuaca: Array<Array<{
      datetime: string;
      value: number; // weather code
      text: string;
    }>>;
    t: Array<Array<{
      datetime: string;
      value: number; // temperature
      text: string;
    }>>;
    hu: Array<Array<{
      datetime: string;
      value: number; // humidity
      text: string;
    }>>;
  }>;
}

export interface CityWeatherMapping {
  [key: string]: string;
}

// New type from our backend
export interface BranchWeather {
  branch_id: string;
  city: string;
  temperature: number | null;
  humidity: number | null;
  weather_code: number | null;
  weather_desc: string | null;
  wind_speed: number | null;
  wind_direction: string | null;
  forecast_date: string | null;
  scraped_at: string;

  // Computed fields for UI convenience
  weather?: string; // mapped from weather_desc or text
}
