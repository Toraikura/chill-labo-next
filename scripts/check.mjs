import { tokyoDay, visitInfo } from './visit.mjs';
import { readFile, access, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const root = fileURLToPath(new URL('../', import.meta.url));
const homepage = await readFile(path.join(root, 'index.html'), 'utf8');
const origin = homepage.match(/rel="canonical" href="([^"]+)"/)[1].replace(/\/$/, '');
const production = origin === 'https://chilllabo.tokyo';
const tastingPaths = ['/guide/sake-tasting/', '/en/guide/sake-tasting/'];
const expectedRobots = production ? 'index,follow,max-image-preview:large' : 'noindex,follow';
const readGraph = html => JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph'];
function checkEditorialMeta(file, html) {
  assert(html.includes(`<meta name="robots" content="${expectedRobots}">`), `${file}: robots directives`);
  assert.equal(html.includes('G-GL74MVB738'), production, `${file}: production analytics`);
}
function checkAlternates(html, ja, en) {
  for (const [locale, route] of [['ja', ja], ['en', en], ['x-default', ja]]) {
    assert(html.includes(`hreflang="${locale}" href="${origin}${route}"`), `${route}: hreflang ${locale}`);
  }
}

for (const [file, lang] of [['index.html', 'ja'], ['en/index.html', 'en']]) {
  const html = await readFile(path.join(root, file), 'utf8');
  assert(html.includes(`<html lang="${lang}">`), `${file}: language`);
  assert.equal((html.match(/<h1\b/g) || []).length, 1, `${file}: one H1`);
  assert(html.match(/<title>(.*?)<\/title>/)[1].includes(lang === 'ja' ? '赤坂の日本酒バー' : 'Sake Tasting in Akasaka'), `${file}: local tasting title`);
  checkEditorialMeta(file, html);
  checkAlternates(html, '/', '/en/');
  assert.equal((html.match(/class="sat-card"/g) || []).length, 2, `${file}: two originals`);
  const intro = html.split('id="sat-intro"')[1]?.split('</section>')[0] || '';
  assert(intro.includes('sat-001-label.webp') && intro.includes(lang === 'ja' ? 'この店<br>お酒も作ってます' : 'We make<br>sake, too.'), `${file}: SAT introduction`);
  assert(intro.includes('sat-002-label.webp') && intro.includes('href="#discover"'), `${file}: compare both labels on this page`);
  for (const slug of ['urazato', 'tsuchida']) {
    assert(intro.includes(`href="./bottles/${slug}/#story"`), `${file}: choose by label, ${slug}`);
  }
  if (lang === 'ja') assert(intro.includes('日本酒も、ジャケ買いから。') && intro.includes('そんな最初の一本を届けたい。'));
  assert.match(html, /id="booking"[\s\S]*id="sat-intro"[\s\S]*?<\/section>\s*<section [^>]*id="discover"[\s\S]*?<\/section>\s*<section [^>]*id="field"/, `${file}: bottles between the brand introduction and rice story`);
  assert(html.includes('id="discover"') && html.includes('id="pickup"') && html.includes('href="#pickup"'));
  assert(html.includes(lang === 'ja' ? 'チルラボ赤坂の店頭限定' : 'In-store only at Chill Labo Akasaka'));
  if (lang === 'ja') assert(html.includes('開けるのは<br>飲みたい日'));

  assert(html.includes('href="./guide/sake-tasting/#cost"') && html.includes('id="booking"'), `${file}: guide and booking`);
  if (lang === 'ja') assert(html.includes('href="./en/#pricing" data-track="english_pricing"'), 'English prices from Japanese home');
  assert(!/4時間|4-hour|4 hour/i.test(html), `${file}: removed old plan`);
  for (const amount of ['3,300', '6,600', '8,800', '550', '275']) assert(html.includes(amount), `${file}: missing price ${amount}`);
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length, `${file}: duplicate IDs`);
  for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const url = m[1].replaceAll('&amp;', '&');
    if (url.startsWith('#')) assert(ids.includes(url.slice(1)), `${file}: broken anchor ${url}`);
    else if (!/^(https?:|tel:)/.test(url)) await access(path.resolve(root, path.dirname(file), url.split(/[?#]/)[0]));
  }
  for (const img of html.matchAll(/<img\b[^>]+>/g)) {
    assert(/alt="[^"]+"/.test(img[0]), `${file}: image needs description`);
    assert(/width="\d+"/.test(img[0]) && /height="\d+"/.test(img[0]), `${file}: image layout dimensions`);
  }
  for (const link of html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)) assert(/rel="noopener noreferrer"/.test(link[0]), `${file}: external link rel`);
  const graph = readGraph(html);
  const schema = graph.find(node => node['@type'] === 'BarOrPub');
  const page = graph.find(node => node['@type'] === 'WebPage');
  const site = graph.find(node => node['@type'] === 'WebSite');
  assert.equal(site.url, origin + '/');
  assert.equal(site.publisher['@id'], schema['@id']);
  assert.equal(page.isPartOf['@id'], site['@id']);
  assert.equal(page.mainEntity['@id'], schema['@id']);
  assert.equal(page.inLanguage, lang);
  assert.equal(page.url, schema.url);
  assert.equal(schema.hasMenu.inLanguage, lang);
  const items = schema.hasMenu.hasMenuItem;
  assert.deepEqual(items.map(item => item.offers.price), [3300, 6600, 8800]);
  // Text extractors can join inline elements, turning "¥6,600" + "1名様" into a different number.
  const coursePrices = [...html.matchAll(/<p class="course-price">(.*?)<\/p>/g)]
    .map(match => match[1].replace(/<[^>]+>/g, ''));
  const perPerson = lang === 'ja' ? 'お一人様・税込' : 'per person · tax included';
  assert.deepEqual(coursePrices, ['¥6,600 ', '¥8,800 '].map(price => price + perPerson), `${file}: readable prices in extracted text`);
  for (const [index, item] of items.entries()) {
    assert.equal(item.offers.priceCurrency, 'JPY');
    assert.equal(item.offers.url, schema.url + (index ? '#courses' : '#pricing'));
    const terms = lang === 'ja' ? /2〜16名様.*月〜金.*2日前/ : /2–16 guests.*Monday–Friday.*2 days ahead/;
    assert(index ? terms.test(item.description) : /275/.test(item.description), `${file}: price conditions`);
  }
  const oden = lang === 'ja' ? 'おでんは営業日毎日ご用意しています。' : 'Oden is available every day we’re open.';
  assert.equal(html.split('<body')[1].split(oden).length - 1, 2, `${file}: oden in food and FAQ`);
  assert(schema.additionalProperty.some(item => item.value === oden), `${file}: oden in structured data`);
  assert.equal(schema.telephone, '+81-80-8700-8528');
  const periods = schema.openingHoursSpecification;
  assert.deepEqual(periods.map(({ dayOfWeek, opens, closes, validFrom, validThrough }) =>
    [dayOfWeek, opens, closes, validFrom, validThrough]), [
    [['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], '17:00', '23:00', undefined, undefined],
    [['Saturday'], '12:00', '23:00', '2027-01-04', undefined],
    [['Sunday'], '00:00', '00:00', '2027-01-04', undefined],
  ], `${file}: evening, Saturday and closed Sunday hours`);
  const yearend = schema.specialOpeningHoursSpecification;
  assert.deepEqual(yearend.map(({ validFrom, validThrough, opens, closes }) => [validFrom, validThrough, opens, closes]), [
    ['2026-12-26', '2026-12-30', '17:00', '23:00'],
    ['2026-12-31', '2027-01-03', '00:00', '00:00'],
    ['2027-01-09', '2027-01-11', '00:00', '00:00'],
  ].filter(([, end]) => end >= tokyoDay), `${file}: year-end exceptions and both closure periods`);
  const visits = html.split('id="hours"')[1]?.split('id="booking"')[0] || '';
  const questions = html.split('id="faq"')[1].split('</section>')[0].split('<details>');
  const weekendFAQ = questions.find(q => q.includes(lang === 'ja' ? '昼から日本酒' : 'try sake in the afternoon'));
  const lunchFAQ = questions.find(q => q.includes(lang === 'ja' ? 'ランチは何曜日' : 'When do you serve lunch?'));
  const lunch = schema.additionalProperty.find(item => item.name === (lang === 'ja' ? 'ランチの提供時間' : 'Lunch hours'));
  assert(lunch && lunchFAQ?.includes(`<p>${lunch.value}</p>`), `${file}: visible lunch FAQ matches structured description`);
  for (const fact of lang === 'ja'
    ? ['火〜金曜は11:00', 'ご飯がなくなるまで', '早い日は15時頃', '土曜は12:00', 'ランチメニューのラストオーダーは16:30']
    : ['Tuesday–Friday, lunch starts at 11:00', 'when the rice runs out', 'as early as 15:00', 'Saturday lunch starts at 12:00', 'Last orders for the lunch menu are at 16:30']) {
    assert(visits.includes(fact) && lunch.value.includes(fact), `${file}: lunch information in Visit and FAQ: ${fact}`);
  }
  for (const fact of lang === 'ja'
    ? ['通常営業時間', '夜営業（月〜金）</dt><dd>17:00–23:00', '土曜</dt><dd>12:00–23:00', '日曜</dt><dd>定休日', 'ランチ（火〜土）']
    : ['Regular hours', 'Mon–Fri evenings</dt><dd>17:00–23:00', 'Saturday</dt><dd>12:00–23:00', 'Sunday</dt><dd>Closed', 'Lunch Tuesday–Saturday']) {
    assert(visits.includes(fact), `${file}: hours section: ${fact}`);
  }
  assert(weekendFAQ?.includes(lang === 'ja' ? '土曜は12:00〜23:00' : 'Saturdays from 12:00 to 23:00')
    && weekendFAQ.includes(lang === 'ja' ? '日曜は定休日' : 'closed on Sundays'), `${file}: regular weekend FAQ`);
  assert(!/13:00[–〜]20:00|13時から20時|土日祝休み|別途ご案内|announce January lunch|19:30/.test(visits + weekendFAQ + lunchFAQ), `${file}: no superseded weekend or January guidance`);
  const reference = visitInfo(lang);
  const strip = html.split('class="service-strip"')[1].split('</section>')[0];
  assert(strip.includes('href="#hours" data-track="booking_hours">' + reference.bookingNote + '</a>'), file);
  const menus = html.split('class="booking-chooser-panel"').slice(1);
  assert(menus.length && menus.every(panel => panel.split('</details>')[0].includes(reference.closed)), file);
  for (const date of reference.holidayHours) {
    assert(visits.includes(date) && weekendFAQ.includes(date), `${file}: holiday hours in Visit and weekend FAQ: ${date}`);
  }
  if (tokyoDay <= '2027-01-05') {
    assert(visits.includes(lang === 'ja' ? '1月4日（月）のバー営業は17:00〜23:00' : 'Bar service on Monday, Jan 4, is 17:00–23:00'));
    assert(visits.includes(lang === 'ja' ? '1月5日（火）から再開' : 'Lunch resumes on Tuesday, Jan 5'));
  }
  const charge = schema.additionalProperty.find(p => p.name === (lang === 'ja' ? 'チャージ' : 'Table charge')).value;
  assert(lang === 'ja' ? /夜の単品.*550円.*税込.*有料.*飲み比べ.*ランチ.*チャージなし/.test(charge)
    : /à la carte.*evening.*¥550 per person.*tax.*no cover charge.*paid sake tasting.*lunch/.test(charge));
  assert.equal(html.split('<body')[1].split(charge).length - 1, 2, `${file}: fee matches visible prices and FAQ`);
  assert(html.includes('id="lunch"') && html.includes('data-track="booking_hours"'));
  assert(html.includes('href="./guide/groups/"') && html.includes('data-track="group_guide"'));
  assert(html.split('id="booking"')[1].includes(reference.barHours), `${file}: day off near booking links`);
  assert(schema.additionalProperty.some(p => p.value === reference.seating) && html.split('id="faq"')[1].includes(reference.seating));
  assert(!/14:30|12月21|Dec 21|土日は無料|weekday table charge|on Saturdays or Sundays/i.test(html), `${file}: outdated fee or lunch hours`);
  assert(!schema.aggregateRating && !schema.review && !schema.geo, `${file}: no unverified rating or coordinates`);
  const canonical = html.match(/rel="canonical" href="([^"]+)"/)[1];
  assert.equal(schema.url, canonical);
  assert(canonical.endsWith(lang === 'en' ? '/en/' : '/'));
  const gaMeasurementId = 'G-GL74MVB738';
  if (canonical.startsWith('https://chilllabo.tokyo/')) {
    assert(html.includes(`googletagmanager.com/gtag/js?id=${gaMeasurementId}`), `${file}: GA4 loader`);
    assert(html.includes(`gtag('config','${gaMeasurementId}')`), `${file}: GA4 config`);
  } else {
    assert(!html.includes('googletagmanager.com/gtag/js'), `${file}: preview must not send production analytics`);
  }
  assert(await stat(path.join(root, file)).then(s => s.size < 100_000), `${file}: HTML size budget`);
  console.log(`PASS ${file}: metadata, prices, structured data, anchors, assets`);
}
console.log('Static publication checks passed. Browser/device QA is separate.');
const siteJs = await readFile(path.join(root, 'assets/js/site.js'), 'utf8');
assert(siteJs.includes("window.gtag('event'"), 'site.js: tracked intent events must be sent to GA4');
assert(siteJs.includes('link.dataset.track'), 'site.js: data-track events must be wired');
for (const eventName of ['reservation_outbound', 'maps_outbound', 'course_outbound', 'tabelog_outbound', 'line_outbound', 'gnavi_outbound', 'phone_click']) {
  assert(homepage.includes(`data-track="${eventName}"`), `index.html: missing ${eventName}`);
}
assert(homepage.includes('yoyaku.tabelog.com/yoyaku/net_booking_form/index?rcd=13261005'), 'index.html: Tabelog booking link');
assert(homepage.includes('https://lin.ee/qE3X57a'), 'index.html: LINE booking link');
assert(homepage.includes('https://r.gnavi.co.jp/plan/7094n0su0000/plan-reserve/plan/vacancy'), 'index.html: Gurunavi booking link');
for (const file of ['index.html', 'en/index.html', 'privacy/index.html', 'en/privacy/index.html']) {
  assert(!/tablecheck/i.test(await readFile(path.join(root, file), 'utf8')), `${file}: retired booking provider must be absent`);
}
for (const [route, target, lang] of [
  ['sakebar_chilllaboakasaka', '/en/', 'en'], ['archives/129', '/', 'ja'],
  ['archives/132', '/en/', 'en'], ['page/2', '/', 'ja'],
  ['archives/689', '/story/', 'ja'], ['archives/709', '/guide/sake-karakuchi/', 'ja'],
  ['home', '/', 'ja'], ['access', '/#access', 'ja'], ['contact', '/#access', 'ja'],
  ['archives/tag/日本酒飲み比べ', tastingPaths[0], 'ja'],
  ['archives/tag/日本酒飲み放題', tastingPaths[0] + '#cost', 'ja'],
  ['archives/tag/飲み放題', tastingPaths[0] + '#cost', 'ja'],
]) {
  const html = await readFile(path.join(root, route, 'index.html'), 'utf8');
  assert(html.includes(`<html lang="${lang}">`), `${route}: legacy language`);
  assert(html.includes(`rel="canonical" href="${origin}${target.split('#')[0]}"`), `${route}: wrong destination`);
  assert(html.includes(`<meta http-equiv="refresh" content="0;url=${origin}${target}">`), `${route}: immediate meta redirect`);
  assert(html.includes('noindex,follow'), `${route}: legacy page must be noindex`);
  if (target === '/' || target === '/en/') {
    const hashes = JSON.parse(html.match(/const hashes = (\{.*?\});/)[1]);
    for (const id of ['hours', 'booking']) assert.equal(hashes[id], id, `${route}: keep #${id} on the new homepage`);
  }
  assert(!html.includes('<noscript><meta http-equiv="refresh"'), `${route}: redirect must not depend on noscript`);
}
for (const [file, expectedPath, needsFaq] of [
  ['story/index.html', '/story/', false],
  ['guide/sake-karakuchi/index.html', '/guide/sake-karakuchi/', true],
]) {
  const html = await readFile(path.join(root, file), 'utf8');
  assert(html.includes('<html lang="ja">'), `${file}: language`);
  assert.equal((html.match(/<h1\b/g) || []).length, 1, `${file}: one H1`);
  assert(html.includes(`rel="canonical" href="${origin}${expectedPath}"`), `${file}: canonical`);
  checkEditorialMeta(file, html);
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
  assert(Array.isArray(schema['@graph']), `${file}: schema graph`);
  assert(schema['@graph'].some(node => node['@type'] === 'Article'), `${file}: Article schema`);
  assert(schema['@graph'].some(node => node['@type'] === 'BreadcrumbList'), `${file}: breadcrumb schema`);
  if (needsFaq) {
    assert(schema['@graph'].some(node => node['@type'] === 'FAQPage'), `${file}: FAQ schema`);
    assert(html.includes('japansake.or.jp'), `${file}: authoritative sake references`);
    assert(html.includes('日本酒度') && html.includes('酸') && html.includes('後味'), `${file}: dry-sake explanatory factors`);
  } else {
    assert(html.includes('href="../#discover"') && !html.includes('sakearttokyo.com'), 'story links to the bar shelf');
    assert(!html.includes('『1400』') && !html.includes('毎年30蔵'), `${file}: stale brewery statistics removed`);
    assert(html.includes('/guide/sake-karakuchi/'), `${file}: guide internal link`);
  }
  assert(await stat(path.join(root, file)).then(s => s.size < 100_000), `${file}: HTML size budget`);
}
for (const [index, route] of tastingPaths.entries()) {
  const file = route.slice(1) + 'index.html';
  const html = await readFile(path.join(root, file), 'utf8');
  const lang = index ? 'en' : 'ja';
  checkEditorialMeta(file, html);
  checkAlternates(html, ...tastingPaths);
  assert(html.includes(`<html lang="${lang}">`));
  assert.equal((html.match(/<h1\b/g) || []).length, 1, `${file}: one H1`);
  assert(html.includes(`rel="canonical" href="${origin}${route}"`), `${file}: canonical`);
  const graph = readGraph(html);
  const article = graph.find(node => node['@type'] === 'Article');
  assert.equal(article.mainEntityOfPage, origin + route);
  assert.equal(article.inLanguage, lang);
  assert.equal(graph.find(node => node['@type'] === 'BreadcrumbList').itemListElement.at(-1).item, article.mainEntityOfPage);
  const amounts = [...html.matchAll(/<td>¥?([\d,]+)円?<\/td>/g)].map(match => Number(match[1].replaceAll(',', '')));
  assert.deepEqual(amounts, [3300, 6600, 3575, 7150, 3850, 7700, 4400, 8800], `${file}: tasting totals`);
  assert(html.includes(index ? 'Oden is available every day we’re open.' : 'おでんは営業日毎日ご用意しています。'), `${file}: daily oden`);
  assert(html.includes(index ? '2–16 guests, Monday–Friday, with booking at least 2 days ahead' : '2〜16名様、月〜金、2日前まで'), `${file}: food course conditions`);
  for (const id of ['cost', 'taste', 'food', 'visit']) assert(html.includes(`id="${id}"`) && html.includes(`href="#${id}"`));
  for (const anchor of ['booking', 'courses', 'access']) assert(html.includes(`href="${origin}${index ? '/en/' : '/'}#${anchor}"`));
  const home = index ? await readFile(path.join(root, 'en/index.html'), 'utf8') : homepage;
  const visit = html.split('id="visit"')[1].split('</section>')[0];
  for (const track of ['line_outbound', 'reservation_outbound', 'tabelog_outbound', 'gnavi_outbound', 'phone_click']) {
    const linksFor = source => [...source.matchAll(/<a href="([^"]+)"[^>]*data-track="([^"]+)"[^>]*>/g)]
      .filter(match => match[2] === track).map(match => match[1]);
    assert.deepEqual(linksFor(visit), [linksFor(home)[0]], `${file}: direct booking link ${track}`);
  }
  assert(visit.includes(index ? 'confirmed when our staff replies' : 'スタッフの返信で予約が確定'));
  assert(visit.includes(index ? 'after 16:00 JST' : '当日16時以降'));
  assert(html.includes('href="#visit" data-track="guide_booking_options"'));
  for (const link of visit.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)) assert(link[0].includes('rel="noopener noreferrer"'));
  assert(Buffer.byteLength(html) < 100_000, `${file}: HTML size budget`);
}
const sitemap = await readFile(path.join(root, 'sitemap.xml'), 'utf8');

for (const lang of ['ja','en']) {
  assert.equal(visitInfo(lang,'2026-12-29').holidayHours.length, 3);
  assert.equal(visitInfo(lang,'2026-12-31').holidayHours.length, 2);
  assert.equal(visitInfo(lang,'2027-01-04').holidayHours.length, 1);
  assert.equal(visitInfo(lang,'2027-01-12').holidayHours.length, 0);
  assert(!visitInfo(lang,'2027-01-12').reopening);
  const notes = ['2027-01-02', '2027-01-04', '2027-01-11', '2027-01-12'].map(day => visitInfo(lang,day).bookingNote);
  assert.deepEqual(notes, lang === 'ja'
    ? ['日曜定休｜1/1〜3・1/9〜11 休業', '日曜定休｜1/9〜11 休業', '日曜定休｜1/9〜11 休業', '日曜定休']
    : ['Closed Sundays · Jan 1–3 / Jan 9–11', 'Closed Sundays · Jan 9–11', 'Closed Sundays · Jan 9–11', 'Closed Sundays']);
  assert(!visitInfo(lang,'2027-01-06').reopening);
}
const groupPaths = ['/guide/groups/', '/en/guide/groups/'];
for (const [index, route] of groupPaths.entries()) {
  const file = route.slice(1) + 'index.html';
  const html = await readFile(path.join(root, file), 'utf8');
  const taste = await readFile(path.join(root, tastingPaths[index], 'index.html'), 'utf8');
  const home = index ? '/en/' : '/';
  checkEditorialMeta(file, html);
  checkAlternates(html, ...groupPaths);
  const graph = readGraph(html);
  assert.equal(graph.find(x => x['@type'] === 'Article').mainEntityOfPage, origin + route);
  assert.equal(graph.find(x => x['@type'] === 'BreadcrumbList').itemListElement.at(-1).item, origin + route);
  const totals = [...html.matchAll(/<td>¥?([\d,]+)円?<\/td>/g)].map(m => Number(m[1].replaceAll(',', '')));
  assert.deepEqual(totals, [4,6,8,10,12,16].flatMap(n => [6600*n,8800*n]), file);
  assert(html.includes('30,800') && html.includes('3,850') && html.includes('275'));
  const facts = visitInfo(index ? 'en' : 'ja');
  assert(html.includes(facts.seating) && taste.includes('550') && taste.includes(origin + route));
  for (const fact of [facts.barHours, ...facts.holidayHours]) assert(html.includes(fact) && taste.includes(fact), file);
  for (const id of ['budget','tasting','seats','book']) assert(html.includes('id="' + id + '"') && html.includes('href="#' + id + '"'));
  for (const link of ['#courses','#access','#booking','guide/sake-tasting/#cost']) assert(html.includes(origin + home + link));
  for (const action of ['line_outbound','reservation_outbound','phone_click']) assert(html.includes('data-track="' + action + '"'));
}
console.log('PASS group prices, seats, bilingual booking guidance and dated closures');
const bottlePaths = [];
for (const [slug, price, headline] of [
  ['urazato', 2640, 'メロンの香りを<br>綿あめで包んだら'],
  ['tsuchida', 5500, 'バナナの香り<br>ひらいていく'],
]) {
  const paths = [`/bottles/${slug}/`, `/en/bottles/${slug}/`];
  bottlePaths.push(...paths);
  for (const [index, route] of paths.entries()) {
    const lang = index ? 'en' : 'ja';
    const home = index ? await readFile(path.join(root, 'en/index.html'), 'utf8') : homepage;
    const file = route.slice(1) + 'index.html';
    const html = await readFile(path.join(root, file), 'utf8');
    checkEditorialMeta(file, html);
    checkAlternates(html, ...paths);
    assert(html.includes(`<html lang="${lang}">`), `${file}: language`);
    assert.equal((html.match(/<h1\b/g) || []).length, 1, `${file}: one H1`);
    const product = readGraph(html).find(node => node['@type'] === 'Product');
    assert.equal(product.url, origin + route);
    assert.equal(product.brand.name, 'SAKE ART TOKYO');
    assert.equal(product.offers.priceCurrency, 'JPY');
    assert.equal(product.offers.price, price);
    assert.equal(product.offers.availableAtOrFrom.url, origin + (index ? '/en/' : '/') + '#pickup');
    assert(!product.offers.availability, `${file}: stock is confirmed at the bar`);
    const amount = '¥' + price.toLocaleString('ja-JP');
    const card = home.split(`href="./bottles/${slug}/"`)[1]?.split('</article>')[0] || '';
    assert(card.includes(amount) && html.includes(amount), `${file}: price in card and detail`);
    assert(card.includes(`href="./bottles/${slug}/#story"`) && html.includes('id="story"'), `${file}: story link`);
    assert(html.includes('href="../../#discover"') && html.includes('href="../../#pickup"'), `${file}: both return paths`);
    assert(!/sakearttokyo\.com|buyshop\.jp|店頭受取で注文|配送注文|sat_outbound/.test(home + html), `${file}: in-store only`);
    if (!index) {
      assert(html.includes(`<h2>${headline}</h2>`), file);
      if (slug === 'urazato') {
        assert(/四段仕込み。[^<]*吟のさと/.test(html) && /やっぱり、おいしい。<\/p>\s*<\/div>/.test(html));
        assert(!/甘酒|綿菓子/.test(html));
      }
    }
    for (const match of html.matchAll(/<img\b[^>]+src="([^"]+)"/g)) {
      await access(path.resolve(root, path.dirname(file), match[1]));
    }
  }
}
console.log('PASS bilingual in-store sales, bottle stories, pricing and store links');
const routes = [...groupPaths, ...bottlePaths, '/', '/en/', '/story/', '/guide/sake-karakuchi/', ...tastingPaths, '/privacy/', '/en/privacy/'];
const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
assert.deepEqual(locations.sort(), routes.map(route => origin + route).sort(), 'sitemap has exactly the public canonicals');
for (const route of routes) {
  const html = await readFile(path.join(root, route, 'index.html'), 'utf8');
  assert(html.includes(`rel="canonical" href="${origin}${route}"`), `${route}: self-canonical`);
  assert(!/土日(?:は)?(?:チャージ)?無料|weekday table charge|14:30|tablecheck/i.test(html), route + ': old information');
  assert.equal((html.match(/<h1\b/g) || []).length, 1, route + ': one H1');
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length, route + ': duplicate ID');
  for (const [,link] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const resolved = new URL(link, origin + route);
    if (!resolved.href.startsWith(origin + '/')) continue;
    const rel = decodeURIComponent(resolved.href.slice(origin.length).split(/[?#]/)[0]);
    const dest = path.join(root, rel, rel.endsWith('/') ? 'index.html' : '');
    await access(dest);
    if (resolved.hash) assert((await readFile(dest, 'utf8')).includes('id="' + resolved.hash.slice(1) + '"'), route + ' → ' + link);
  }
  if (route.endsWith('/privacy/')) continue;
  const node = readGraph(html).find(node => ['WebPage', 'Article'].includes(node['@type']));
  assert.match(node.dateModified, /^\d{4}-\d{2}-\d{2}$/);
  assert(sitemap.includes(`<loc>${origin}${route}</loc><lastmod>${node.dateModified}</lastmod>`), `${route}: lastmod`);
}
const robots = await readFile(path.join(root, 'robots.txt'), 'utf8');
assert(robots.includes('User-agent: *\nAllow: /') && robots.includes('User-agent: GPTBot\nDisallow: /'), 'Search access and GPTBot opt-out');
assert(robots.includes('User-agent: OAI-SearchBot\nAllow: /'), 'Allow search independently of training');
assert.equal(robots.includes('Sitemap: https://chilllabo.tokyo/sitemap.xml'), production);
console.log('Legacy routes, tasting guides, editorial pages and sitemap checks passed.');
