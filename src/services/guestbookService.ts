import { weddingConfig } from '../config/weddingConfig';
import type { AttendanceStatus, GuestbookEntry } from '../types/wedding';

const STORAGE_KEY = 'wedding_invitation_guestbook_v1';

export interface CreateRsvpPayload {
  name: string;
  attendance: AttendanceStatus;
  guestCount: number;
  message: string;
}

/**
 * Service quản lý dữ liệu Xác nhận tham dự (RSVP) & Sổ lưu bút (Guestbook).
 *
 * Hiện tại dùng `localStorage` để chạy độc lập ngay trên trình duyệt.
 * Khi cần nối API thật (VD: Supabase, Google Sheets Apps Script, Node/Go backend),
 * bạn chỉ cần thay thân hàm `getGuestbookEntries` và `submitRsvpEntry` bên dưới.
 */
export async function getGuestbookEntries(): Promise<GuestbookEntry[]> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [...weddingConfig.rsvp.initialGuestbookEntries];
    }

    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [...weddingConfig.rsvp.initialGuestbookEntries];
    }

    return parsed as GuestbookEntry[];
  } catch {
    return [...weddingConfig.rsvp.initialGuestbookEntries];
  }
}

export async function submitRsvpEntry(
  payload: CreateRsvpPayload
): Promise<GuestbookEntry[]> {
  const current = await getGuestbookEntries();

  const newEntry: GuestbookEntry = {
    id: `rsvp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: payload.name.trim() || weddingConfig.intro.defaultGuestName,
    attendance: payload.attendance,
    guestCount: payload.attendance === 'attending' ? Math.max(1, payload.guestCount) : 0,
    message:
      payload.message.trim() ||
      (payload.attendance === 'attending'
        ? 'Chúc hai bạn trăm năm hạnh phúc!'
        : 'Rất tiếc không thể tham dự, chúc hai bạn trăm năm hạnh phúc!'),
    createdAt: new Date().toISOString(),
  };

  const updated = [newEntry, ...current];

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Handle storage quota / private browsing gracefully
  }

  return updated;
}

export function formatEntryDate(isoDate: string): string {
  try {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return '';
  }
}
