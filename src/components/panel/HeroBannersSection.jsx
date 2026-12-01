import { useRef, useState } from 'react';
import { ImagePlus, Pencil, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { createEntity, deleteEntity, joorchinApiUrl, listEntities, updateEntity } from '@/api/joorchin';
import { BACKOFFICE_APP_BASE, backofficeAuthHeaders } from '@/api/backoffice/client';
import { uploadFile } from '@/api/upload';
import { HERO_SLIDE_ENTITY } from '@/components/site/heroSlides';
import { resolveAssetUrl } from '@/components/site/images';
import { Switch } from '@/components/ui/switch';
import { UploadProgressButton } from '@/components/ui/UploadProgressButton';
import { usePanelMutation, usePanelQuery } from './data';
import { errMsg, fa, idOf, num } from './format';
import { btn, inputCls, textareaCls } from './styles';
import { Card, EmptyState, Field, QueryBoundary, SectionTitle, Spinner } from './ui';

const EMPTY_FORM = {
  title: '',
  eyebrow: '',
  subtitle: '',
  image: '',
  alt: '',
  fallbackColor: '#0f3a37',
  ctaLabel: 'رزرو آنلاین نوبت',
  ctaTo: '/book',
  secondaryCtaLabel: 'مشاهدهٔ خدمات',
  secondaryCtaTo: '/services',
  sortOrder: '0',
  active: true,
};

function formFromSlide(slide, nextOrder = 0) {
  if (!slide) return { ...EMPTY_FORM, sortOrder: String(nextOrder) };
  return {
    title: slide.title || '',
    eyebrow: slide.eyebrow || '',
    subtitle: slide.subtitle || '',
    image: slide.image || '',
    alt: slide.alt || '',
    fallbackColor: slide.fallbackColor || '#0f3a37',
    ctaLabel: slide.ctaLabel || '',
    ctaTo: slide.ctaTo || '',
    secondaryCtaLabel: slide.secondaryCtaLabel || '',
    secondaryCtaTo: slide.secondaryCtaTo || '',
    sortOrder: String(slide.sortOrder ?? 0),
    active: slide.active !== false,
  };
}

function SlideEditor({ slide, nextOrder, onCancel, onDone }) {
  const isNew = !slide;
  const [f, setF] = useState(() => formFromSlide(slide, nextOrder));
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [uploadDone, setUploadDone] = useState(false);
  const fileRef = useRef(null);

  const bind = (k) => ({
    value: f[k],
    onChange: (e) => setF((prev) => ({ ...prev, [k]: e.target.value })),
  });

  const valid = f.title.trim().length > 0;

  const save = usePanelMutation(
    () => {
      const payload = {
        title: f.title.trim(),
        eyebrow: f.eyebrow.trim(),
        subtitle: f.subtitle.trim(),
        image: f.image.trim(),
        alt: f.alt.trim(),
        fallbackColor: f.fallbackColor.trim() || '#0f3a37',
        ctaLabel: f.ctaLabel.trim(),
        ctaTo: f.ctaTo.trim() || '/book',
        secondaryCtaLabel: f.secondaryCtaLabel.trim(),
        secondaryCtaTo: f.secondaryCtaTo.trim() || '/services',
        sortOrder: Number.isFinite(num(f.sortOrder)) ? num(f.sortOrder) : 0,
        active: Boolean(f.active),
      };
      return isNew
        ? createEntity(HERO_SLIDE_ENTITY, payload)
        : updateEntity(HERO_SLIDE_ENTITY, idOf(slide), payload);
    },
    {
      success: isNew ? 'اسلاید جدید ثبت شد' : 'اسلاید به‌روزرسانی شد',
      onSuccess: () => onDone(),
    },
  );

  async function handleFileSelect(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    setUploadProgress(0);
    setUploadDone(false);
    try {
      const alt = f.alt.trim() || f.title.trim() || file.name;
      const result = await uploadFile({
        url: joorchinApiUrl(`${BACKOFFICE_APP_BASE}/assets/upload`),
        file,
        fieldName: 'files',
        fields: alt ? { alt } : {},
        headers: backofficeAuthHeaders(),
        onProgress: ({ percent }) => setUploadProgress(percent),
      });
      const hostedName = result?.[file.name] || Object.values(result || {})[0];
      if (typeof hostedName !== 'string' || !hostedName) {
        throw new Error('آدرس تصویر از سرور دریافت نشد');
      }
      const permalink = hostedName.replace(/\.[^/.]+$/, '');
      const assetPath = `/assets/${encodeURIComponent(permalink)}`;
      setF((prev) => ({ ...prev, image: assetPath }));
      setUploadDone(true);
      toast.success('تصویر در جورچین آپلود شد');
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setUploading(false);
      setUploadProgress(null);
    }
  }

  const previewUrl = resolveAssetUrl(f.image);

  return (
    <form
      className="space-y-4 rounded-xl border border-border bg-muted/20 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid && !save.isPending && !uploading) save.mutate();
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">
          {isNew ? 'افزودن اسلاید بنر' : `ویرایش: ${slide.title}`}
        </h3>
        <button type="button" className={btn.ghost} onClick={onCancel} aria-label="بستن فرم">
          <X className="size-4" />
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
        <div
          className="relative flex h-28 w-full items-center justify-center overflow-hidden rounded-lg border border-border text-xs text-white/80"
          style={{ backgroundColor: f.fallbackColor || '#0f3a37' }}
        >
          {previewUrl ? (
            <img src={previewUrl} alt={f.alt || f.title || ''} className="h-full w-full object-cover" />
          ) : (
            <span>بدون تصویر</span>
          )}
        </div>
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileSelect}
            />
            <UploadProgressButton
              type="button"
              variant="outline"
              size="sm"
              idleLabel="آپلود تصویر"
              idleIcon={<ImagePlus className="size-4" />}
              pending={uploading}
              progress={uploadProgress}
              uploadLabel="در حال آپلود…"
              processingLabel="در حال پردازش…"
              complete={uploadDone}
              completeLabel="آپلود شد"
              onClick={() => fileRef.current?.click()}
            />
            {f.image ? (
              <button
                type="button"
                className={btn.ghost}
                onClick={() => {
                  setF((prev) => ({ ...prev, image: '' }));
                  setUploadDone(false);
                }}
              >
                حذف تصویر
              </button>
            ) : null}
          </div>
          <Field label="مسیر یا آدرس تصویر" hint="مسیر /assets/... یا لینک مستقیم">
            {(id) => (
              <input
                id={id}
                dir="ltr"
                className={inputCls}
                placeholder="/assets/..."
                {...bind('image')}
              />
            )}
          </Field>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="عنوان اصلی *">
          {(id) => <input id={id} className={inputCls} required {...bind('title')} />}
        </Field>
        <Field label="برچسب بالای عنوان">
          {(id) => <input id={id} className={inputCls} placeholder="مثلاً: کلینیک زیبایی نیلوفر" {...bind('eyebrow')} />}
        </Field>
        <Field label="توضیح کوتاه" className="sm:col-span-2">
          {(id) => <textarea id={id} className={textareaCls} rows={2} {...bind('subtitle')} />}
        </Field>
        <Field label="متن دکمه اصلی">
          {(id) => <input id={id} className={inputCls} {...bind('ctaLabel')} />}
        </Field>
        <Field label="مسیر دکمه اصلی">
          {(id) => <input id={id} dir="ltr" className={inputCls} placeholder="/book" {...bind('ctaTo')} />}
        </Field>
        <Field label="متن دکمه دوم">
          {(id) => <input id={id} className={inputCls} {...bind('secondaryCtaLabel')} />}
        </Field>
        <Field label="مسیر دکمه دوم">
          {(id) => <input id={id} dir="ltr" className={inputCls} placeholder="/services" {...bind('secondaryCtaTo')} />}
        </Field>
        <Field label="ترتیب نمایش">
          {(id) => <input id={id} type="number" className={inputCls} {...bind('sortOrder')} />}
        </Field>
        <Field label="رنگ پس‌زمینه جایگزین">
          {(id) => <input id={id} dir="ltr" className={inputCls} placeholder="#0f3a37" {...bind('fallbackColor')} />}
        </Field>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background p-3">
        <span className="text-sm">نمایش این اسلاید در صفحه اصلی</span>
        <Switch
          checked={f.active}
          onCheckedChange={(v) => setF((prev) => ({ ...prev, active: v }))}
          aria-label="وضعیت فعال بودن اسلاید"
        />
      </div>

      <div className="flex items-center justify-end gap-2">
        <button type="button" className={btn.ghost} onClick={onCancel}>
          انصراف
        </button>
        <button type="submit" className={btn.primary} disabled={!valid || save.isPending || uploading}>
          {save.isPending && <Spinner />}
          {isNew ? 'ثبت اسلاید' : 'ذخیره تغییرات'}
        </button>
      </div>
    </form>
  );
}

export default function HeroBannersSection() {
  const slidesQuery = usePanelQuery(['hero_slides'], async () => {
    const rows = await listEntities(HERO_SLIDE_ENTITY, { limit: 50 });
    return Array.from(rows).sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
  });

  const [editing, setEditing] = useState(null); // null | 'new' | slide object

  const toggleActive = usePanelMutation(
    (slide) => updateEntity(HERO_SLIDE_ENTITY, idOf(slide), { active: slide.active === false }),
    { success: 'وضعیت اسلاید تغییر کرد' },
  );

  const removeSlide = usePanelMutation(
    (slide) => deleteEntity(HERO_SLIDE_ENTITY, idOf(slide)),
    { success: 'اسلاید حذف شد' },
  );

  const slides = slidesQuery.data || [];

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTitle
          title="بنرهای اسلایدر صفحه اصلی"
          hint="اسلایدها در بک‌اند جورچین (hero_slide) ذخیره می‌شوند؛ اگر اسلایدی ثبت نشود، متن‌های پیش‌فرض نمایش داده می‌شوند."
        />
        {editing !== 'new' ? (
          <button type="button" className={btn.primary} onClick={() => setEditing('new')}>
            <Plus className="size-4" />
            افزودن اسلاید
          </button>
        ) : null}
      </div>

      {editing === 'new' ? (
        <SlideEditor
          slide={null}
          nextOrder={slides.length}
          onCancel={() => setEditing(null)}
          onDone={() => setEditing(null)}
        />
      ) : null}

      {slidesQuery.isError ? (
        <div className="space-y-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
          <p className="font-semibold text-foreground">
            مدل <code dir="ltr">hero_slide</code> در استودیوی جورچین تعریف نشده یا در دسترس نیست
          </p>
          <p className="text-xs text-muted-foreground">
            برای فعال شدن مدیریت بنرها، در Joorchin Studio یک Entity با نام{' '}
            <code dir="ltr" className="font-mono font-semibold">hero_slide</code>{' '}
            و فیلدهای <code dir="ltr">title</code>، <code dir="ltr">eyebrow</code>،{' '}
            <code dir="ltr">subtitle</code>، <code dir="ltr">image</code>،{' '}
            <code dir="ltr">alt</code>، <code dir="ltr">fallbackColor</code>،{' '}
            <code dir="ltr">ctaLabel</code>، <code dir="ltr">ctaTo</code>،{' '}
            <code dir="ltr">secondaryCtaLabel</code>، <code dir="ltr">secondaryCtaTo</code>،{' '}
            <code dir="ltr">sortOrder</code> و <code dir="ltr">active</code> بسازید.
          </p>
          <p className="text-xs text-muted-foreground" dir="ltr">
            {errMsg(slidesQuery.error)}
          </p>
          <button type="button" className={btn.ghost} onClick={() => slidesQuery.refetch()}>
            تلاش دوباره
          </button>
        </div>
      ) : (
        <QueryBoundary
          query={slidesQuery}
          isEmpty={!slides.length && editing !== 'new'}
          empty={
            <EmptyState
              title="هنوز اسلاید سفارشی ثبت نشده است"
              hint="برای تنظیم تصویر بنرهای صفحه اصلی، یک اسلاید جدید اضافه کنید."
            />
          }
          rows={2}
        >
          <div className="space-y-3">
            {slides.map((slide) => {
              const id = idOf(slide);
              const isEditingThis = editing && editing !== 'new' && idOf(editing) === id;
              if (isEditingThis) {
                return (
                  <SlideEditor
                    key={id}
                    slide={slide}
                    nextOrder={slides.length}
                    onCancel={() => setEditing(null)}
                    onDone={() => setEditing(null)}
                  />
                );
              }
              const imgUrl = resolveAssetUrl(slide.image);
              return (
                <div
                  key={id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="h-14 w-24 shrink-0 overflow-hidden rounded-lg border border-border"
                      style={{ backgroundColor: slide.fallbackColor || '#0f3a37' }}
                    >
                      {imgUrl ? (
                        <img src={imgUrl} alt={slide.alt || slide.title || ''} className="h-full w-full object-cover" />
                      ) : null}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-sm">{slide.title}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        ترتیب: {fa(slide.sortOrder ?? 0)}
                        {slide.eyebrow ? ` · ${slide.eyebrow}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={slide.active !== false}
                      onCheckedChange={() => toggleActive.mutate(slide)}
                      disabled={toggleActive.isPending}
                      aria-label={`فعال بودن ${slide.title}`}
                    />
                    <button
                      type="button"
                      className={btn.ghost}
                      onClick={() => setEditing(slide)}
                      aria-label={`ویرایش ${slide.title}`}
                    >
                      <Pencil className="size-4" />
                    </button>
                    <button
                      type="button"
                      className={btn.ghost}
                      onClick={() => removeSlide.mutate(slide)}
                      disabled={removeSlide.isPending}
                      aria-label={`حذف ${slide.title}`}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </QueryBoundary>
      )}
    </Card>
  );
}
