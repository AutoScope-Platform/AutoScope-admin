/**
 * The API returns file links relative to itself (`/api/v1/files/...`) when files are kept on
 * the server, and full links for cloud storage. The console is on another domain, so relative
 * links must point at the API, or photos and documents break.
 */
const ORIGIN = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export function fileUrl(url) {
  if (!url) return url;
  return url.startsWith('/') ? `${ORIGIN}${url}` : url;
}

export const isImage = (doc) =>
  /^image\//.test(doc?.content_type || '') || /\.(jpe?g|png|webp|gif|heic)$/i.test(doc?.filename || '');
