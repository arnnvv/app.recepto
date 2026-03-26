// Create this interface to properly type the library
interface CountryData {
  coordinate: [string, string]; // [latitude, longitude] as strings
  name: string;
}

// The library exports an object where keys are ISO country codes and values are CountryData
interface CountryIsoToCoordinates {
  [countryCode: string]: CountryData;
}

declare module "country-iso-to-coordinates" {
  const IsoToLatLong: CountryIsoToCoordinates;
  export default IsoToLatLong;
}
