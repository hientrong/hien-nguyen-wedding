import { weddingConfig } from '../config/weddingConfig';

/**
 * Chuẩn hóa đường dẫn asset (ảnh, nhạc) theo `import.meta.env.BASE_URL`
 * để chạy đúng trên cả Docker root (`/`) lẫn GitHub Pages subpath (`/<repo>/`).
 */
export function resolveAssetUrl(path: string): string {
  if (!path) return path;
  if (/^(?:https?:)?\/\//i.test(path) || path.startsWith('data:')) {
    return path;
  }
  const base = import.meta.env.BASE_URL || './';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = path.replace(/^\/+/, '');
  return `${normalizedBase}${cleanPath}`;
}

/**
 * Đọc tên khách mời từ URL query param `?name=...` (VD: `/?name=Anh+Minh`)
 */
export function getGuestNameFromUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('name');
    return raw ? raw.trim() : '';
  } catch {
    return '';
  }
}

/**
 * Danh sách ảnh ưu tiên preload trong giai đoạn VERIFYING -> RIPPLE
 * để màn hình thiệp chính hiển thị tức thì không giật khựng.
 */
export function getPriorityPreloadUrls(): string[] {
  return [
    weddingConfig.hero.coverImage,
    weddingConfig.couple.groom.photo,
    weddingConfig.couple.bride.photo,
    ...weddingConfig.loveStory.milestones.slice(0, 2).map((item) => item.image),
    ...weddingConfig.gallery.photos.slice(0, 4).map((photo) => photo.src),
  ];
}

export function preloadImages(urls: string[]): Promise<void> {
  const uniqueUrls = Array.from(new Set(urls.filter(Boolean)));

  const tasks = uniqueUrls.map(
    (src) =>
      new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => resolve();
        img.onerror = () => resolve();
        img.src = resolveAssetUrl(src);
      })
  );

  return Promise.all(tasks).then(() => undefined);
}

/**
 * Sao chép chuỗi vào clipboard có fallback cho trình duyệt nhúng cũ (Zalo / Messenger WebView)
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '0';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
