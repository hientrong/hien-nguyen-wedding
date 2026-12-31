import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  HeartHandshake,
  Loader2,
  MessageSquareHeart,
  RefreshCw,
  Send,
  Users,
  XCircle,
} from 'lucide-react';
import { weddingConfig } from '../../config/weddingConfig';
import { getWishes, submitRsvpAndWish } from '../../services/weddingApi';
import type {
  AttendanceStatus,
  VerifiedGuest,
  WishItem,
} from '../../types/wedding';
import { SectionHeader } from '../ui/SectionHeader';
import { SectionStage } from '../ui/SectionStage';

interface RsvpGuestbookSectionProps {
  guest: VerifiedGuest;
  onGuestUpdated: (updated: VerifiedGuest) => void;
  onShowToast: (text: string, variant?: 'default' | 'success' | 'info') => void;
}

export function RsvpGuestbookSection({
  guest,
  onGuestUpdated,
  onShowToast,
}: RsvpGuestbookSectionProps) {
  const { rsvp } = weddingConfig;
  const quickWishes = rsvp.quickWishesByEventType[guest.eventType];

  const [attendance, setAttendance] = useState<AttendanceStatus>(
    guest.status || 'attending'
  );
  const [guestCount, setGuestCount] = useState<number>(
    guest.guests > 0 ? Math.min(5, guest.guests) : 1
  );
  const [message, setMessage] = useState<string>(guest.wish || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasSubmittedBefore, setHasSubmittedBefore] = useState<boolean>(
    Boolean(guest.status)
  );

  const [wishes, setWishes] = useState<WishItem[]>([]);
  const [isLoadingWishes, setIsLoadingWishes] = useState(true);

  useEffect(() => {
    setAttendance(guest.status || 'attending');
    setGuestCount(guest.guests > 0 ? Math.min(5, guest.guests) : 1);
    setMessage(guest.wish || '');
    setHasSubmittedBefore(Boolean(guest.status));
  }, [guest.code, guest.status, guest.guests, guest.wish]);

  const loadWishes = useCallback(async () => {
    setIsLoadingWishes(true);
    try {
      const list = await getWishes(guest.eventType);
      setWishes(list);
    } finally {
      setIsLoadingWishes(false);
    }
  }, [guest.eventType]);

  useEffect(() => {
    void loadWishes();
  }, [loadWishes]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const finalGuests = attendance === 'attending' ? Math.max(1, guestCount) : 0;
    const trimmedWish = message.trim();

    setIsSubmitting(true);
    try {
      const response = await submitRsvpAndWish({
        code: guest.code,
        status: attendance,
        guests: finalGuests,
        wish: trimmedWish,
      });

      if (!response.ok) {
        onShowToast(
          response.error || 'Không thể gửi xác nhận. Vui lòng thử lại.',
          'info'
        );
        return;
      }

      onGuestUpdated(
        response.guest
          ? {
              ...response.guest,
              eventType: response.guest.eventType ?? guest.eventType,
            }
          : {
              ...guest,
              status: attendance,
              guests: finalGuests,
              wish: trimmedWish,
            }
      );
      setHasSubmittedBefore(true);

      onShowToast(
        hasSubmittedBefore
          ? 'Đã cập nhật xác nhận tham dự & lời chúc của bạn!'
          : 'Cảm ơn bạn đã gửi xác nhận & lời chúc phúc!',
        'success'
      );

      // Làm mới danh sách Sổ lưu bút trực tiếp từ Google Sheets
      await loadWishes();
    } finally {
      setIsSubmitting(false);
    }
  };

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
            <div className="flex items-center justify-between gap-2.5 border-b border-mocha-border/70 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-full border border-champagne/45 bg-paper text-champagne-dark">
                  <HeartHandshake className="h-[18px] w-[18px]" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-medium text-charcoal">
                    Xác nhận tham dự
                  </h3>
                  <p className="text-xs font-light text-mocha">
                    {hasSubmittedBefore
                      ? 'Bạn đã xác nhận trước đó - có thể chỉnh sửa & gửi lại'
                      : 'Gửi hồi đáp & lời chúc đến cô dâu chú rể'}
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-5">
              {/* Read-only Verified Guest Name */}
              <div>
                <span className="mb-1.5 flex items-center justify-between text-xs font-medium uppercase tracking-[0.14em] text-mocha">
                  <span>Khách mời</span>
                  {/* <span className="inline-flex items-center gap-1 text-[10px] font-normal normal-case tracking-normal text-champagne-dark">
                    <Lock className="h-3 w-3" />
                    <span>Đã xác thực theo thiệp</span>
                  </span> */}
                </span>
                <div className="flex items-center justify-between rounded-xl border border-champagne/40 bg-paper/75 px-4 py-3 text-charcoal">
                  <span className="font-serif text-base font-medium">
                    {guest.name}
                  </span>
                  {guest.side && (
                    <span className="rounded-full border border-champagne/40 bg-ivory px-2.5 py-0.5 text-[10px] font-medium text-champagne-dark">
                      {guest.side === 'NhaTrai' ? 'Nhà Trai' : 'Nhà Gái'}
                    </span>
                  )}
                </div>
              </div>

              {/* Attendance Radio Pills */}
              <div>
                <span className="mb-2 block text-xs font-medium uppercase tracking-[0.14em] text-mocha">
                  Bạn sẽ tham dự chứ?
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setAttendance('attending')}
                    className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition-all sm:text-sm ${attendance === 'attending'
                      ? 'border-champagne bg-champagne/15 text-charcoal shadow-sm'
                      : 'border-mocha-border bg-white text-mocha hover:border-champagne/50'
                      }`}
                  >
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${attendance === 'attending'
                        ? 'text-champagne-dark'
                        : 'text-mocha/60'
                        }`}
                    />
                    <span>Sẽ tham dự</span>
                  </button>

                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setAttendance('declined')}
                    className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition-all sm:text-sm ${attendance === 'declined'
                      ? 'border-charcoal/50 bg-charcoal/10 text-charcoal shadow-sm'
                      : 'border-mocha-border bg-white text-mocha hover:border-mocha/50'
                      }`}
                  >
                    <XCircle
                      className={`h-4 w-4 shrink-0 ${attendance === 'declined'
                        ? 'text-charcoal'
                        : 'text-mocha/60'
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
                          disabled={isSubmitting}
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
                  disabled={isSubmitting}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={`Viết vài lời chúc ngọt ngào cho ${weddingConfig.couple.groom.shortName} & ${weddingConfig.couple.bride.shortName}...`}
                  maxLength={500}
                  className="w-full resize-none rounded-xl border border-mocha-border bg-white px-4 py-3 text-base text-charcoal placeholder:text-sm placeholder:text-mocha/50 transition-colors focus:border-champagne focus:outline-none focus:ring-2 focus:ring-champagne/20 disabled:opacity-70"
                />

                {/* Quick sample wishes (tách riêng theo Lễ Đính Hôn / Đám Cưới) */}
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {quickWishes.map((sample, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setMessage(sample)}
                      className="rounded-full border border-mocha-border bg-white/80 px-3 py-1 text-left text-[11px] font-light text-mocha transition-colors hover:border-champagne hover:text-charcoal disabled:opacity-50"
                    >
                      + Gợi ý {idx + 1}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-charcoal px-6 text-sm font-medium uppercase tracking-[0.14em] text-ivory shadow-card transition-all hover:bg-charcoal-soft active:scale-[0.99] disabled:opacity-65"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-champagne-light" />
                    <span>Đang lưu lên hệ thống...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 text-champagne-light" />
                    <span>
                      {hasSubmittedBefore
                        ? 'Cập nhật xác nhận & lời chúc'
                        : 'Gửi xác nhận & lời chúc'}
                    </span>
                  </>
                )}
              </button>
            </form>
          </motion.div>

          {/* Right Column: Live Guestbook Wishes from Google Sheets */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col rounded-2xl border border-mocha-border bg-ivory/95 p-5 shadow-card sm:p-6 lg:col-span-6"
          >
            <div className="flex items-center justify-between gap-2 border-b border-mocha-border/70 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-full border border-champagne/45 bg-paper text-champagne-dark">
                  <MessageSquareHeart className="h-[18px] w-[18px]" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-medium text-charcoal">
                    Sổ lưu bút
                  </h3>
                  <p className="text-xs font-light text-mocha">
                    {isLoadingWishes
                      ? 'Đang tải lời chúc...'
                      : `${wishes.length} lời chúc đã gửi tới cặp đôi`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void loadWishes()}
                disabled={isLoadingWishes}
                aria-label="Làm mới danh sách lời chúc"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-mocha-border bg-white text-mocha transition-colors hover:border-champagne hover:text-champagne-dark disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isLoadingWishes ? 'animate-spin' : ''}`}
                />
              </button>
            </div>

            <div
              data-lenis-prevent
              className="mt-4 max-h-[500px] space-y-3 overflow-y-auto pr-1"
            >
              {isLoadingWishes && wishes.length === 0 ? (
                <div className="space-y-3 py-2">
                  {[1, 2, 3].map((item) => (
                    <div
                      key={item}
                      className="animate-pulse rounded-xl border border-mocha-border/60 bg-white/70 p-4"
                    >
                      <div className="h-4 w-32 rounded bg-paper" />
                      <div className="mt-2 h-3 w-20 rounded bg-paper/80" />
                      <div className="mt-3 h-3 w-full rounded bg-paper/70" />
                      <div className="mt-1.5 h-3 w-4/5 rounded bg-paper/70" />
                    </div>
                  ))}
                </div>
              ) : wishes.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-mocha-border bg-white/60 px-6 py-12 text-center">
                  <MessageSquareHeart className="h-7 w-7 text-champagne/70" />
                  <p className="mt-3 font-serif text-base text-charcoal">
                    Chưa có lời chúc nào được hiển thị
                  </p>
                  <p className="mt-1 text-xs font-light text-mocha">
                    Hãy là người đầu tiên gửi lời chúc phúc tới{' '}
                    {weddingConfig.couple.groom.shortName} &amp;{' '}
                    {weddingConfig.couple.bride.shortName} nhé!
                  </p>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {wishes.map((entry, idx) => (
                    <motion.article
                      key={`${entry.name}-${entry.updatedAt}-${idx}`}
                      layout
                      initial={{ opacity: 0, y: -12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                      className="rounded-xl border border-mocha-border/80 bg-white/90 p-4 shadow-sm"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h4 className="font-serif text-[15px] font-medium text-charcoal">
                          {entry.name}
                        </h4>
                        {/* {entry.updatedAt && (
                          <p className="text-[11px] font-light text-mocha/80">
                            {entry.updatedAt}
                          </p>
                        )} */}
                      </div>

                      <p className="mt-2 text-sm font-light leading-relaxed text-charcoal/90">
                        “{entry.wish}”
                      </p>
                    </motion.article>
                  ))}
                </AnimatePresence>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </SectionStage>
  );
}
