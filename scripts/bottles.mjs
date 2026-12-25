// The shelf, the two product pages and their translations share the same bottle data.
// All purchase directions lead to the bar's own address and current opening hours.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { esc } from './booking.mjs';
import { pageDates } from './page-dates.mjs';

const catalog = JSON.parse(await readFile(new URL('./bottles.json', import.meta.url), 'utf8'));
const tFor = lang => (ja, en) => lang === 'en' ? en : ja;
const pathFor = (lang, slug) => `/${lang === 'en' ? 'en/' : ''}bottles/${slug}/`;
const lines = parts => parts.map(esc).join('<br>');

function products(lang) {
  return catalog.products.map(({ ja, en, ...bottle }) => {
    const copy = lang === 'en' ? en : ja;
    const display = [copy.name1, copy.name2].join(lang === 'en' ? ' ' : '');
    return { ...bottle, ...copy, display, yen: '¥' + bottle.price.toLocaleString('ja-JP') };
  });
}

const arrow = `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.65"><path d="M2 12h19m-8-8 8 8-8 8"/></svg>`;
const placePin = `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/></svg>`;

function split(lang, first, second) {
  return `<span>${esc(first)}</span>${lang === 'en' ? ' ' : ''}<span>${esc(second)}</span>`;
}

function directions(lang, home = '') {
  const t = tFor(lang);
  return `<a class="sat-action" href="${home}#pickup" data-track="sat_store_details">${placePin}${t('場所と営業時間', 'Hours & directions')}</a>`;
}

function inStore(lang, detail = false) {
  const t = tFor(lang);
  const title = t('チルラボ赤坂の店頭限定', 'In-store only at Chill Labo Akasaka');
  const rule = t('在庫はご来店時にスタッフまでお尋ねください。', 'Please ask our staff which bottles are available when you visit.');
  return `<div class="sat-receipt">
    <p class="sat-receipt-title">${placePin}${title}</p>
    <p class="sat-rule">${rule}</p>
    ${detail ? `<p class="sat-place">${t('東京都港区赤坂4-3-27 1階', '1F, 4-3-27 Akasaka, Minato-ku, Tokyo')}</p>` : ''}
  </div>`;
}

function card(p, lang, base) {
  const t = tFor(lang);
  const target = `./bottles/${p.slug}/`;
  return `<article class="sat-card" aria-labelledby="bottle-${p.slug}">
  <a class="sat-view" href="${target}" data-track="sat_bottle_detail">
    <div class="sat-card-band"><span>${esc(p.tag)} <em>/</em> ${p.n}</span><span>720mL</span></div>
    <img class="sat-poster" src="${base}assets/sat-shop/${p.image}" alt="${esc(p.alt)}" width="900" height="${p.h}" loading="lazy" decoding="async">
    <div class="sat-card-copy">
      <div class="sat-tone">${esc(p.tone)}</div>
      <h3 id="bottle-${p.slug}">${split(lang, p.name1, p.name2)}</h3>
      <p class="sat-profile">${split(lang, ...p.flavor)}</p>
      <p class="sat-cost">${p.yen} <small>${t('税込','incl. tax')}</small></p>
    </div>
  </a>
  <div class="sat-card-links">
    <a href="${target}#story" class="sat-storylink" data-track="sat_bottle_detail" aria-label="${esc(t(`${p.tag}の味わいと物語`,`Discover ${p.display}`))}">${t('味わいと物語','Bottle story')}${arrow}</a>
  </div></article>`;
}

// The introduction sits in the existing SAKE ART TOKYO slot between booking and the rice story.
// Follow a favourite label straight to its story, or scroll to compare both bottles.
export function bottleIntro(lang, base) {
  const t = tFor(lang);
  const intro = catalog[lang].intro;
  const labels = products(lang).map(p => {
    const name = `${p.tag} ${p.display}`;
    return `<a class="label-art" href="./bottles/${p.slug}/#story" aria-label="${esc(t(`${name}の物語を読む`, `Read the story of ${name}`))}" data-track="sat_bottle_detail">
      <img src="${base}assets/sat-shop/sat-${p.n}-label.webp" width="${p.labelWidth}" height="1200" alt="${esc(name + t('のラベル', ' label'))}" loading="lazy" decoding="async">
    </a>`;
  });
  return `<section class="discover section wrap" id="sat-intro" aria-labelledby="sat-intro-title">
    <div class="sat-labels">${labels.join('')}</div>
    <div class="discover-copy">
      <p class="eyebrow">SAKE ART TOKYO</p>
      <h2 id="sat-intro-title">${lines(intro.headline)}</h2>
      <div class="sat-invitation">
        <p><strong>${esc(intro.tagline)}</strong></p>
        <p>${lines(intro.origin)}</p>
        <p>${lines(intro.mission)}</p>
      </div>
      <a class="text-link" href="#discover" data-track="sat_comparison">${esc(intro.link)}<span aria-hidden="true">↓</span></a>
    </div>
  </section>`;
}

export function shelf(lang, base) {
  const t = tFor(lang);
  const d = catalog[lang];
  return `<section class="sat-shelf wrap" id="discover" aria-labelledby="discover-title">
    <div class="sat-leading">
      <p class="sat-mark">SAKE ART TOKYO <span>/</span> BOTTLED CULTURE</p>
      <h2 id="discover-title">${lines(d.heading)}</h2>
      <p class="sat-deck">${t('ふたつの蔵とつくった、<br>常温で持ち帰れる日本酒。','Two breweries. Two original sakes to take home at room temperature.')}</p>
      ${inStore(lang)}
    </div>
    <div class="sat-pair">${products(lang).map(p => card(p, lang, base)).join('')}</div>
    <div class="sat-afternote">
      ${directions(lang)}
      <p class="sat-age">${esc(d.age)}</p>
    </div>
    <details class="sat-origin"><summary>${t('あえて常温で保管する理由','Why we store these bottles at room temperature')}</summary>
      <div class="sat-origin-body"><img src="${base}assets/sat-shop/at-the-table.webp" width="1122" height="1402" loading="lazy" decoding="async" alt="${t('食卓に並ぶ土田と浦里のボトル','Tsuchida and Urazato at the table')}">
      <div><p><strong>${esc(d.travel)}</strong></p>${[d.journey, d.idea, d.gift, d.storage].map(x => `<p>${esc(x)}</p>`).join('')}<p class="sat-age">${esc(d.save)}</p></div></div>
    </details>
  </section>`;
}

function renderDetail(lang, p, other, { origin, indexable, analyticsHead }) {
  const t = tFor(lang);
  const d = catalog[lang];
  const route = locale => origin + pathFor(locale, p.slug);
  const url = route(lang);
  const home = '../../';
  const assets = t('../../assets/', '../../../assets/');
  const name = `${p.tag} ${p.display}`;
  const title = t(`${name}｜赤坂の店頭で販売｜SAKE ART TOKYO`, `${name} | Chill Labo Akasaka | SAKE ART TOKYO`);
  const desc = `${name} ${p.yen} / 720mL${t('。', '. ')}${p.lead}${t('チルラボ赤坂で店頭販売。', ' Available in store at Chill Labo Akasaka.')}`;
  const image = origin + '/assets/sat-shop/' + p.image;
  const homeUrl = origin + t('/', '/en/');
  const alcohol = p.abv ? t(`　/　アルコール分 ${p.abv}%`, `　/　${p.abv}% ABV`) : '';
  const source = p.source
    ? `<a href="${esc(p.source)}" target="_blank" rel="noopener noreferrer">${esc(p.note.link)} <span aria-hidden="true">↗</span></a>`
    : '';
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage', '@id': url + '#page', url, name: title, inLanguage: lang,
        dateModified: pageDates[pathFor(lang, p.slug)],
        mainEntity: { '@id': url + '#bottle' }, breadcrumb: { '@id': url + '#breadcrumb' },
      },
      {
        '@type': 'Product', '@id': url + '#bottle', name, url, image, description: p.lead,
        brand: { '@type': 'Brand', name: 'SAKE ART TOKYO' },
        manufacturer: { '@type': 'Organization', name: p.brewery }, size: '720 mL',
        offers: {
          '@type': 'Offer', url: url + '#in-store', price: p.price, priceCurrency: 'JPY',
          availableAtOrFrom: {
            '@type': 'BarOrPub', '@id': origin + '/#chill-labo-akasaka',
            name: 'Chill Labo Akasaka', url: homeUrl + '#pickup',
          },
        },
      },
      {
        '@type': 'BreadcrumbList', '@id': url + '#breadcrumb', itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Chill Labo Akasaka', item: homeUrl },
          { '@type': 'ListItem', position: 2, name },
        ],
      },
    ],
  };
  return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><meta name="robots" content="${indexable ? 'index,follow,max-image-preview:large' : 'noindex,follow'}">
<link rel="canonical" href="${url}"><link rel="alternate" hreflang="ja" href="${route('ja')}"><link rel="alternate" hreflang="en" href="${route('en')}"><link rel="alternate" hreflang="x-default" href="${route('ja')}">
<meta property="og:title" content="${esc(title)}"><meta property="og:type" content="website"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${image}"><meta property="og:url" content="${url}">
<meta property="og:site_name" content="Chill Labo Akasaka"><meta property="og:image:alt" content="${esc(p.alt)}">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#f7f0dc">
${analyticsHead}<link rel="icon" href="${assets}favicon.svg"><link rel="stylesheet" href="${assets}css/styles.css"><link rel="stylesheet" href="${assets}css/bottles.css">
<script type="application/ld+json">${JSON.stringify(graph).replaceAll('<','\\u003c')}</script><script src="${assets}js/site.js" defer></script></head>
<body class="sat-product" id="top"><a class="skip-link" href="#main">${t('本文へスキップ','Skip to main content')}</a>
<header class="site-header">
  <a class="brand" href="${home}"><span class="wordmark">CHILL LABO</span><span class="brand-place">AKASAKA</span></a>
  <nav class="sat-headnav" aria-label="${t('商品ナビゲーション', 'Bottle navigation')}"><a data-track="sat_comparison" href="${home}#discover">${t('2本を比べる','Both bottles')}</a><a class="sat-headaccess" data-track="sat_store_details" href="${home}#pickup">${t('場所と営業時間','Hours & directions')}</a>
  <a class="sat-language language-link" data-track="language_switch" aria-label="${t('Switch to English', '日本語へ切り替え')}" href="${t('../../en/', '../../../')}bottles/${p.slug}/" hreflang="${t('en','ja')}" lang="${t('en','ja')}">${t('EN','日本語')}</a></nav>
</header>
<main id="main">
  <div class="wrap sat-path"><a data-track="sat_comparison" href="${home}#discover">←　SAKE ART TOKYO</a><span>${p.n} / 002</span></div>
  <section id="bottle" class="wrap sat-detail" aria-labelledby="bottle-title">
    <figure><img class="sat-poster" src="${assets}sat-shop/${p.image}" alt="${esc(p.alt)}" width="900" height="${p.h}" fetchpriority="high"></figure>
    <div class="sat-name"><p class="sat-mark">${esc(p.where)}　/　${esc(p.brewery)} × SAT</p>
      <h1 id="bottle-title"><span class="sat-tag">${esc(p.tag)}</span> ${split(lang, p.name1, p.name2)}</h1>
      <div class="sat-quick"><span>${p.yen} ${t('税込','incl. tax')}　/　720mL</span><a href="#in-store">${t('店頭での購入','In-store sales')} ↓</a></div>
    </div>
    <div class="sat-selection" id="in-store"><p class="sat-desc">${esc(p.lead)}</p>
      <a href="#story" class="sat-down">${t('この一本ができるまで','The story behind this bottle')} ↓</a>
      <div class="sat-tagline"><p class="sat-cost">${p.yen} <small>${t('税込','incl. tax')}</small></p><span>720mL${alcohol}</span></div>
      ${inStore(lang, true)}${directions(lang, home)}
      <p class="sat-age">${esc(d.age)}</p>
    </div>
  </section>
  <section id="story" class="sat-journal"><div class="wrap sat-storygrid">
    <div class="sat-body"><p class="sat-mark">THE BOTTLE STORY　/　${p.n}</p><h2>${lines(p.headline)}</h2>
    ${p.texts.map(s=>`<p>${esc(s)}</p>`).join('')}</div>
    <div class="sat-label-note"><figure><img src="${assets}sat-shop/sat-${p.n}-label.webp" width="${p.labelWidth}" height="1200" alt="${esc(name+t('のラベル',' label'))}" loading="lazy" decoding="async"><figcaption>SAT / ${p.n} <span>LABEL ART</span></figcaption></figure>
      <aside class="sat-note" aria-labelledby="note-title">
        <h3 id="note-title">${esc(p.note.title)}</h3>
        <p>${esc(p.note.body)}</p>${source}
      </aside>
    </div>
  </div></section>
  <section id="storage" class="sat-cellar wrap"><div><p class="sat-mark">${t('常温保存について','STORAGE')}</p><h2>${lines(d.heading)}</h2></div><div><p>${esc(p.storage)}</p><p class="sat-age">${esc(d.save)}</p></div></section>
  <div class="sat-next wrap">${directions(lang, home)}<a class="sat-more" data-track="sat_bottle_detail" href="../${other.slug}/"><span><small>${t('もう一本の物語','THE OTHER BOTTLE')}</small>${esc(other.tag)}　${esc(other.display)}</span>${arrow}</a></div>
</main>
<footer class="site-footer wrap"><div><a class="brand" href="${home}"><span class="wordmark">CHILL LABO</span><span class="brand-place">AKASAKA</span></a>
<p class="fine">${t('東京都港区赤坂4-3-27 1階','1F, 4-3-27 Akasaka, Minato-ku, Tokyo')}</p></div>
<nav><a data-track="sat_comparison" href="${home}#discover">SAKE ART TOKYO</a><a data-track="sat_store_details" href="${home}#pickup">${t('場所と営業時間','Hours & directions')}</a><a href="${home}privacy/">${t('プライバシーポリシー','Privacy policy')}</a></nav><p class="copyright">© CHILL LABO AKASAKA</p></footer></body></html>`;
}

export async function writeBottles(config) {
  for (const lang of ['ja', 'en']) {
    const pair = products(lang);
    for (const product of pair) {
      const other = pair.find(item => item.slug !== product.slug);
      const folder = path.join(config.root, pathFor(lang, product.slug));
      await mkdir(folder, { recursive: true });
      await writeFile(path.join(folder, 'index.html'), renderDetail(lang, product, other, config));
    }
  }
}
