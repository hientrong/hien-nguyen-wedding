import type {
  AttendanceStatus,
  EventType,
  GuestSide,
  VerifiedGuest,
  WishItem,
} from '../types/wedding';

const API_URL = (import.meta.env.VITE_GAS_API_URL || '').trim();
const API_SECRET = (import.meta.env.VITE_GAS_API_SECRET || '').trim();
const EVENT_TYPE_SWITCH_MS = new Date('2027-01-16T00:00:00+07:00').getTime();

export interface VerifyGuestResponse {
  ok: boolean;
  guest?: VerifiedGuest;
  error?: string;
}

export interface SubmitRsvpPayload {
  code: string;
  status: AttendanceStatus;
  guests: number;
  wish: string;
}

export interface SubmitRsvpResponse {
  ok: boolean;
  guest?: VerifiedGuest & { updatedAt?: string };
  error?: string;
  retryAfter?: number;
}

/**
 * Đọc mã khách mời từ URL query param `?c=...` (VD: `/?c=NT001`)
 */
export function getGuestCodeFromUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('c');
    return raw ? raw.trim() : '';
  } catch {
    return '';
  }
}

function normalizeGuestSide(raw: unknown): GuestSide {
  const normalized = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '');
  if (normalized === 'nhatrai' || normalized === 'nhàtrai') return 'NhaTrai';
  if (normalized === 'nhagai' || normalized === 'nhàgái') return 'NhaGai';
  return '';
}

function normalizeAttendanceStatus(raw: unknown): AttendanceStatus | '' {
  const normalized = String(raw ?? '').trim().toLowerCase();
  if (!normalized) return '';
  if (
    normalized === 'attending' ||
    normalized.includes('sẽ tham dự') ||
    normalized.includes('có tham dự')
  ) {
    return 'attending';
  }
  if (
    normalized === 'declined' ||
    normalized.includes('không') ||
    normalized.includes('tiếc')
  ) {
    return 'declined';
  }
  return '';
}

function getDefaultEventType(): EventType {
  return Date.now() < EVENT_TYPE_SWITCH_MS ? 'DinhHon' : 'ThanhHon';
}

function normalizeEventType(raw: unknown, fallback?: EventType): EventType {
  const normalized = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
  if (
    normalized === 'dinhhon' ||
    normalized === 'đínhhôn' ||
    normalized === 'ledinhhon' ||
    normalized === 'engagement'
  ) {
    return 'DinhHon';
  }
  if (
    normalized === 'thanhhon' ||
    normalized === 'thànhhôn' ||
    normalized === 'damcuoi' ||
    normalized === 'wedding'
  ) {
    return 'ThanhHon';
  }
  return fallback ?? getDefaultEventType();
}

function parseGuest(
  raw: Record<string, unknown>,
  fallbackEventType?: EventType
): VerifiedGuest {
  const parsedGuests = Number(raw.guests);
  return {
    code: String(raw.code ?? '').trim(),
    name: String(raw.name ?? '').trim(),
    side: normalizeGuestSide(raw.side),
    eventType: normalizeEventType(raw.eventType, fallbackEventType),
    status: normalizeAttendanceStatus(raw.status),
    guests: Number.isFinite(parsedGuests) && parsedGuests >= 0 ? parsedGuests : 0,
    wish: String(raw.wish ?? '').trim(),
  };
}

function ensureConfigured(): string | null {
  if (!API_URL || !API_SECRET) {
    return 'Chưa cấu hình VITE_GAS_API_URL hoặc VITE_GAS_API_SECRET trong file .env';
  }
  return null;
}

/**
 * Xác thực mã khách mời (?c=MaKhach) với Google Apps Script Web App.
 */
export async function verifyGuest(code: string): Promise<VerifyGuestResponse> {
  const cleanCode = code.trim();
  if (!cleanCode) {
    return { ok: false, error: 'Invalid guest code' };
  }

  const configError = ensureConfigured();
  if (configError) {
    return { ok: false, error: configError };
  }

  try {
    const url = new URL(API_URL);
    url.searchParams.set('action', 'verify');
    url.searchParams.set('code', cleanCode);
    url.searchParams.set('secret', API_SECRET);

    // Không truyền custom headers và dùng credentials: 'omit' để tránh CORS preflight
    // và xung đột cookie khi trình duyệt đăng nhập nhiều tài khoản Google
    const response = await fetch(url.toString(), {
      method: 'GET',
      redirect: 'follow',
      credentials: 'omit',
    });

    if (!response.ok) {
      return { ok: false, error: `HTTP ${response.status}` };
    }

    const data = (await response.json()) as {
      ok?: boolean;
      guest?: Record<string, unknown>;
      error?: string;
    };

    if (!data?.ok || !data.guest) {
      return { ok: false, error: data?.error || 'Invalid guest code' };
    }

    const guest = parseGuest(data.guest);
    if (!guest.code || !guest.name) {
      return { ok: false, error: 'Invalid guest data' };
    }

    return { ok: true, guest };
  } catch {
    return {
      ok: false,
      error: 'Không thể kết nối máy chủ xác thực thiệp mời. Vui lòng thử lại.',
    };
  }
}

/**
 * Lấy danh sách lời chúc công khai (đã được lọc HienThiLoiChuc === true ở backend,
 * hỗ trợ lọc riêng theo `eventType`: 'DinhHon' hoặc 'ThanhHon').
 */
export async function getWishes(eventType?: EventType): Promise<WishItem[]> {
  const configError = ensureConfigured();
  if (configError) {
    return [];
  }

  try {
    const url = new URL(API_URL);
    url.searchParams.set('action', 'wishes');
    if (eventType) {
      url.searchParams.set('eventType', eventType);
    }
    url.searchParams.set('secret', API_SECRET);

    const response = await fetch(url.toString(), {
      method: 'GET',
      redirect: 'follow',
      credentials: 'omit',
    });

    if (!response.ok) {
      return [];
    }

    const data = (await response.json()) as {
      ok?: boolean;
      wishes?: Array<Record<string, unknown>>;
    };

    if (!data?.ok || !Array.isArray(data.wishes)) {
      return [];
    }

    return data.wishes
      .map((item) => ({
        name: String(item.name ?? '').trim() || 'Khách mời',
        wish: String(item.wish ?? '').trim(),
        updatedAt: String(item.updatedAt ?? '').trim(),
      }))
      .filter((item) => item.wish.length > 0);
  } catch {
    return [];
  }
}

/**
 * Gửi hoặc cập nhật xác nhận tham dự & lời chúc về Google Sheets.
 * Sử dụng Content-Type: text/plain;charset=utf-8 để tránh CORS preflight với GAS.
 */
export async function submitRsvpAndWish(
  payload: SubmitRsvpPayload
): Promise<SubmitRsvpResponse> {
  const configError = ensureConfigured();
  if (configError) {
    return { ok: false, error: configError };
  }

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        secret: API_SECRET,
        code: payload.code,
        status: payload.status,
        guests: payload.guests,
        wish: payload.wish,
      }),
      redirect: 'follow',
      credentials: 'omit',
    });

    if (!response.ok) {
      return { ok: false, error: `Không thể gửi xác nhận (HTTP ${response.status})` };
    }

    const data = (await response.json()) as {
      ok?: boolean;
      guest?: Record<string, unknown>;
      error?: string;
      retryAfter?: number;
    };

    if (!data?.ok) {
      return {
        ok: false,
        error: data?.error || 'Không thể lưu thông tin. Vui lòng thử lại.',
        retryAfter: data?.retryAfter,
      };
    }

    return {
      ok: true,
      guest: data.guest
        ? {
            ...parseGuest(data.guest),
            updatedAt: String(data.guest.updatedAt ?? '').trim(),
          }
        : undefined,
    };
  } catch {
    return {
      ok: false,
      error: 'Lỗi kết nối mạng. Vui lòng kiểm tra đường truyền và thử lại.',
    };
  }
}
