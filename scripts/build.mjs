import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { buildLegacy } from './legacy.mjs';
import { buildEditorialPages } from './editorial.mjs';
import { buildPrivacyPages } from './privacy.mjs';
import { amount, extraQuarterHour, firstHour, foodCourses, tastingCopy } from './tasting.mjs';
import { bookingLinks, bookingMethods, esc, ext, phoneLink } from './booking.mjs';
import { pageDates } from './page-dates.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const origin = (process.env.SITE_ORIGIN || 'https://toraikura.github.io/chill-labo-next').replace(/\/$/, '');
const indexable = process.env.SITE_INDEXABLE === 'true';
if (!/^https:\/\//.test(origin)) throw new Error('SITE_ORIGIN must be an HTTPS URL');
if (indexable && new URL(origin).hostname.endsWith('github.io')) throw new Error('Keep the preview noindex until the official-domain launch');
const links = {
  ...bookingLinks,
  maps: 'https://maps.app.goo.gl/GPKRcTt7F3grPJck7',
  tabelogListing: 'https://tabelog.com/tokyo/A1308/A130801/13261005/',
  gnaviListing: 'https://r.gnavi.co.jp/7094n0su0000/',
  sat: 'https://sakearttokyo.com/',
  play: 'https://toraikura.github.io/sat-fermentation-playground/',
};
const gaMeasurementId = origin === 'https://chilllabo.tokyo'
  ? (process.env.GA_MEASUREMENT_ID || 'G-GL74MVB738').trim()
  : '';
if (gaMeasurementId && !/^G-[A-Z0-9]+$/i.test(gaMeasurementId)) throw new Error('GA_MEASUREMENT_ID must look like a GA4 measurement ID');
const gaHead = gaMeasurementId
  ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(gaMeasurementId)}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag('js',new Date());gtag('config','${esc(gaMeasurementId)}');</script>`
  : '';
const clarityProjectId = origin === 'https://chilllabo.tokyo'
  ? (process.env.CLARITY_PROJECT_ID || 'ys8l0f6sqd').trim()
  : '';
if (clarityProjectId && !/^[A-Za-z0-9_-]+$/.test(clarityProjectId)) throw new Error('CLARITY_PROJECT_ID contains unsupported characters');
const clarityHead = clarityProjectId
  ? `<script>(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${esc(clarityProjectId)}");</script>`
  : '';
const analyticsHead = `${gaHead}${clarityHead}`;
const hotels = [
  ['アパホテル〈赤坂見附〉', 'APA Hotel Akasaka Mitsuke', '3-19-10'],
  ['OMO3東京赤坂 by 星野リゾート', 'OMO3 Tokyo Akasaka by Hoshino Resorts', '4-3-2'],
  ['スーパーホテルPremier赤坂', 'SUPER HOTEL Premier Akasaka', '3-16-7'],
  ['センチュリオンホテル レジデンシャル赤坂', 'Centurion Hotel Residential Akasaka', '3-12-3'],
  ['センチュリオンホテル グランド赤坂', 'Centurion Hotel Grand Akasaka', '3-19-3'],
  ['ザ・センチュリオン クラシック赤坂', 'The Centurion Classic Akasaka', '3-11-8'],
  ['the b 赤坂見附', 'the b akasaka-mitsuke', '3-21-7'],
  ['ホテルヒラリーズ赤坂', 'Hotel Hillarys Akasaka', '3-12-5'],
];

function render(lang) {
  const en = lang === 'en';
  const t = (ja, english) => en ? english : ja;
  const base = en ? '../' : './';
  const canonical = `${origin}/${en ? 'en/' : ''}`;
  const title = t('赤坂の日本酒バーで飲み比べ｜Chill Labo Akasaka（チルラボ）', 'Sake Tasting in Akasaka, Tokyo | Chill Labo Sake Bar');
  const { rate, courses, courseTerms, odenAvailability } = tastingCopy(lang);
  const description = t(
    `赤坂駅・赤坂見附駅から徒歩約5分。100種類以上の日本酒を少しずつ飲み比べ、スタッフと一緒に好きな一杯を探せます。最初の1時間${amount(firstHour)}円、以降15分ごとに${amount(extraQuarterHour)}円（税込）。初心者・お一人様も歓迎です。`,
    `Choose from 100+ varieties of sake and compare small pours with tips in English. ¥${amount(firstHour)} for the first hour, then ¥${amount(extraQuarterHour)} per 15 minutes. Solo guests welcome.`
  );
  const maps = (short = false) => ext(links.maps, short ? t('地図', 'Maps') : 'Google Maps', 'button button-outline', 'maps_outbound');
  const bookingChooser = (withMaps = false, className = '') => `<div class="booking-entry ${className}">
    <div class="actions booking-providers-desktop">${bookingMethods(lang)}${withMaps ? maps(true) : ''}</div>
    <div class="actions booking-providers-mobile"><details class="booking-chooser"><summary class="button button-red">${t('予約する', 'Book')}<span aria-hidden="true">＋</span></summary><div class="booking-chooser-panel">${bookingMethods(lang, 'booking-chooser-link')}</div></details>${withMaps ? maps(true) : ''}</div>
  </div>`;
  const actions = () => bookingChooser(true, 'inline-actions');
  const photo = (name, large, width, height, alt, cls = '', eager = false) => `<img class="${cls}" src="${base}assets/images/${name}-${large}.webp" srcset="${base}assets/images/${name}-480.webp 480w, ${base}assets/images/${name}-${large}.webp ${large}w" sizes="${eager ? '(max-width: 600px) 450px, 600px' : '(max-width: 700px) 100vw, 50vw'}" width="${width}" height="${height}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
  const tableCharge = t('単品注文のみの場合、チャージは平日お一人様550円（税込）、土日は無料です。飲み比べ放題にはチャージがかかりません。', 'For à la carte orders only, the weekday table charge is ¥550 per person, including tax. There is no table charge on Saturdays or Sundays, or with the sake tasting plan.');
  const familyVisits = t('お子様連れのお客様は、ランチを含め営業時間内の17時までご利用いただけます。', 'Families with children are welcome during opening hours until 5 p.m., including lunch.');
  const specials = [
    {
      validFrom: '2026-12-26', validThrough: '2026-12-30', opens: '17:00', closes: '23:00',
      text: t('2026年12月26日〜30日は毎日17:00〜23:00に営業します。ランチはお休みです。', 'Open 17:00–23:00 daily, Dec 26–30, 2026. No lunch service.'),
    },
    {
      validFrom: '2026-12-31', validThrough: '2027-01-03', opens: '00:00', closes: '00:00',
      text: t('12月31日〜2027年1月3日は休業します。', 'Closed Dec 31, 2026–Jan 3, 2027.'),
    },
    {
      validFrom: '2027-01-09', validThrough: '2027-01-11', opens: '00:00', closes: '00:00',
      text: t('1月9日〜11日は休業します。', 'Closed Jan 9–11, 2027.'),
    },
  ];
  const holidayHours = specials.map(({ text }) => text);
  const weekdayLunch = t(
    '火〜金曜は11:00から、ご飯がなくなるまで。早い日は15時頃に終了します。',
    'Tuesday–Friday, lunch starts at 11:00 and ends when the rice runs out, sometimes as early as 15:00.'
  );
  const saturdayLunch = t(
    '土曜は12:00から、ランチメニューのラストオーダーは16:30です。',
    'Saturday lunch starts at 12:00. Last orders for the lunch menu are at 16:30.'
  );
  const lunchGuide = [
    t('2027年1月5日（火）から、ランチは火〜土曜です。', 'From January 5, 2027, we serve lunch Tuesday–Saturday.'),
    weekdayLunch, saturdayLunch,
  ].join(en ? ' ' : '');
  const weekendGuide = t(
    '年明けは土曜も12:00〜23:00に営業します。飲み比べもできます。日曜は定休日です。料理付きコースは月〜金に承ります。',
    'From January 2027, we’re open on Saturdays from 12:00 to 23:00 and closed on Sundays. Courses with food are available Monday–Friday.'
  );
  const faqs = [
    [t('日本酒に詳しくなくても大丈夫？', 'Do I need to know about sake?'), t('もちろんです。普段好きな飲みものや味から、一緒に探しましょう。初心者の方、お一人様も歓迎しています。', 'Not at all. Tell us about the drinks and flavors you enjoy, and we can help you explore. Beginners and solo guests are welcome.')],
    [t('日本酒の飲み比べ放題はいくらですか？', 'How much does sake tasting cost?'), rate + t('料理は別注文です。', ' Food is ordered separately.'), './guide/sake-tasting/#cost', t('1名・2名の料金例を見る', 'See prices for one or two')],
    [t('チャージはかかりますか？', 'Is there a table charge?'), tableCharge],
    [t('英語でも相談できますか？', 'Is English support available?'), t('英語対応スタッフがおり、一部メニューにも英語表記があります。気軽にお声がけください。', 'English-speaking staff are available, and some menu information is in English. Please feel free to ask for help.')],
    [t('予約なしでも入れますか？', 'Can I walk in without a reservation?'), t('お席があればご案内できます。金曜日の3名様以上は、ご予約をおすすめします。16時以降の当日予約はお電話でお問い合わせください。', 'Walk-ins are welcome when seats are available. We recommend booking for Friday groups of three or more. For same-day reservations after 16:00 JST, please call.')],
    [t('料理付きコースはありますか？', 'Do you offer tasting courses with food?'), courses + t('17名様以上・貸切はお電話でご相談ください。', ' For 17 or more guests or private hire, please call.'), '#courses', t('料理付きコースを見る', 'See the food courses')],
    [t('土日も日本酒の飲み比べはできますか？', 'Can I taste sake on weekends?'), [weekendGuide, ...holidayHours].join(en ? ' ' : ''), '#hours', t('特別営業を含む営業時間を見る', 'Check hours and special dates')],
    [t('ランチは何曜日の何時までですか？', 'When do you serve lunch?'), lunchGuide, '#hours', t('ランチと休業日を確認する', 'Check lunch hours and closures')],
    [t('日本酒以外の飲みものは？', 'Are other drinks available?'), t('飲み比べ放題には、焼酎・ビール・ソフトドリンクも含まれます。日本酒は冷酒・常温・熱燗を楽しめます。', 'Shochu, beer and soft drinks are also included in the tasting plan. Sake is available chilled, at room temperature and warm.')],
    [t('食べものの持ち込みはできますか？', 'Can I bring my own food?'), t('フードの持ち込みはご遠慮いただいています。店内のおつまみをお楽しみください。', 'Please do not bring outside food. We serve appetizers at the bar. ') + odenAvailability],
    [t('駅からどのくらいですか？', 'How do I get there?'), t('赤坂駅・赤坂見附駅から、それぞれ徒歩約5分。東京都港区赤坂4-3-27の1Fです。路地の写真とGoogle Mapsをご確認ください。', 'We are about a 5-minute walk from either Akasaka Station or Akasaka-mitsuke Station. The bar is on 1F at 4-3-27 Akasaka, Minato-ku, Tokyo. See the alley photo and Google Maps for directions.')],
    [t('支払い方法は？', 'How can I pay?'), t('現金・クレジットカード・交通系IC・PayPayをご利用いただけます。', 'We accept cash, credit cards, transit IC cards and PayPay.')],
    [t('何名まで予約できますか？', 'How many guests can I book for?'), t('通常のご予約は16名様まで承ります。店内は1階25席。横並びは10名様まで、11〜16名様はお席の配置をご相談ください。17名様以上・貸切はお電話でお問い合わせください。', 'Regular reservations are available for up to 16 guests. The bar has 25 seats on the first floor. Up to 10 guests can sit side by side; please discuss seating arrangements for 11–16 guests. For 17 or more guests or private hire, please call.')],
    [t('店内で喫煙できますか？', 'Is smoking allowed?'), t('店内は禁煙です。屋外に喫煙スペースがあります。', 'The bar is non-smoking indoors. A smoking area is available outside.')],
    [t('子ども連れで利用できますか？', 'Can I visit with children?'), familyVisits],
    [t('お客様用のコンセントはありますか？', 'Are electrical outlets available for guests?'), t('お客様用のコンセントはありません。', 'There are no electrical outlets for guest use.')],
  ];
  const menuItem = (name, description, price, section) => ({
    '@type': 'MenuItem', name, description,
    offers: { '@type': 'Offer', price, priceCurrency: 'JPY', url: `${canonical}#${section}` },
  });
  const bar = {
    '@type': 'BarOrPub', '@id': `${origin}/#chill-labo-akasaka`,
    name: 'Chill Labo Akasaka', alternateName: ['チルラボ赤坂', 'チルラボ', 'Chill Labo'], description,
    url: canonical, telephone: '+81-80-8700-8528',
    image: ['01-pouring-900', '05-selecting-sake-900', '02-oden-900', '07-alley-960']
      .map(name => `${origin}/assets/images/${name}.webp`),
    hasMenu: {
      '@type': 'Menu', inLanguage: lang, url: `${canonical}#pricing`,
      name: t('日本酒の飲み比べと料理付きコース', 'Sake tasting and courses with food'),
      hasMenuItem: [
        menuItem(t('日本酒飲み比べ放題・最初の1時間', 'Sake tasting · first hour'), rate + t('チャージなし。料理は別注文です。', ' No table charge. Food is ordered separately.'), firstHour, 'pricing'),
        ...foodCourses.map(({ hours, price }) => menuItem(
          t(`${hours}時間料理付き飲み比べコース`, `${hours}-hour sake tasting with food`),
          t('お一人様・税込。', 'Per person, tax included. ') + courseTerms, price, 'courses'
        )),
      ],
    },
    address: { '@type': 'PostalAddress', streetAddress: '4-3-27 Akasaka, 1F', addressLocality: 'Minato-ku', addressRegion: 'Tokyo', postalCode: '107-0052', addressCountry: 'JP' },
    openingHoursSpecification: [
      { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Thursday', 'Friday'], opens: '11:00', closes: '17:00', validFrom: '2026-12-01', validThrough: '2026-12-25' },
      { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Wednesday'], opens: '11:00', closes: '14:30', validFrom: '2026-12-02', validThrough: '2026-12-25' },
      { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '17:00', closes: '23:00' },
      // January weekday lunch ends when rice sells out. Keep the estimate in the lunch description, not a fixed closing time.
      { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Saturday'], opens: '12:00', closes: '23:00', validFrom: '2027-01-04' },
      { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Sunday'], opens: '00:00', closes: '00:00', validFrom: '2027-01-04' },
    ],
    specialOpeningHoursSpecification: specials.map(({ validFrom, validThrough, opens, closes }) => ({
      '@type': 'OpeningHoursSpecification', validFrom, validThrough, opens, closes,
    })),
    servesCuisine: ['Japanese', 'Sake', 'Oden'], currenciesAccepted: 'JPY', paymentAccepted: 'Cash, Credit Card, Transit IC Card, PayPay',
    amenityFeature: [{ '@type': 'LocationFeatureSpecification', name: t('お客様用コンセント', 'Electrical outlets for guest use'), value: false }],
    additionalProperty: [
      { '@type': 'PropertyValue', name: t('チャージ', 'Table charge'), value: tableCharge },
      { '@type': 'PropertyValue', name: t('ランチの提供時間', 'Lunch hours'), value: lunchGuide },
      { '@type': 'PropertyValue', name: t('おでん', 'Oden'), value: odenAvailability },
      { '@type': 'PropertyValue', name: t('お子様連れのご利用', 'Visits with children'), value: familyVisits },
    ],
    hasMap: links.maps, sameAs: ['https://page.line.me/621ihudc', links.reserve, links.tabelogListing, links.gnaviListing], acceptsReservations: true,
  };
  const site = {
    '@type': 'WebSite', '@id': `${origin}/#website`, url: `${origin}/`,
    name: bar.name, alternateName: bar.alternateName, inLanguage: ['ja', 'en'],
    publisher: { '@id': bar['@id'] },
  };
  const page = {
    '@type': 'WebPage', '@id': `${canonical}#webpage`, url: canonical, name: title,
    inLanguage: lang, dateModified: pageDates[en ? '/en/' : '/'],
    isPartOf: { '@id': site['@id'] }, mainEntity: { '@id': bar['@id'] },
  };
  const schema = { '@context': 'https://schema.org', '@graph': [site, page, bar] };
  const course = ({ hours, price }) => `<article class="course">
    <div class="course-heading"><h3><span class="course-number">${hours}<span>${t('時間', 'H')}</span></span> <span>${t('飲み比べコース', 'Sake tasting course')}</span></h3><p class="course-price">¥${amount(price)} <small>${t('お一人様・税込', 'per person · tax included')}</small></p></div>
    <p class="course-terms">${t('2〜16名様 · 月〜金 · 2日前までに予約', '2–16 guests · Mon–Fri · Book at least 2 days ahead')}</p>
    <details><summary>${t('料理の内容を見る', 'View the food menu')}<span class="toggle" aria-hidden="true"></span></summary><div class="details-content"><ul class="food-list">
      <li>${t('小鉢おまかせ盛り！おつまみプレート', 'Chef’s selection of small appetizers')}</li>
      <li>${t('ベーコンと玉ねぎのポテトサラダ', 'Potato salad with bacon and onion')}</li>
      <li>${t('炙り合鴨ロース', 'Seared duck loin')}</li>
      ${hours === 3 ? `<li>${t('元おでん屋がつくる！おでん盛り合わせ', 'Assorted oden')}</li><li>${t('〆のパスタ', 'Pasta to finish')}</li>` : ''}
    </ul>${hours === 2 ? `<p class="fine">${t('追加フードはコース終了30分前まで。おでん・〆は提供にお時間を頂くため、45分前までにご注文ください。お時間終了後は、次のお客様のため速やかなご退店をお願いいたします。', 'Additional food orders close 30 minutes before your course ends. Please order any additional oden or finishing dishes at least 45 minutes before the end, as they take longer to prepare. Please leave promptly at the end of your course so we can welcome the next guests.')}</p>` : ''}</div></details>
  </article>`;
  const dm = t('チルラボ赤坂の予約をお願いします。お名前：［名前］、日付：［月／日］、時間：［時：分］、人数：［名］、電話番号：［電話番号］、ご利用内容：［ランチ／日本酒バー／料理付きコース］。よろしくお願いします。', 'Hello! I’d like to reserve at Chill Labo Akasaka. Name: [name]. Date: [date]. Time: [time, JST]. Guests: [number]. Phone: [number]. Service: [lunch / sake bar / food course]. Thank you!');
  const nav = `<a href="#pricing">${t('飲み比べ・料金', 'Tasting & prices')}</a><a href="#access">${t('アクセス', 'Visit')}</a>`;
  return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}"><meta name="robots" content="${indexable ? 'index,follow,max-image-preview:large' : 'noindex,follow'}">
<link rel="canonical" href="${canonical}"><link rel="alternate" hreflang="ja" href="${origin}/"><link rel="alternate" hreflang="en" href="${origin}/en/"><link rel="alternate" hreflang="x-default" href="${origin}/">
<meta property="og:type" content="website"><meta property="og:site_name" content="Chill Labo Akasaka"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${canonical}"><meta property="og:locale" content="${en ? 'en_US' : 'ja_JP'}"><meta property="og:locale:alternate" content="${en ? 'ja_JP' : 'en_US'}"><meta property="og:image" content="${origin}/assets/images/01-pouring-900.webp"><meta property="og:image:width" content="900"><meta property="og:image:height" content="900"><meta property="og:image:alt" content="${t('グラスに注がれる日本酒', 'Sake being poured into a glass')}"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#f7f0dc">
${analyticsHead}<link rel="icon" href="${base}assets/favicon.svg" type="image/svg+xml"><link rel="preload" href="${base}assets/fonts/Anton-Regular-latin.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="${base}assets/css/styles.css?v=20261002"><script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script><script src="${base}assets/js/site.js?v=20261002" defer></script>
</head><body id="top">
<a href="#main" class="skip-link">${t('本文へスキップ', 'Skip to main content')}</a>
<header class="site-header"><a class="brand" href="#top" aria-label="Chill Labo Akasaka — ${t('ページ先頭へ', 'back to top')}"><span class="wordmark">CHILL LABO</span><span class="brand-place">AKASAKA</span></a><nav class="desktop-nav" aria-label="${t('メインナビゲーション', 'Main navigation')}">${nav}</nav><div class="header-tools"><a class="language-link" data-track="language_switch" href="${en ? '../' : './en/'}" lang="${en ? 'ja' : 'en'}" hreflang="${en ? 'ja' : 'en'}" aria-label="${t('Switch to English', '日本語へ切り替え')}">${t('English', '日本語')}</a><div class="header-reserve">${bookingChooser(false, 'header-booking')}</div><details class="mobile-menu"><summary aria-label="${t('メニュー', 'Menu')}"><span class="menu-icon" aria-hidden="true"></span></summary><nav aria-label="${t('モバイルナビゲーション', 'Mobile navigation')}">${nav}<a href="#hours">${t('営業時間', 'Opening hours')}</a><a href="#discover">${t('酒づくりと、発見', 'Our sake & discoveries')}</a><div class="mobile-menu-booking"><p class="fine">${t('予約方法', 'Booking options')}</p>${bookingMethods(lang, 'mobile-menu-booking-link')}</div></nav></details></div></header>
<main id="main">
<section class="hero" id="enter" aria-labelledby="hero-title">${photo('01-pouring', 900, 900, 900, t('チルラボでグラスに日本酒を注ぐ手元', 'Sake being poured into a glass at Chill Labo'), 'hero-photo', true)}<div class="hero-wash"></div><div class="hero-copy"><h1 id="hero-title" class="eyebrow">${t('赤坂の日本酒バー・飲み比べ / 1F', 'Sake tasting in Akasaka, Tokyo / 1F')}</h1><p class="hero-headline">${t('ひと口ずつ、<br>好きになる。', 'One sip at a time.<br>Find your favorite.')}</p><p class="hero-lead">${t('知らない銘柄も、好きな味から。', 'You don’t need to know the labels.<br>Start with the flavors you like.')}</p></div></section>
<section class="service-strip" aria-label="${t('料金と予約', 'Prices and booking')}"><div class="service-inner"><p class="selection">${t('日本酒', '')}<strong>100</strong>${t('種類以上を飲み比べ', '+ sake selections')}</p><div class="quick-price"><p>${t('最初の1時間', 'First hour')} <strong>¥${amount(firstHour)}</strong> <small>${t('税込', 'incl. tax')}</small></p><p class="fine">${t(`お一人様 / 自動延長 15分ごと ¥${amount(extraQuarterHour)}`, `Per person / Auto-extension ¥${amount(extraQuarterHour)} per 15 minutes`)}</p></div>${actions()}</div></section>
<section class="experience section wrap" id="experience" aria-labelledby="experience-title"><div class="experience-image"><span class="floor-mark">1F</span>${photo('05-selecting-sake', 900, 900, 900, t('冷蔵庫から気になる日本酒を選ぶ', 'Choosing a bottle of sake from the fridge'))}</div><div class="experience-copy"><p class="eyebrow">TASTE / COMPARE / ASK</p><h2 id="experience-title">${t('まずは、ひと口。', 'Start with a sip.')}</h2><p class="intro">${t('飲んで、話して、少しずつ比べる。', 'Taste, talk, and find your next favorite.')}</p><p>${t('チルラボ赤坂は、100種類以上の日本酒を少しずつ飲み比べられる日本酒バーです。「普段は白ワイン」「すっきりした後味が好き」。そんなひと言から、スタッフと一緒に好みの一杯を探せます。', 'At Chill Labo Akasaka, you can compare small pours from over 100 varieties of Japanese sake. Tell us what you usually drink, even if it’s white wine or beer. Our English-speaking staff can help you pick a starting point.')}</p><p class="welcome">${t('初心者・お一人様歓迎 / <a href="./en/#pricing" data-track="english_pricing" lang="en" hreflang="en">Prices &amp; booking in English</a>', 'Beginners and solo guests welcome.')}</p>
<a class="text-link" href="./guide/sake-tasting/" data-track="tasting_guide">${t('初めての飲み比べガイド・料金例', 'Plan your first sake tasting')}</a></div></section>
<section class="pricing section wrap" id="pricing" aria-labelledby="pricing-title"><span id="prices" class="anchor-alias"></span><div class="section-intro"><p class="eyebrow">TAKE YOUR TIME</p><h2 id="pricing-title">${t('飲み比べ放題の料金', 'Sake tasting prices')}</h2><p>${t('好きな味を、好きなペースで。', 'Choose small pours at your own pace with our all-you-can-drink sake plan.')}<br><a class="text-link" href="./guide/sake-tasting/#cost" data-track="tasting_examples">${t('60分・90分・120分の料金例', 'Compare 60, 90 and 120 minutes')}</a></p></div><div class="price-detail"><dl class="price-table"><div><dt>${t('最初の1時間', 'First hour')}</dt><dd>¥${amount(firstHour)}</dd></div><div><dt>${t('自動延長・15分ごと', 'Each additional 15 minutes')} <small>${t('', 'Automatic extension')}</small></dt><dd>¥${amount(extraQuarterHour)}</dd></div></dl><p class="fine">${t('お一人様・税込。時間経過により自動延長となります。', 'Per person, in Japanese yen, tax included. Extensions are automatic.')}</p><p>${t('冷酒・常温・熱燗。焼酎・ビール・ソフトドリンクも含みます。', 'Chilled, room-temperature and warm sake. Shochu, beer and soft drinks are also included.')}</p><p class="fine">${tableCharge} ${t('料理は別注文です。', 'Food is ordered separately.')}</p><div class="inline-actions">${bookingChooser(false)}</div></div></section>
<section class="food section wrap" id="food" aria-labelledby="food-title"><div class="food-copy"><p class="eyebrow">A BITE WITH YOUR SAKE</p><h2 id="food-title">${t('一杯のとなりに、<br>ひと皿。', 'A little something<br>alongside.')}</h2><p>${t('湯気の向こうで、またひと口。<br>おつまみをつまみながら、ゆっくりどうぞ。', 'Settle in with a plate of appetizers<br>and a glass of sake.')}</p><p class="fine">${odenAvailability}<br>${t('フードのお持ち込みはご遠慮ください。', 'Please do not bring outside food.')}</p></div><figure>${photo('02-oden', 900, 900, 900, t('湯気が上がるチルラボのおでん', 'Oden simmering at Chill Labo'))}<figcaption>ODEN / CHILL LABO</figcaption></figure></section>
<section class="courses section wrap" id="courses" aria-labelledby="courses-title"><div class="section-intro"><p class="eyebrow">SAKE & FOOD</p><h2 id="courses-title">${t('料理付き<br>飲み比べコース', 'Sake tasting<br>with food')}</h2><p>${t('料理も楽しみたい日は、こちらを。', 'Bring a friend, share the food, and explore sake together.')}</p></div><div class="course-list">${foodCourses.map(course).join('')}<p class="fine">${t('料理は人数分を大皿で提供します。横並びは10名様まで。11〜16名様はお席の配置をご相談ください。17名様以上・貸切は', 'Food is served on shared platters. Up to 10 guests can sit side by side; seating for 11–16 guests is by arrangement. For 17 or more guests or private hire, ')}<a href="tel:+818087008528" data-track="phone_click">${t('お電話でお問い合わせください', 'please call +81 80 8700 8528')}</a>${t('。', '.')}</p>${ext(links.line, t('料理付きコースをLINEで予約', 'Book a food course via LINE'), 'button button-outline', 'course_outbound')}<p class="fine destination-note">${t('ご希望のコース・日時・人数をお送りください。スタッフの返信で予約確定です。', 'Send your preferred course, date, time and party size. Your booking is confirmed after our reply.')}</p></div></section>
<section class="visit section wrap" id="access" aria-labelledby="visit-title"><div class="visit-heading"><p class="eyebrow">COME ON IN</p><h2 id="visit-title">${t('赤坂で、<br>お待ちしています。', 'See you<br>in Akasaka.')}</h2></div><figure class="alley">${photo('07-alley', 960, 960, 720, t('赤坂の路地にあるチルラボへの入口', 'The alley leading to Chill Labo in Akasaka'))}<figcaption>${t('この路地の先へ。バーは1Fです。', 'Look for this alley. The bar is on 1F.')}</figcaption></figure><div class="visit-details"><h3>Chill Labo Akasaka <span>Japanese Sake Bar</span></h3><address>${t('〒107-0052<br>東京都港区赤坂4-3-27 1F', '1F, 4-3-27 Akasaka, Minato-ku<br>Tokyo 107-0052, Japan')}</address><p>${t('赤坂駅・赤坂見附駅から徒歩約5分', 'About a 5-minute walk from Akasaka Station<br>or Akasaka-mitsuke Station')}</p>${ext(links.maps, t('Google Mapsで道順を見る', 'Get directions on Google Maps'), 'text-link', 'maps_outbound')}<div id="hours">
  <div class="holiday-hours">
    <h4>${t('年末年始の営業と休業日', 'Holiday hours and closures')}</h4>
    <p>${t('12月21〜25日は夜17:00〜23:00に営業します。年内のランチは12月25日までです。', 'Dec 21–25, the bar is open 17:00–23:00. The last lunch of the year is Dec 25.')}</p>
    <p>${t('12月21・22・24・25日は11:00〜17:00、23日は11:00〜14:30（L.O. 14:00）。売り切れ次第終了します。', 'Dec 21, 22, 24 and 25, 11:00–17:00. Dec 23, 11:00–14:30 (last order 14:00). Lunch ends earlier if sold out.')}</p>
    <p>${holidayHours.join('<br>')}</p>
    <p>${t('1月4日（月）のバー営業は17:00〜23:00です。ランチは1月5日（火）から再開します。', 'Bar service on Monday, Jan 4, is 17:00–23:00. Lunch resumes on Tuesday, Jan 5.')}</p>
  </div>
  <h4>${t('通常営業時間（2027年1月4日から）', 'Regular hours from January 4, 2027')}</h4>
  <dl class="hours">
    <div><dt>${t('夜営業（月〜金）', 'Mon–Fri evenings')}</dt><dd>17:00–23:00<small>${t('料理L.O. 22:00 / ドリンク単品L.O. 22:30', 'Food last order 22:00 / À la carte drinks last order 22:30')}</small></dd></div>
    <div><dt>${t('土曜', 'Saturday')}</dt><dd>12:00–23:00</dd></div>
    <div><dt>${t('日曜', 'Sunday')}</dt><dd>${t('定休日', 'Closed')}</dd></div>
  </dl>
  <div class="lunch-hours">
    <h4>${t('ランチ（火〜土）', 'Lunch Tuesday–Saturday')}</h4>
    <p>${weekdayLunch}</p>
    <p>${saturdayLunch}</p>
  </div>
</div><p class="fine">${t('臨時休業・営業時間の変更はInstagram・Google Mapsをご確認ください。', 'All times are Japan time (JST). Check Instagram or Google Maps for temporary closures and holiday updates.')}</p><a href="tel:+818087008528" class="phone" data-track="phone_click">${t('080-8700-8528', '+81 80 8700 8528')}</a><p class="fine">${t('現金・クレジットカード・交通系IC・PayPay / 店内禁煙（屋外喫煙スペースあり）', 'Cash, credit cards, transit IC cards & PayPay / Non-smoking indoors; outdoor smoking area available')}</p></div>
<details class="hotel-routes"><summary>${t('近くのホテルからの道順', 'Staying nearby? Directions from your hotel')}<span class="toggle" aria-hidden="true"></span></summary><div class="hotel-grid">${hotels.map(([ja, name, street]) => { const url = 'https://www.google.com/maps/dir/?' + new URLSearchParams({api:'1', origin:`${name}, ${street} Akasaka, Minato-ku, Tokyo, Japan`, destination:'Chill Labo, 4-3-27 Akasaka, Minato-ku, Tokyo, Japan', travelmode:'walking'}); return ext(url, esc(t(ja, name)), 'hotel-link', 'hotel_directions'); }).join('')}</div></details>
<div class="booking" id="booking"><div><p class="eyebrow">SAVE A SEAT</p><h3>${t('好きな方法でご予約ください。', 'Choose the booking method that works for you.')}</h3><p>${t('LINE、InstagramのDM、食べログ、ぐるなびからご予約いただけます。LINEはトークに「予約」と送信してください。LINE・DMはスタッフの返信で予約確定です。', 'Book via LINE, Instagram DM, Tabelog or Gurunavi. On LINE, send “reservation” in the chat. LINE and DM bookings are confirmed after our reply.')}</p>${actions()}</div><div class="booking-help"><details><summary>${t('予約メッセージのひな形', 'A message you can copy')}<span class="toggle" aria-hidden="true"></span></summary><div class="details-content"><p id="dm-message">${dm}</p><button type="button" class="copy-button" id="copy-message" hidden>${t('メッセージをコピー', 'Copy message')}</button><p class="copy-status fine" role="status" aria-live="polite"></p></div></details><p class="fine">${t('ご予約は16名様まで。店内は1階25席、横並びは10名様までです。11〜16名様はお席の配置をご相談ください。17名様以上・貸切・当日16時以降のお急ぎのご予約はお電話へ。お席があれば当日のご来店も歓迎。金曜日の3名様以上は予約がおすすめです。料理付きコースは2日前までの予約制です。', 'Reservations are available for up to 16 guests. The bar has 25 seats on the first floor; up to 10 guests can sit side by side. Please discuss seating arrangements for 11–16 guests. For 17 or more guests, private hire or urgent same-day bookings after 16:00 JST, please call. Walk-ins are welcome when seats are available. We recommend booking for Friday groups of three or more. Food courses require booking at least 2 days ahead.')} ${phoneLink(lang)}</p><p class="fine">${t('遅れる場合はお電話ください。ご予約時刻から20分を過ぎて未到着の場合、キャンセルとなることがあります。お席の指定はご希望に添えない場合があります。', 'Please call if you are running late. Your reservation may be cancelled if you have not arrived within 20 minutes of the booked time. Seating requests may not always be available.')}</p></div></div></section>
<section class="discover section wrap" id="discover" aria-labelledby="discover-title"><a class="label-art" href="${links.sat}" target="_blank" rel="noopener noreferrer" aria-label="${t('SAKE ART TOKYOのトップページへ', 'Visit the SAKE ART TOKYO homepage')}" data-track="sat_outbound">${photo('sat-001-label', 900, 900, 1111, t('SAKE ART TOKYO SAT 001の実際のラベルアート', 'The original label artwork for SAKE ART TOKYO SAT 001'))}</a><div class="discover-copy"><p class="eyebrow">SAKE ART TOKYO</p><h2 id="discover-title">${t('この店、<br>酒もつくっています。', 'We make<br>sake, too.')}</h2><p>${t('飲む場所から、酒蔵と一緒につくる側へ。<br>私たちのクラフト酒と、そのまわりの物語。', 'From serving sake to creating it with breweries.<br>Discover our craft sake, and the stories around it.')}</p>${ext(links.sat, t('つくっている酒を見る', 'Explore the sake we create'), 'text-link', 'sat_outbound')}<p class="fine">${t('SAKE ART TOKYOへ', 'At SAKE ART TOKYO')}</p></div></section>
<section class="field section wrap" id="field" aria-labelledby="field-title"><p class="eyebrow">FROM FIELD TO GLASS</p><h2 id="field-title">${t('一部の酒は、<br>米を植えるところから。', 'Sometimes,<br>we start in the field.')}</h2><div><p>${t('自分たちで田植え・稲刈りをした米を使う、次の一本。<br>SAKE ART TOKYOの3番目のクラフト酒は、そこから始まります。', 'Our third SAKE ART TOKYO craft sake begins with rice we planted and harvested ourselves.')}</p><p class="fine">${t('一本の酒ができるまでの記録は、これから。', 'The story of that bottle is still unfolding.')}</p></div><p class="field-line" aria-label="${t('田んぼ、米、発酵、グラス、ボトル、物語', 'Field, rice, fermentation, glass, bottle, story')}">FIELD <span>→</span> RICE <span>→</span> FERMENTATION <span>→</span> GLASS <span>→</span> BOTTLE <span>→</span> STORY</p></section>
<section class="faq section wrap" id="faq" aria-labelledby="faq-title"><div><p class="eyebrow">GOOD TO KNOW</p><h2 id="faq-title">${t('来る前に、<br>少しだけ。', 'Before<br>your visit.')}</h2>${ext(links.maps, t('Google Mapsで店舗・口コミを見る', 'View the bar & guest reviews on Google Maps'), 'text-link', 'maps_outbound')}</div><div class="faq-list">${faqs.map(([q, a, href, label]) => `<details><summary>${q}<span class="toggle" aria-hidden="true"></span></summary><div class="details-content"><p>${a}</p>${href ? `<a class="text-link" href="${href}">${label}</a>` : ''}</div></details>`).join('')}</div></section>
<section class="playground" id="playground" aria-labelledby="play-title"><div class="wrap playground-inner"><div><p class="eyebrow">FERMENTATION PLAYGROUND</p><h2 id="play-title">${t('飲んだ違いを、<br>もう少し知る。', 'A little more<br>behind every sip.')}</h2><p>${t('香りのこと。米のこと。<br>グラスの向こうを、ちょっと探検。', 'Aromas, rice, and what happens in between.<br>Explore a little beyond your glass.')}</p></div><div class="play-links">${ext(links.play + 'aroma-lab/', `<span><small>01 / AROMA LABO</small>${t('香りを比べる', 'Compare aromas')}</span>`, 'play-link', 'playground_outbound')}${ext(links.play + '#rice', `<span><small>02 / RICE LINEAGE</small>${t('酒米の家系図を見る', 'Explore the family tree of sake rice')}</span>`, 'play-link', 'rice_lineage_outbound')}<p class="fine">${t('酒米を知る。その先には、本当に米を育て、酒をつくる人たちがいます。', 'Behind the rice you learn about are real people growing it and making sake.')}</p></div></div></section>
<section class="return section wrap" id="return" aria-labelledby="return-title"><p class="eyebrow">FROM SCREEN TO GLASS</p><h2 id="return-title">${t('次の一杯も、ここで。', 'Your next sip starts here.')}</h2>${actions()}<p class="fine">${t('赤坂の日本酒バー / 1F / お一人様も、はじめましても。', 'Japanese sake bar / Akasaka, Tokyo / 1F / Come as you are.')}</p></section>
</main><footer class="site-footer wrap"><div><a class="brand footer-brand" href="#top"><span class="wordmark">CHILL LABO</span><span class="brand-place">AKASAKA</span></a><p class="fine">${t('東京都港区赤坂4-3-27 1F', '1F, 4-3-27 Akasaka, Minato-ku, Tokyo')}<br>${phoneLink(lang)}</p></div><nav aria-label="${t('関連サイト', 'Related sites')}"><a href="./guide/sake-tasting/">${t('日本酒の飲み比べガイド', 'Sake tasting guide')}</a>${en ? '' : `<a href="./story/">チルラボの歩み</a><a href="./guide/sake-karakuchi/">日本酒の「辛口」とは</a>`}${ext(links.sat, 'SAKE ART TOKYO')}${ext(links.play, 'FERMENTATION PLAYGROUND')}${ext(links.line, 'LINE')}${ext(links.reserve, 'Instagram')}<a href="./privacy/">${t('プライバシーポリシー', 'Privacy Policy')}</a><a class="language-link" href="${en ? '../' : './en/'}" lang="${en ? 'ja' : 'en'}">${t('English', '日本語')}</a></nav><p class="copyright">© ${new Date().getFullYear()} CHILL LABO AKASAKA</p></footer>
<aside class="sticky-actions" aria-label="${t('予約と地図', 'Booking and directions')}" hidden>${bookingChooser(true, 'sticky-booking')}</aside>
</body></html>`;
}
await mkdir(path.join(root, 'en'), { recursive: true });
for (const lang of ['ja', 'en']) await writeFile(path.join(root, lang === 'ja' ? 'index.html' : 'en/index.html'), render(lang).split('\n').map(line => line.trimEnd()).join('\n'));
await buildEditorialPages({ root, origin, indexable, analyticsHead });
await buildPrivacyPages({ root, origin, indexable });
await writeFile(path.join(root, 'robots.txt'), `User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nAllow: /\n${indexable ? `Sitemap: ${origin}/sitemap.xml\n` : '# Preview pages carry noindex; crawling is allowed to read that directive.\n'}`);
const entries = Object.entries(pageDates).map(([route, date]) => {
  const lastmod = date ? `<lastmod>${date}</lastmod>` : '';
  return `  <url><loc>${esc(origin + route)}</loc>${lastmod}</url>`;
});
await writeFile(path.join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>
`);
await writeFile(path.join(root, '404.html'), `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Page not found | Chill Labo</title><link rel="stylesheet" href="${origin}/assets/css/styles.css"></head><body><main class="not-found wrap"><p class="eyebrow">CHILL LABO AKASAKA / 404</p><h1>このページは<br>見つかりませんでした。</h1><p>We couldn’t find this page.</p><div class="actions"><a class="button button-red" href="${origin}/">日本語TOPへ →</a><a class="button button-outline" href="${origin}/en/">English home →</a></div></main></body></html>`);
await buildLegacy({ root, origin });
console.log(`Built JA / EN and legacy routes: ${origin} (${indexable ? 'indexable' : 'noindex preview'}; GA4 ${gaMeasurementId || 'off'})`);
