import { JOORCHIN_SERVER_URL } from '@/lib/joorchinClient.js';

/**
 * Resolve Joorchin relative asset paths (e.g. "/assets/<uuid>") against the
 * configured Joorchin API origin so they load in both dev and production builds.
 */
export function resolveAssetUrl(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^(https?:|data:|blob:)/i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('/api/')) {
    return `${JOORCHIN_SERVER_URL}${trimmed}`;
  }
  if (trimmed.startsWith('assets/')) {
    return `${JOORCHIN_SERVER_URL}/${trimmed}`;
  }
  return trimmed;
}

/** Return the resolved image URL for a booking_service record, or "" if none. */
export function serviceImageFor(service) {
  const raw =
    service?.image ||
    service?.avatar ||
    (Array.isArray(service?.images) ? service.images[0] : '');
  return resolveAssetUrl(raw);
}

/** Return the resolved portrait URL for a booking_resource record, or "" if none. */
export function staffImageFor(person) {
  const raw =
    person?.avatar ||
    person?.image ||
    person?.photo ||
    person?.photoUrl;
  return resolveAssetUrl(raw);
}
