import { type FormEvent, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  HeartHandshake,
  MessageSquareHeart,
  Send,
  Users,
  XCircle,
} from 'lucide-react';
import { weddingConfig } from '../../config/weddingConfig';
import {
  formatEntryDate,
  getGuestbookEntries,
  submitRsvpEntry,
} from '../../services/guestbookService';
import type { AttendanceStatus, GuestbookEntry } from '../../types/wedding';
import { SectionHeader } from '../ui/SectionHeader';
import { SectionStage } from '../ui/SectionStage';

interface RsvpGuestbookSectionProps {
  initialGuestName: string;
  onShowToast: (text: string, variant?: 'default' | 'success' | 'info') => void;
}

export function RsvpGuestbookSection({
  initialGuestName,
  onShowToast,
}: RsvpGuestbookSectionProps) {
  const { rsvp } = weddingConfig;

  const [name, setName] = useState(initialGuestName);
  const [attendance, setAttendance] = useState<AttendanceStatus>('attending');
  const [guestCount, setGuestCount] = useState<number>(1);
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [entries, setEntries] = useState<GuestbookEntry[]>([]);

  useEffect(() => {
    setName(initialGuestName);
  }, [initialGuestName]);

  useEffect(() => {
    let active = true;
    getGuestbookEntries().then((data) => {
      if (active) setEntries(data);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      const updated = await submitRsvpEntry({
        name,
        attendance,
        guestCount,
        message,
      });
      setEntries(updated);
      setMessage('');
      onShowToast('Cảm ơn bạn đã gửi xác nhận & lời chúc phúc!', 'success');
    } finally {
      setIsSubmitting(false);
    }
  };

  const attendingCount = entries.filter((e) => e.attendance === 'attending').length;

  return (
    <SectionStage
      id="rsvp"
      className="border-t border-mocha-border/70 bg-paper/55"
    >
      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        <SectionHeader
          eyebrow={rsvp.eyebrow}
          title={rsvp.title}
          subtitle={rsvp.subtitle}
        />

        <div className="mt-8 grid grid-cols-1 gap-6 sm:mt-10 lg:grid-cols-12 lg:gap-7">
          {/* Left Column: RSVP & Wish Form */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-2xl border border-mocha-border bg-ivory/95 p-5 shadow-card sm:p-6 lg:col-span-6"
          >
            <div className="flex items-center gap-2.5 border-b border-mocha-border/70 pb-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-champagne/45 bg-paper text-champagne-dark">
                <HeartHandshake className="h-[18px] w-[18px]" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-medium text-charcoal">
                  Xác nhận tham dự
                </h3>
                <p className="text-xs font-light text-mocha">
                  Gửi hồi đáp &amp; lời chúc đến cô dâu chú rể
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              {/* Guest Name */}
              <div>
                <label
                  htmlFor="rsvp-name"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-mocha"
                >
                  Họ và tên của bạn
                </label>
                <input
                  id="rsvp-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nhập tên của bạn..."
                  maxLength={60}
                  className="w-full rounded-xl border border-mocha-border bg-white px-4 py-3 text-base text-charcoal placeholder:text-sm placeholder:text-mocha/50 transition-colors focus:border-champagne focus:outline-none focus:ring-2 focus:ring-champagne/20"
                />
              </div>

              {/* Attendance Radio Pills */}
              <div>
                <span className="mb-2 block text-xs font-medium uppercase tracking-[0.14em] text-mocha">
                  Bạn sẽ tham dự chứ?
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAttendance('attending')}
                    className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition-all sm:text-sm ${attendance === 'attending'
                        ? 'border-champagne bg-champagne/15 text-charcoal shadow-sm'
                        : 'border-mocha-border bg-white text-mocha hover:border-champagne/50'
                      }`}
                  >
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${attendance === 'attending' ? 'text-champagne-dark' : 'text-mocha/60'
                        }`}
                    />
                    <span>Sẽ tham dự</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAttendance('declined')}
                    className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition-all sm:text-sm ${attendance === 'declined'
                        ? 'border-charcoal/50 bg-charcoal/10 text-charcoal shadow-sm'
                        : 'border-mocha-border bg-white text-mocha hover:border-mocha/50'
                      }`}
                  >
                    <XCircle
                      className={`h-4 w-4 shrink-0 ${attendance === 'declined' ? 'text-charcoal' : 'text-mocha/60'
                        }`}
                    />
                    <span>Rất tiếc không đến</span>
                  </button>
                </div>
              </div>

              {/* Number of Guests (visible when attending) */}
              <AnimatePresence initial={false}>
                {attendance === 'attending' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.24 }}
                    className="overflow-hidden"
                  >
                    <label
                      htmlFor="rsvp-guests"
                      className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-mocha"
                    >
                      <Users className="h-3.5 w-3.5 text-champagne-dark" />
                      <span>Số lượng người tham dự</span>
                    </label>
                    <div id="rsvp-guests" className="grid grid-cols-5 gap-2">
                      {[1, 2, 3, 4, 5].map((count) => (
                        <button
                          key={count}
                          type="button"
                          onClick={() => setGuestCount(count)}
                          className={`flex h-11 items-center justify-center rounded-xl border text-sm font-medium transition-all ${guestCount === count
                              ? 'border-champagne bg-charcoal text-ivory shadow-sm'
                              : 'border-mocha-border bg-white text-charcoal hover:border-champagne/60'
                            }`}
                        >
                          {count === 5 ? '5+' : count}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Wish Message */}
              <div>
                <label
                  htmlFor="rsvp-message"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-mocha"
                >
                  Lời chúc dành cho cặp đôi
                </label>
                <textarea
                  id="rsvp-message"
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={`Viết vài lời chúc ngọt ngào cho ${weddingConfig.couple.groom.shortName} & ${weddingConfig.couple.bride.shortName}...`}
                  maxLength={320}
                  className="w-full resize-none rounded-xl border border-mocha-border bg-white px-4 py-3 text-base text-charcoal placeholder:text-sm placeholder:text-mocha/50 transition-colors focus:border-champagne focus:outline-none focus:ring-2 focus:ring-champagne/20"
                />

                {/* Quick sample wishes */}
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {rsvp.quickWishes.map((sample, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setMessage(sample)}
                      className="rounded-full border border-mocha-border bg-white/80 px-3 py-1 text-left text-[11px] font-light text-mocha transition-colors hover:border-champagne hover:text-charcoal"
                    >
                      + Gợi ý {idx + 1}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-charcoal px-6 text-sm font-medium uppercase tracking-[0.14em] text-ivory shadow-card transition-all hover:bg-charcoal-soft active:scale-[0.99] disabled:opacity-60"
              >
                <Send className="h-4 w-4 text-champagne-light" />
                <span>{isSubmitting ? 'Đang gửi...' : 'Gửi xác nhận & lời chúc'}</span>
              </button>
            </form>
          </motion.div>

          {/* Right Column: Live Guestbook Wishes */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col rounded-2xl border border-mocha-border bg-ivory/95 p-5 shadow-card sm:p-6 lg:col-span-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-mocha-border/70 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-full border border-champagne/45 bg-paper text-champagne-dark">
                  <MessageSquareHeart className="h-[18px] w-[18px]" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-medium text-charcoal">
                    Sổ lưu bút
                  </h3>
                  <p className="text-xs font-light text-mocha">
                    {entries.length} lời chúc • {attendingCount} xác nhận tham dự
                  </p>
                </div>
              </div>
            </div>

            <div
              data-lenis-prevent
              className="mt-4 max-h-[410px] space-y-3 overflow-y-auto pr-1"
            >
              <AnimatePresence initial={false}>
                {entries.map((entry) => (
                  <motion.article
                    key={entry.id}
                    layout
                    initial={{ opacity: 0, y: -12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className="rounded-xl border border-mocha-border/80 bg-white/90 p-4 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h4 className="font-serif text-[15px] font-medium text-charcoal">
                          {entry.name}
                        </h4>
                        <p className="text-[11px] font-light text-mocha/80">
                          {formatEntryDate(entry.createdAt)}
                        </p>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-medium ${entry.attendance === 'attending'
                            ? 'bg-champagne/15 text-champagne-dark'
                            : 'bg-paper text-mocha'
                          }`}
                      >
                        {entry.attendance === 'attending'
                          ? `Tham dự (${entry.guestCount} khách)`
                          : 'Gửi lời chúc từ xa'}
                      </span>
                    </div>

                    <p className="mt-2.5 text-sm font-light leading-relaxed text-charcoal/90">
                      “{entry.message}”
                    </p>
                  </motion.article>
                ))}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </div>
    </SectionStage>
  );
}
