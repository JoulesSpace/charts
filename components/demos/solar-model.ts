// The numbers of the scrollytelling example: a model, not measurements. A 10 kWp roof in Central Europe with a
// yield of 950 kWh per kWp a year, spread over the months by rounded typical shares; a household using 4,000 kWh
// a year, a little more in winter. Direct use from the roof (35 % of the household's need without storage, 70 %
// with a 10 kWh battery) are rounded typical values for such a house. Made for this example; free to reuse.

const productionShares = [2.6, 4.4, 7.8, 11.3, 13.2, 13.8, 14.0, 12.6, 9.1, 6.2, 3.0, 2.0];
const useShares = [10, 9, 9, 8, 7.5, 7, 7, 7, 7.5, 8.5, 9.5, 10];

const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthsDe = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

export function solarModel(de = false) {
  const total = 9500;
  const household = 4000;
  const production = productionShares.map((share) => Math.round((total * share) / 100));
  const use = useShares.map((share) => Math.round((household * share) / 100));
  const share = (positions: number[]) =>
    Math.round(positions.reduce((sum, position) => sum + productionShares[position], 0));
  return {
    months: de ? monthsDe : monthsEn,
    production,
    use,
    total,
    household,
    summerShare: share([4, 5, 6, 7]),
    winterShare: share([10, 11, 0, 1]),
    direct: household * 0.35,
    battery: household * 0.7,
  };
}
