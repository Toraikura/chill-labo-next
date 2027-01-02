import { tokyoDay } from './visit.mjs';

// Only the home pages include the reopening reminder that expires Jan 6.
const lastChange = (...dates) => dates.filter(date => date <= tokyoDay).at(-1);
const guideDate = lastChange('2026-12-29', '2027-01-02', '2027-01-04', '2027-01-12');
const homeDate = lastChange('2026-12-29', '2027-01-02', '2027-01-04', '2027-01-06', '2027-01-12');

// Update only after a substantive page change, never just because the site was rebuilt.
export const pageDates = {
  '/': homeDate,
  '/en/': homeDate,
  '/guide/sake-tasting/': guideDate,
  '/en/guide/sake-tasting/': guideDate,
  '/guide/groups/': guideDate,
  '/en/guide/groups/': guideDate,
  '/story/': '2026-12-25',
  '/bottles/urazato/': '2026-12-25',
  '/bottles/tsuchida/': '2026-12-25',
  '/en/bottles/urazato/': '2026-12-25',
  '/en/bottles/tsuchida/': '2026-12-25',
  '/guide/sake-karakuchi/': '2026-12-19',
  '/privacy/': null,
  '/en/privacy/': null,
};
