declare module "all-the-cities" {
  type City = {
    cityId: number; name: string; altName: string; country: string; adminCode: string; population: number;
    loc: { type: "Point"; coordinates: [number, number] };
  };
  const cities: City[];
  export = cities;
}
declare module "*.css";
declare module "@fontsource-variable/*";
