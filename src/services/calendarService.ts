import { weddingConfig } from '../config/weddingConfig';
import type { WeddingEvent } from '../types/wedding';

function formatIcsUtcDate(isoString: string): string {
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

/**
 * Tạo và tự động tải xuống file lịch chuẩn RFC 5545 (.ics)
 * tương thích Apple Calendar, Google Calendar và Outlook.
 */
export function downloadEventIcs(event: WeddingEvent): void {
  const nowUtc = formatIcsUtcDate(new Date().toISOString());
  const startUtc = formatIcsUtcDate(event.startIso);
  const endUtc = formatIcsUtcDate(event.endIso);

  const summary = `${event.title} — ${weddingConfig.couple.groom.shortName} & ${weddingConfig.couple.bride.shortName}`;
  const location = `${event.venueName}, ${event.address}`;
  const description = `${event.description}\nĐịa điểm: ${location}\nBản đồ: ${event.mapsUrl}`;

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
