import { motion } from 'framer-motion';
import { CalendarPlus, Clock, MapPin, Navigation } from 'lucide-react';
import { weddingConfig } from '../../config/weddingConfig';
import { buildGoogleCalendarUrl } from '../../services/calendarService';
import type { EventType, WeddingEvent } from '../../types/wedding';
import { SectionHeader } from '../ui/SectionHeader';
import { SectionStage } from '../ui/SectionStage';

interface EventDetailsSectionProps {
  eventType: EventType;
  onShowToast: (text: string, variant?: 'default' | 'success' | 'info') => void;
}

export function EventDetailsSection({
  eventType,
  onShowToast,
}: EventDetailsSectionProps) {
  const { eventsSection } = weddingConfig;
  const events: readonly WeddingEvent[] = eventsSection.events.filter(
    (event) => event.eventType === eventType
  );
  const isSingleEngagement = eventType === 'DinhHon' || events.length === 1;
  const eyebrow = eventsSection.eyebrowByEventType[eventType];

  const handleCalendarClick = (event: WeddingEvent) => {
    onShowToast(`Đang mở Google Calendar cho ${event.title}`, 'info');
  };

  return (
    <SectionStage
      id="events"
      className="border-y border-mocha-border/70 bg-paper/55"
    >
      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        <SectionHeader
          eyebrow={eyebrow}
          title={eventsSection.title}
          subtitle={eventsSection.subtitle}
        />

        <div
          className={
            isSingleEngagement
              ? 'mx-auto mt-8 grid max-w-md grid-cols-1 gap-5 sm:mt-10'
              : 'mx-auto mt-8 grid max-w-4xl grid-cols-1 gap-5 sm:mt-10 md:grid-cols-2 lg:gap-6'
          }
        >
          {events.map((event, index) => (
            <motion.article
              key={event.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{
                duration: 0.7,
                delay: index * 0.08,
                ease: [0.22, 1, 0.36, 1],
              }}
              className={`relative flex flex-col justify-between rounded-2xl border p-6 shadow-card transition-shadow hover:shadow-luxury sm:p-7 ${event.isHighlight
                ? 'border-champagne/75 bg-gradient-to-b from-[#FFFDF9] to-[#F7F0E2]'
                : 'border-mocha-border bg-ivory/95'
                }`}
            >
              {/* Inner hairline frame */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-2.5 rounded-xl border ${event.isHighlight ? 'border-champagne/30' : 'border-mocha-border/50'
                  }`}
              />

              <div className="relative z-10">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] ${event.isHighlight
                      ? 'bg-champagne text-ivory'
                      : 'border border-champagne/40 bg-white text-champagne-dark'
                      }`}
                  >
                    {event.tag}
                  </span>
                  {/* <span className="text-xs font-medium tracking-wider text-mocha">
                    0{index + 1}
                  </span> */}
                </div>

                <h3 className="mt-4 font-serif text-2xl font-medium text-charcoal">
                  {event.title}
                </h3>

                {/* Time & Dates */}
                <div className="mt-4 space-y-1.5 border-y border-mocha-border/70 py-3.5 text-sm">
                  <div className="flex items-center gap-2 font-medium text-champagne-dark">
                    <Clock className="h-4 w-4 shrink-0" />
                    <span>{event.timeDisplay}</span>
                  </div>
                  <p className="font-serif text-[15px] text-charcoal">
                    {event.dateSolar}
                  </p>
                  <p className="text-xs font-light text-mocha">
                    (Âm lịch: {event.dateLunar})
                  </p>
                </div>

                {/* Venue & Address */}
                <div className="mt-4 space-y-1.5">
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-champagne-dark" />
                    <div>
                      <p className="text-sm font-medium text-charcoal">
                        {event.venueName}
                      </p>
                      <p className="mt-0.5 text-xs font-light leading-relaxed text-mocha">
                        {event.address}
                      </p>
                    </div>
                  </div>
                  {event.description && (
                    <p className="pt-2 text-xs font-light italic leading-relaxed text-mocha/90">
                      {event.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="relative z-10 mt-6 grid grid-cols-2 gap-2.5">
                <a
                  href={event.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-charcoal px-2.5 py-2 text-xs font-medium text-ivory transition-colors hover:bg-charcoal-soft active:scale-[0.98]"
                >
                  <Navigation className="h-3.5 w-3.5 shrink-0 text-champagne-light" />
                  <span>Xem bản đồ</span>
                </a>

                <a
                  href={buildGoogleCalendarUrl(event)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleCalendarClick(event)}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-champagne/60 bg-white/90 px-2.5 py-2 text-xs font-medium text-charcoal transition-colors hover:border-champagne hover:bg-champagne/10 active:scale-[0.98]"
                >
                  <CalendarPlus className="h-3.5 w-3.5 shrink-0 text-champagne-dark" />
                  <span>Thêm vào lịch</span>
                </a>
              </div>
            </motion.article>
          ))}
        </div>

        {/* Dress code note */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.6 }}
          className="mt-7 flex flex-col items-center justify-center gap-2.5 text-center sm:mt-8"
        >
          <div className="flex items-center gap-2.5" aria-hidden="true">
            <span className="h-4 w-4 rounded-full border border-mocha-border bg-[#FAF8F5]" />
            <span className="h-4 w-4 rounded-full border border-mocha-border bg-[#E5D7C3]" />
            <span className="h-4 w-4 rounded-full border border-mocha-border bg-[#C5A059]" />
            <span className="h-4 w-4 rounded-full border border-mocha-border bg-[#8C7A6B]" />
            <span className="h-4 w-4 rounded-full border border-mocha-border bg-[#2C2623]" />
          </div>
          <p className="text-xs font-light tracking-wide text-mocha">
            {eventsSection.dressCode}
          </p>
        </motion.div>
      </div>
    </SectionStage>
  );
}
