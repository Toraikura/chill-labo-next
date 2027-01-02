// Only publish confirmed hours. Weekday lunch has no fixed closing time.
export const regularHours = [
  { dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '17:00', closes: '23:00' },
  { dayOfWeek: ['Saturday'], opens: '12:00', closes: '23:00', validFrom: '2027-01-04' },
  { dayOfWeek: ['Sunday'], opens: '00:00', closes: '00:00', validFrom: '2027-01-04' },
];

const calendar = [
  {
    validFrom: '2026-12-26', validThrough: '2026-12-30', opens: '17:00', closes: '23:00',
    ja: '2026年12月26日〜30日は毎日17:00〜23:00に営業します。ランチはお休みです。',
    en: 'Open 17:00–23:00 daily, Dec 26–30, 2026. No lunch service.',
  },
  {
    validFrom: '2026-12-31', validThrough: '2027-01-03', opens: '00:00', closes: '00:00',
    ja: '2026年12月31日〜2027年1月3日は休業します。',
    en: 'Closed Dec 31, 2026–Jan 3, 2027.',
  },
  {
    validFrom: '2027-01-09', validThrough: '2027-01-11', opens: '00:00', closes: '00:00',
    ja: '2027年1月9日〜11日は休業します。',
    en: 'Closed Jan 9–11, 2027.',
  },
];

export const tokyoDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' }).format(new Date());
export function visitInfo(lang, day = tokyoDay) {
  const en = lang === 'en';
  const t = (ja, english) => en ? english : ja;
  const upcoming = calendar.filter(period => period.validThrough >= day);
  const closedDates = upcoming.filter(period => period.opens === '00:00' && period.closes === '00:00');
  const shortDate = (date, includeMonth) => {
    const [, month, dayOfMonth] = date.split('-').map(Number);
    if (!includeMonth) return String(dayOfMonth);
    if (!en) return month + '/' + dayOfMonth;
    return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' }).format(new Date(date));
  };
  const ranges = closedDates.map(({ validFrom, validThrough }) => {
    const firstOfYear = day.slice(0, 4) + '-01-01';
    const start = validFrom < firstOfYear ? firstOfYear : validFrom;
    const label = shortDate(start, true);
    if (start === validThrough) return label;
    return label + t('〜', '–') + shortDate(validThrough, start.slice(0, 7) !== validThrough.slice(0, 7));
  });
  const closed = t('日曜定休', 'Closed Sundays');
  const bookingNote = ranges.length
    ? t(closed + '｜' + ranges.join('・') + ' 休業', closed + ' · ' + ranges.join(' / '))
    : closed;
  const specials = upcoming.map(({ validFrom, validThrough, opens, closes }) => ({
    '@type': 'OpeningHoursSpecification', validFrom, validThrough, opens, closes,
  }));
  const holidayHours = upcoming.map(entry => entry[lang]);
  const reopening = day <= '2027-01-05' ? t(
    '2027年1月4日（月）のバー営業は17:00〜23:00です。ランチは1月5日（火）から再開します。',
    'Bar service on Monday, Jan 4, is 17:00–23:00. Lunch resumes on Tuesday, Jan 5, 2027.'
  ) : '';
  const weekdayLunch = t(
    '火〜金曜は11:00から、ご飯がなくなるまで。早い日は15時頃に終了します。',
    'Tuesday–Friday, lunch starts at 11:00 and ends when the rice runs out, sometimes as early as 15:00.'
  );
  const saturdayLunch = t(
    '土曜は12:00から、ランチメニューのラストオーダーは16:30です。',
    'Saturday lunch starts at 12:00. Last orders for the lunch menu are at 16:30.'
  );
  const lunchGuide = [
    t('ランチは火〜土曜です。月曜と日曜はお休みです。', 'Lunch is served Tuesday–Saturday. There is no lunch on Mondays or Sundays.'),
    weekdayLunch, saturdayLunch,
    ...(reopening ? [t('年始のランチは2027年1月5日（火）からです。', 'The first lunch of 2027 is Tuesday, January 5.')] : []),
  ].join(en ? ' ' : '');
  const barHours = t(
    'バーは月〜金曜17:00〜23:00、土曜12:00〜23:00。日曜は定休日です。',
    'The bar is open Monday–Friday 17:00–23:00 and Saturday 12:00–23:00. Closed on Sundays.'
  );
  const seating = t(
    '店内は1階25席。通常のご予約は16名様まで、横並びは10名様までです。11〜16名様はお席の配置をご相談ください。17名様以上・貸切はお電話でお問い合わせください。',
    'The bar has 25 seats on the first floor. Regular reservations are for up to 16 guests. Up to 10 can sit side by side. For 11–16 guests, please ask about seating arrangements. For 17 or more guests or private hire, please call.'
  );
  return { closed, bookingNote, specials, holidayHours, reopening, weekdayLunch, saturdayLunch, lunchGuide, barHours, seating };
}
