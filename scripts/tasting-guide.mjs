import { firstHour, extraQuarterHour, tastingCopy } from './tasting.mjs';
import { visitInfo } from './visit.mjs';
import { bookingMethods, phoneLink } from './booking.mjs';

export function tastingGuide(origin, lang) {
  const en = lang === 'en';
  const t = (ja, english) => en ? english : ja;
  const paths = { ja: '/guide/sake-tasting/', en: '/en/guide/sake-tasting/' };
  const home = `${origin}${en ? '/en/' : '/'}`;
  const { barHours, holidayHours } = visitInfo(lang);
  const { money, rate, courses, odenAvailability, tableCharge } = tastingCopy(lang);
  const title = t('初めての日本酒飲み比べ｜1人・2人の料金と楽しみ方｜チルラボ赤坂', 'Sake Tasting Prices for One or Two | Chill Labo Akasaka');
  const ninetyMinutes = firstHour + 2 * extraQuarterHour;
  const description = t(
    `赤坂のチルラボで90分飲み比べると、1名${money(ninetyMinutes)}、2名${money(2 * ninetyMinutes)}（税込・料理別）。60分からの料金例、最初の一杯の選び方、料理付きコースとの違いをご案内します。`,
    `A 90-minute sake tasting at Chill Labo Akasaka costs ${money(ninetyMinutes)} for one or ${money(2 * ninetyMinutes)} for two, including tax. See how to choose a sake, order food and book in English.`
  );
  const priceRows = [60, 75, 90, 120].map(minutes => {
    const price = firstHour + (minutes - 60) / 15 * extraQuarterHour;
    return `<tr><th scope="row">${minutes}${t('分', ' min')}</th> <td>${money(price)}</td> <td>${money(price * 2)}</td></tr>`;
  }).join('\n');
  const body = `
  <div class="editorial-body wrap">
    <section class="editorial-summary tasting-cost" id="cost" aria-labelledby="cost-heading">
      <h2 id="cost-heading">${t('何分で、いくら？', 'What does a tasting cost?')}</h2>
      <p>${rate} ${t('料理は別注文です。', 'Food is ordered separately.')}</p>
      <p>${tableCharge}</p>
      <table>
        <caption>${t('飲み比べ料金（税込・料理別）', 'Tasting prices in yen, tax included. Food is extra.')}</caption>
        <thead><tr><th scope="col">${t('滞在時間', 'Time')}</th><th scope="col">${t('1名', 'One guest')}</th><th scope="col">${t('2名合計', 'Two guests')}</th></tr></thead>
        <tbody>${priceRows}</tbody>
      </table>
      <p>${t(
        `たとえば、2人で90分なら合計${money(ninetyMinutes * 2)}。1人分は最初の1時間に15分の延長を2回加えた金額です。`,
        `For example, 90 minutes for two comes to ${money(ninetyMinutes * 2)}. That’s the first hour plus two 15-minute extensions for each guest.`
      )}</p>
      <a class="text-link" href="#visit" data-track="guide_booking_options">${t('飲み比べの席を予約する', 'Book a table for sake tasting')}<span aria-hidden="true">↓</span></a>
    </section>

    <section class="editorial-section" id="taste" aria-labelledby="taste-heading">
      <h2 id="taste-heading">${t('最初の一杯は、いつもの飲みものから。', 'Start with a drink you already like.')}</h2>
      <p>${t('銘柄を覚えてくる必要はありません。たとえば、こんなふうにスタッフに伝えてみてください。', 'You can ask our staff in English. If you’d like to try ordering in Japanese, here are two phrases you can say or show us.')}</p>
      <div class="editorial-phrases">
        <p>${t('「白ワインが好きです。<strong>果物のような香り</strong>のものはありますか？」', '“I like white wine. Could I try something fruity?”<br><span lang="ja">白ワインが好きです。果物のような香りのものはありますか？</span>')}</p>
        <p>${t('「普段はビールです。<strong>後味がすっきり</strong>したものをください」', '“I usually drink beer. I’d like a clean finish.”<br><span lang="ja">普段はビールです。後味がすっきりしたものをください。</span>')}</p>
      </div>
      <p>${t('次の一杯では、ひとつだけ条件を変えてみましょう。「香りは同じくらいで、もう少し甘さ控えめに」。好みを伝える手がかりがひとつ増えます。', 'For the next pour, change one thing. Try asking for a similar aroma with a little less sweetness. Compare what you smell first with the taste that lingers after a sip.')}</p>
      ${en ? '' : `<a class="text-link" href="${origin}/guide/sake-karakuchi/">「辛口」を頼むときの伝え方</a>`}
    </section>

    <section class="editorial-section editorial-section-split" id="food" aria-labelledby="food-heading">
      <div>
        <h2 id="food-heading">${t('おでんを添える？<br>料理付きにする？', 'Oden on the side or a food course?')}</h2>
        <p>${odenAvailability}${t('飲み比べに単品で追加できるので、一人で少しつまみたいときにもどうぞ。', ' You can order a portion of oden, a Japanese dish simmered in broth, alongside your tasting. It’s also an option for solo guests.')}</p>
        <p>${courses}</p>
        <p><a class="text-link" href="${home}guide/groups/" data-track="group_guide">${t('団体予約の人数別予算と席の配置', 'Group prices and seating')}</a></p>
        <a class="text-link" href="${home}#courses">${t('コースの料理と予約条件を見る', 'See the dishes and booking terms')}</a>
      </div>
      <figure><img src="${origin}/assets/images/02-oden-900.webp" srcset="${origin}/assets/images/02-oden-480.webp 480w, ${origin}/assets/images/02-oden-900.webp 900w" sizes="(max-width: 900px) 90vw, 380px" width="900" height="900" alt="${t('チルラボ赤坂で出汁を含ませたおでん', 'Oden simmering in broth at Chill Labo Akasaka')}" loading="lazy" decoding="async"></figure>
    </section>

    <section class="editorial-cta" id="visit" aria-labelledby="visit-heading">
      <h2 id="visit-heading">${t('飲み比べのご予約', 'Book a table')}</h2>
      <p>${barHours} ${holidayHours.join(en ? ' ' : '')}</p>
      <p>${t('LINEではトークに「予約」と送ってください。LINEとInstagramのDMは、スタッフの返信で予約が確定します。', 'On LINE, send “予約” (reservation) in the chat. For LINE and Instagram DM, your booking is confirmed when our staff replies.')}</p>
      <div class="guide-providers">${bookingMethods(lang, 'button button-outline')}</div>
      <p>${t('当日16時以降のご予約はお電話で。', 'For same-day reservations after 16:00 JST, please call ')}${phoneLink(lang)}${t('', '.')}</p>
      <p>${t('空席があれば予約なしでもご利用いただけます。赤坂駅・赤坂見附駅から徒歩約5分、東京都港区赤坂4-3-27の1階です。', 'Walk-ins are welcome when seats are available. Find us on the ground floor (1F) at 4-3-27 Akasaka, Minato-ku, Tokyo, about a five-minute walk from Akasaka or Akasaka-mitsuke Station.')}</p>
      <div class="guide-details">
        <a class="text-link" href="${home}#booking" data-track="guide_to_booking">${t('予約の詳細と文例', 'Booking details and sample message')}</a>
        <a class="text-link" href="${home}#access" data-track="guide_to_access">${t('営業時間と地図', 'Hours and directions')}</a>
      </div>
    </section>
  </div>`;

  return {
    lang, paths, canonicalPath: paths[lang], title, description, body,
    datePublished: '2026-12-20',
    headline: t('初めての日本酒飲み比べ', 'Your first sake tasting at Chill Labo Akasaka'),
    jumpLinks: `<nav class="tasting-links" aria-label="${t('このページの目次', 'On this page')}">
        <a href="#cost">${t('料金例', 'Prices')}</a>
        <a href="#taste">${t('選び方', 'First sip')}</a>
        <a href="#food">${t('料理', 'Food')}</a>
        <a href="#visit" data-track="guide_booking_options">${t('予約', 'Booking')}</a>
      </nav>`,
    heroImage: '05-selecting-sake',
    heroAlt: t('チルラボ赤坂の冷蔵庫から飲み比べの一本を選ぶ様子', 'Choosing a bottle from the sake fridge at Chill Labo Akasaka'),
    kicker: 'CHILL LABO AKASAKA / SAKE TASTING',
    h1: t('初めての<br>日本酒飲み比べ', 'Your first<br>sake tasting'),
    deck: t('100種類以上から、好みの一杯を探す。赤坂のチルラボでの料金と、飲み比べの始め方をご紹介します。', 'Explore over 100 varieties of sake in small pours at our bar in Akasaka, Tokyo. Here’s how to plan your visit and pick your first glass.'),
    breadcrumb: t('日本酒の飲み比べガイド', 'Sake tasting guide'),
  };
}
