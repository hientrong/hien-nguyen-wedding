import { weddingConfig } from '../config/weddingConfig';
import type { WeddingEvent } from '../types/wedding';

function formatCalendarUtcDate(isoString: string): string {
  const date = new Date(isoString);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}` +
    `${pad(date.getUTCMonth() + 1)}` +
    `${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}` +
    `${pad(date.getUTCMinutes())}` +
    `${pad(date.getUTCSeconds())}Z`
  );
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function buildEventSummary(event: WeddingEvent): string {
  return `${event.title} (${event.tag}) — ${weddingConfig.couple.groom.shortName} & ${weddingConfig.couple.bride.shortName}`;
}

function buildEventLocation(event: WeddingEvent): string {
  return `${event.venueName}, ${event.address}`;
}

function buildEventDetails(event: WeddingEvent): string {
  const location = buildEventLocation(event);
  return [
    event.description,
    `Thời gian: ${event.timeDisplay} — ${event.dateSolar} (Âm lịch: ${event.dateLunar})`,
    `Địa điểm: ${location}`,
    `Bản đồ chỉ đường: ${event.mapsUrl}`,
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Tạo đường dẫn Google Calendar chuẩn cho từng sự kiện (tự điền sẵn tiêu đề,
 * ngày giờ chính xác theo múi giờ Việt Nam, địa điểm và link Google Maps).
 */
export function buildGoogleCalendarUrl(event: WeddingEvent): string {
  const startUtc = formatCalendarUtcDate(event.startIso);
  const endUtc = formatCalendarUtcDate(event.endIso);

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: buildEventSummary(event),
    dates: `${startUtc}/${endUtc}`,
    ctz: 'Asia/Ho_Chi_Minh',
    location: buildEventLocation(event),
    details: buildEventDetails(event),
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Dự phòng: Tạo và tự động tải xuống file lịch chuẩn RFC 5545 (.ics).
 */
export function downloadEventIcs(event: WeddingEvent): void {
  const nowUtc = formatCalendarUtcDate(new Date().toISOString());
  const startUtc = formatCalendarUtcDate(event.startIso);
  const endUtc = formatCalendarUtcDate(event.endIso);

  const summary = buildEventSummary(event);
  const location = buildEventLocation(event);
  const description = buildEventDetails(event);

  const icsLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Thiep Cuoi Online//Wedding Invitation//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.id}-${startUtc}@thiep-cuoi-online`,
    `DTSTAMP:${nowUtc}`,
    `DTSTART:${startUtc}`,
    `DTEND:${endUtc}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(location)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT2H',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Nhắc lịch: ${summary}`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([icsLines.join('\r\n')], {
    type: 'text/calendar;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${event.id}-${weddingConfig.meta.monogramCompact.toLowerCase()}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);
}
