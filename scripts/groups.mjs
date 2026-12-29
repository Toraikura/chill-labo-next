import { firstHour, extraQuarterHour, foodCourses, tastingCopy } from './tasting.mjs';
import { visitInfo } from './visit.mjs';
import { bookingLinks, ext, phoneLink } from './booking.mjs';

export function groupGuide(origin, lang) {
  const en = lang === 'en';
  const t = (ja, english) => en ? english : ja;
  const paths = { ja: '/guide/groups/', en: '/en/guide/groups/' };
  const home = origin + (en ? '/en/' : '/');
  const { money, courses, rate } = tastingCopy(lang);
  const { seating, barHours, holidayHours } = visitInfo(lang);
  const [short, long] = foodCourses;
  const ninety = firstHour + extraQuarterHour * 2;
  const guests = [4, 6, 8, 10, 12, 16];
  const rows = guests.map(n => `<tr><th scope="row">${n}${t('名', '')}</th> <td>${money(n * short.price)}</td> <td>${money(n * long.price)}</td></tr>`).join('\n');
  const headline = t('赤坂で日本酒の飲み会を開く方へ', 'Planning a group sake tasting in Akasaka');
  const title = t('赤坂で日本酒の飲み会・団体予約｜2〜16名の予算と席｜チルラボ赤坂', 'Group Sake Tasting in Tokyo | Prices & Seating at Chill Labo Akasaka');
  const description = t(
    `赤坂駅・赤坂見附駅から徒歩約5分。8名で料理付き飲み比べなら2時間${money(short.price * 8)}、3時間${money(long.price * 8)}（合計・税込）。会社の飲み会や新年会に、人数別の料金、席の配置、予約期限をご案内します。`,
    `Planning a team dinner in Akasaka? Sake tasting with food for eight costs ${money(short.price * 8)} for two hours or ${money(long.price * 8)} for three, tax included. See table sizes and booking deadlines.`
  );
  const body = `
  <div class="editorial-body wrap">
    <section class="editorial-summary tasting-cost" id="budget" aria-labelledby="budget-title">
      <h2 id="budget-title">${t('料理付きなら、全員でいくら？', 'How much for the whole table?')}</h2>
      <p>${courses}</p>
      <table>
        <caption>${t('料理と飲み比べを含むコース料金の合計（税込・追加注文別）', 'Group totals for food and sake tasting, including tax. Extra orders are separate.')}</caption>
        <thead><tr><th scope="col">${t('人数', 'Guests')}</th><th scope="col">${t('2時間', '2 hours')}</th><th scope="col">${t('3時間', '3 hours')}</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p>${t('どちらも、おつまみプレート、ポテトサラダ、炙り合鴨ロースを大皿で。3時間コースには、おでん盛り合わせと〆のパスタも付きます。', 'Both courses include shared platters of appetizers, potato salad and seared duck. The three-hour course also includes oden simmered in broth and pasta to finish.')}</p>
      <a class="text-link" href="${home}#courses" data-track="group_courses">${t('料理の詳細と注文時間を見る', 'See dishes and ordering times')}</a>
    </section>
    <section class="editorial-section editorial-section-split" id="tasting" aria-labelledby="tasting-title">
      <div>
        <h2 id="tasting-title">${t('二次会で、90分だけ。', 'After dinner, stay for 90 minutes.')}</h2>
        <p>${t(
          `すでに食事を済ませた8名なら、飲み比べ放題を90分利用して、お一人様${money(ninety)}、合計${money(8 * ninety)}（税込）。料理は別注文で、チャージはかかりません。`,
          `For eight people after dinner, 90 minutes of sake tasting comes to ${money(ninety)} each, or ${money(8 * ninety)} in total, including tax. Food is extra. There is no cover charge with this plan.`
        )}</p>
        <p>${rate}</p>
        <p>${t('日本酒のほか、ビール、焼酎、ソフトドリンクも含まれます。初めての方には、普段好きな飲みものを伺って一杯目を一緒に選びます。', 'Beer, shochu and soft drinks are also included. Our English-speaking staff can help first-time visitors choose a sake based on drinks they already like.')}</p>
        <a class="text-link" href="${home}guide/sake-tasting/#cost" data-track="group_tasting">${t('延長料金を時間別に確認する', 'Compare tasting times and prices')}</a>
      </div>
      <figure><img src="${origin}/assets/images/05-selecting-sake-900.webp" srcset="${origin}/assets/images/05-selecting-sake-480.webp 480w, ${origin}/assets/images/05-selecting-sake-900.webp 900w" sizes="(max-width: 900px) 90vw, 380px" width="900" height="900" alt="${t('店内の冷蔵庫で飲み比べる日本酒を選ぶ様子', 'Choosing a bottle from the sake fridge at Chill Labo')}" loading="lazy" decoding="async"></figure>
    </section>
    <section class="editorial-section" id="seats" aria-labelledby="seats-title">
      <h2 id="seats-title">${t('12人で横一列に座れますか？', 'Can all 12 of us sit in one row?')}</h2>
      <p>${seating}</p>
      <p>${t('たとえば12名の新年会で、お席の近さを重視する場合は、予約時にその旨をお知らせください。ご希望に沿えるか、空席とあわせて確認します。', 'If your team of 12 would like to sit close together, mention this when you contact us. We’ll check possible arrangements along with availability.')}</p>
      <p>${barHours} ${holidayHours.join(en ? ' ' : '')}</p>
      <a class="text-link" href="${home}#access" data-track="group_access">${t('赤坂駅・赤坂見附駅からの地図と入口の写真', 'Map and entrance photo from the Akasaka area')}</a>
    </section>
    <section class="editorial-cta" id="book" aria-labelledby="book-title">
      <h2 id="book-title">${t('人数と希望日が決まったら', 'Ready to ask about a date?')}</h2>
      <p>${t('LINEで「予約」と送るか、InstagramのDMからご連絡ください。日時・人数・希望するコースまたは席のみ・お名前・電話番号をお知らせください。スタッフの返信で予約確定です。', 'Send “予約” on LINE or message us on Instagram. Include the date and time in Tokyo, party size, food course or seats only, name and phone number. Your booking is confirmed when our staff replies.')}</p>
      <div class="actions">${ext(bookingLinks.line, t('LINEで相談', 'Ask on LINE'), 'button button-outline', 'line_outbound')}${ext(bookingLinks.reserve, 'Instagram DM', 'button button-outline', 'reservation_outbound')}</div>
      <p>${t('17名様以上・貸切・当日16時以降のご相談はお電話で。', 'For 17 or more, private hire or same-day requests after 16:00 JST, call ')}${phoneLink(lang)}</p>
      <a class="text-link" href="${home}#booking" data-track="group_to_booking">${t('席のみの予約先とメッセージのひな形', 'Other booking options and a sample message')}</a>
    </section>
  </div>`;
  return {
    lang, paths, canonicalPath: paths[lang], title, description, body, headline,
    datePublished: '2026-12-29', heroImage: '02-oden',
    heroAlt: t('3時間コースで楽しめるチルラボのおでん', 'Oden served with the three-hour course'),
    kicker: 'CHILL LABO AKASAKA / GROUPS',
    h1: t('赤坂で、みんなで<br>日本酒を。', 'Sake tasting<br>for groups'),
    deck: t(
      `赤坂で会社の飲み会や新年会を開くなら、8名の料理付きコースは2時間で合計${money(8 * short.price)}（税込）。横並びで座れるのは10名様までです。`,
      `For a team dinner in Akasaka, two hours of sake tasting with food for eight costs ${money(8 * short.price)} in total, tax included. Up to ten guests can sit side by side.`
    ),
    breadcrumb: t('団体予約の予算と席', 'Group bookings'),
    jumpLinks: `<nav class="tasting-links" aria-label="${t('このページの目次', 'On this page')}"><a href="#budget">${t('人数別料金', 'Budget')}</a><a href="#tasting">${t('二次会', 'After dinner')}</a><a href="#seats">${t('席の配置', 'Seating')}</a><a href="#book">${t('予約', 'Booking')}</a></nav>`,
  };
}
