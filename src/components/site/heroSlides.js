import { listEntities } from '@/api/joorchin';
import { resolveAssetUrl } from './images';

export const HERO_SLIDE_ENTITY = 'hero_slide';

export function mapHeroSlide(row) {
  return {
    id: row._id || row.id,
    image: resolveAssetUrl(row.image || ''),
    fallbackColor: row.fallbackColor || '#0f3a37',
    alt: row.alt || row.title || '',
    eyebrow: row.eyebrow || '',
    title: row.title || '',
    subtitle: row.subtitle || '',
    cta: row.ctaLabel ? { label: row.ctaLabel, to: row.ctaTo || '/book' } : null,
    secondaryCta: row.secondaryCtaLabel
      ? { label: row.secondaryCtaLabel, to: row.secondaryCtaTo || '/services' }
      : null,
  };
}

export async function loadHeroSlides() {
  try {
    const rows = await listEntities(HERO_SLIDE_ENTITY, { limit: 20 });
    return Array.from(rows)
      .filter((row) => row && row.active !== false)
      .sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0))
      .map(mapHeroSlide);
  } catch {
    return [];
  }
}
