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
      value: number;
      text: string;
    }>>;
    t: Array<Array<{
      datetime: string;
      value: number;
      text: string;
    }>>;
    hu: Array<Array<{
      datetime: string;
      value: number;
      text: string;
    }>>;
  }>;
}

export interface CityWeatherMapping {
  [key: string]: string; 
}
