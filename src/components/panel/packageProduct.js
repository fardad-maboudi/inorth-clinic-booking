import { listCatalogProducts, saveProduct } from '@/api/backoffice/ecommerce';
import { fa, idOf, toToman } from './format';

/** Find the ecommerce product backing a service's prepaid package. */
export function findPackageProduct(products, service) {
  const pkg = service?.package;
  if (!pkg) return undefined;
  const sid = idOf(service);
  const pool = (products || []).filter((p) => (p.tags || []).includes('booking-package'));
  return (
    pool.find((p) => sid && String(p.attributes?.serviceId || '') === sid) ||
    pool.find(
      (p) =>
        Number(p.attributes?.sessions) === Number(pkg.sessionCount) &&
        Number(p.attributes?.validityDays || 0) === Number(pkg.validityDays || 0),
    )
  );
}

/**
 * Create, update, or deactivate the ecommerce product corresponding to a
 * service's prepaid package so `/packages` can sell it online.
 */
export async function syncPackageProduct(service, { existingProducts } = {}) {
  const products = existingProducts || Array.from(await listCatalogProducts({ limit: 200 }));
  const existing = findPackageProduct(products, service);
  const pkg = service?.package;
  const sid = idOf(service);

  if (!pkg?.enabled) {
    if (existing && existing.active !== false) {
      return saveProduct({ _id: idOf(existing), active: false });
    }
    return null;
  }

  const sessions = Number(pkg.sessionCount) || 1;
  const validityDays = Number(pkg.validityDays) > 0 ? Number(pkg.validityDays) : undefined;
  const attributes = {
    ...(existing?.attributes || {}),
    ...(sid ? { serviceId: sid } : {}),
    sessions,
  };
  if (validityDays) attributes.validityDays = validityDays;
  else delete attributes.validityDays;

  return saveProduct({
    ...(existing ? { _id: idOf(existing) } : {}),
    title: pkg.name || `بسته ${fa(sessions)} جلسه‌ای ${service.name}`,
    ...(service.description ? { description: service.description } : {}),
    price: toToman(pkg.price, service.currency),
    currency: 'IRT',
    stock: existing?.stock ?? 9999,
    active: service.active !== false,
    tags: Array.from(new Set([...(existing?.tags || []), 'booking-package'])),
    attributes,
  });
}
