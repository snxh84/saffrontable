/** Tiny slug helper (no external dependency). */
export const slugify = (str = '') =>
  String(str)
    .toLowerCase()
    .trim()
    .replace(/['"’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export default slugify;
