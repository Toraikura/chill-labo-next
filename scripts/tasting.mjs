// The published rates are tax-inclusive, per guest. Course prices include food.
export const firstHour = 3300;
export const extraQuarterHour = 275;
export const eveningCover = 550;
export const foodCourses = [
  { hours: 2, price: 6600 },
  { hours: 3, price: 8800 },
];
export const amount = value => value.toLocaleString('en-US');

export function tastingCopy(lang) {
  const en = lang === 'en';
  const money = value => en ? `¥${amount(value)}` : `${amount(value)}円`;
  const rate = en
    ? `Sake tasting costs ${money(firstHour)} per person for the first hour, including tax. Each additional 15 minutes costs ${money(extraQuarterHour)} and is added automatically.`
    : `日本酒の飲み比べ放題は、最初の1時間がお一人様${money(firstHour)}（税込）。その後は15分ごとに${money(extraQuarterHour)}（税込）で自動延長です。`;
  const courseTerms = en
    ? 'Available for 2–16 guests, Monday–Friday, with booking at least 2 days ahead.'
    : '2〜16名様、月〜金、2日前までのご予約制です。';
  const courses = en
    ? `Tasting with food costs ${money(foodCourses[0].price)} for 2 hours or ${money(foodCourses[1].price)} for 3 hours per person, including tax. ${courseTerms}`
    : `料理付きコースは2時間${money(foodCourses[0].price)}、3時間${money(foodCourses[1].price)}（各お一人様・税込）。${courseTerms}`;
  const odenAvailability = en
    ? 'Oden is available every day we’re open.'
    : 'おでんは営業日毎日ご用意しています。';
  const tableCharge = en
    ? `For à la carte orders in the evening, the cover charge is ${money(eveningCover)} per person, including tax. There is no cover charge with a paid sake tasting plan or at lunch.`
    : `夜の単品利用はお一人様${money(eveningCover)}（税込）のカバーチャージがかかります。有料の日本酒飲み比べプランとランチは、チャージなしです。`;
  return { money, rate, courseTerms, courses, odenAvailability, tableCharge };
}
