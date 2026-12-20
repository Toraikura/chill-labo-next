// Home, menu and tasting guide share the same destinations and tracking names.
export const bookingLinks = {
  line: 'https://lin.ee/qE3X57a',
  reserve: 'https://www.instagram.com/chilllabotokyo/',
  tabelog: 'https://yoyaku.tabelog.com/yoyaku/net_booking_form/index?rcd=13261005',
  gnavi: 'https://r.gnavi.co.jp/plan/7094n0su0000/plan-reserve/plan/vacancy',
  tabelogEn: 'https://tabelog.com/en/tokyo/A1308/A130801/13261005/',
};

export const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
export const ext = (href, label, cls = 'text-link', event = '') => `<a href="${esc(href)}" class="${cls}" target="_blank" rel="noopener noreferrer"${event ? ` data-track="${event}"` : ''}>${label}<span aria-hidden="true">↗</span></a>`;

export function bookingMethods(lang, className) {
  const en = lang === 'en';
  const standard = className || 'button button-outline booking-provider-link';
  const lineLabel = className ? 'LINE' : (en ? 'Reserve via LINE' : 'LINEで予約');
  return [
    ext(bookingLinks.line, lineLabel, className || 'button button-red reservation-link', 'line_outbound'),
    ext(bookingLinks.reserve, 'Instagram DM', standard, 'reservation_outbound'),
    ext(en ? bookingLinks.tabelogEn : bookingLinks.tabelog, en ? 'Tabelog' : '食べログ', standard, 'tabelog_outbound'),
    ext(bookingLinks.gnavi, en ? 'Gurunavi' : 'ぐるなび', standard, 'gnavi_outbound'),
  ].join('');
}

export function phoneLink(lang) {
  return `<a href="tel:+818087008528" data-track="phone_click">${lang === 'en' ? '+81 80 8700 8528' : '080-8700-8528'}</a>`;
}
