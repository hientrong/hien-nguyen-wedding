import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, Gift, Sparkles, X } from 'lucide-react';
import { weddingConfig } from '../../config/weddingConfig';
import { emitModalLock } from '../../hooks/useSmoothScroll';
import { copyToClipboard } from '../../services/imagePreloadService';
import type { BankAccountInfo, GuestSide } from '../../types/wedding';
import { SectionHeader } from '../ui/SectionHeader';
import { SectionStage } from '../ui/SectionStage';
import { WeddingImage } from '../ui/WeddingImage';

interface WeddingGiftSectionProps {
  guestSide?: GuestSide;
  onShowToast: (text: string, variant?: 'default' | 'success' | 'info') => void;
}

function getPreferredAccountId(guestSide?: GuestSide): string | null {
  if (guestSide === 'NhaTrai') return 'groom-bank';
  if (guestSide === 'NhaGai') return 'bride-bank';
  return null;
}

export function WeddingGiftSection({
  guestSide,
  onShowToast,
}: WeddingGiftSectionProps) {
  const { gift } = weddingConfig;
  const preferredAccountId = getPreferredAccountId(guestSide);

  const [isOpen, setIsOpen] = useState(false);
  const [mobileTabId, setMobileTabId] = useState<string>(
    preferredAccountId ?? gift.accounts[0].id
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (preferredAccountId) {
      setMobileTabId(preferredAccountId);
    }
  }, [preferredAccountId]);

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    emitModalLock(true);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      emitModalLock(false);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleCopyAccount = async (account: BankAccountInfo) => {
    const ok = await copyToClipboard(account.accountNumber);
    if (ok) {
      setCopiedId(account.id);
      onShowToast('Đã sao chép số tài khoản', 'success');
      window.setTimeout(() => {
        setCopiedId((current) => (current === account.id ? null : current));
      }, 2000);
    } else {
      onShowToast('Không thể sao chép tự động, vui lòng giữ để sao chép', 'info');
    }
  };

  const renderBankCard = (account: BankAccountInfo) => {
    const isCopied = copiedId === account.id;
    const isHighlighted = preferredAccountId === account.id;

    return (
      <div
        key={account.id}
        className={`relative flex flex-col items-center rounded-2xl border p-5 text-center transition-all ${
          isHighlighted
            ? 'border-champagne bg-gradient-to-b from-[#FFFDF9] to-[#F6EFE0] shadow-gold ring-2 ring-champagne/25'
            : 'border-mocha-border bg-ivory shadow-sm'
        }`}
      >
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] ${
            isHighlighted
              ? 'bg-champagne text-ivory'
              : 'border border-champagne/45 bg-white text-champagne-dark'
          }`}
        >
          {isHighlighted && <Sparkles className="h-3 w-3" />}
          <span>{account.sideLabel}</span>
        </span>

        <h4 className="mt-3 font-serif text-lg font-medium text-charcoal">
          {account.title}
        </h4>

        {/* QR Code Placeholder / Image */}
        <div
          className={`mt-4 w-48 overflow-hidden rounded-xl border bg-white p-2 shadow-sm sm:w-52 ${
            isHighlighted ? 'border-champagne/65' : 'border-champagne/35'
          }`}
        >
          <div className="aspect-square w-full overflow-hidden rounded-lg bg-paper">
            <WeddingImage
              src={account.qrImage}
              alt={`Mã QR ${account.sideLabel} — ${account.accountHolder}`}
              hint={account.qrHint}
              className="h-full w-full object-contain"
            />
          </div>
        </div>

        {/* Account Details */}
        <div className="mt-4 w-full space-y-1 rounded-xl border border-mocha-border/75 bg-white/90 px-4 py-3 text-xs">
          <p className="font-medium text-champagne-dark">{account.bankName}</p>
          <p className="font-mono text-base font-semibold tracking-wider text-charcoal">
            {account.accountNumber}
          </p>
          <p className="font-medium uppercase tracking-wide text-charcoal/85">
            {account.accountHolder}
          </p>
          {account.branch && (
            <p className="text-[11px] font-light text-mocha">{account.branch}</p>
          )}
        </div>

        <button
          type="button"
          onClick={() => handleCopyAccount(account)}
          className={`mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-medium uppercase tracking-[0.12em] transition-all active:scale-[0.98] ${
            isCopied
              ? 'bg-champagne text-ivory'
              : 'bg-charcoal text-ivory hover:bg-charcoal-soft'
          }`}
        >
          {isCopied ? (
            <>
              <Check className="h-4 w-4" />
              <span>Đã sao chép</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 text-champagne-light" />
              <span>Copy số tài khoản</span>
            </>
          )}
        </button>
      </div>
    );
  };

  return (
    <SectionStage id="gift" className="bg-ivory">
      <div className="mx-auto max-w-3xl px-5 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-3xl border border-champagne/45 bg-gradient-to-b from-white to-paper/80 px-6 py-12 text-center shadow-card sm:px-12 sm:py-14"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 rounded-2xl border border-champagne/25"
          />

          <div className="relative z-10 flex flex-col items-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-champagne/50 bg-ivory text-champagne-dark shadow-sm">
              <Gift className="h-6 w-6" />
            </div>

            <SectionHeader
              eyebrow={gift.eyebrow}
              title={gift.title}
              subtitle={gift.subtitle}
              className="mt-5"
            />

            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="mt-8 inline-flex h-12 items-center justify-center gap-2.5 rounded-full border border-champagne bg-charcoal px-8 text-xs font-medium uppercase tracking-[0.18em] text-ivory shadow-gold transition-all hover:bg-charcoal-soft active:scale-[0.98]"
            >
              <Gift className="h-4 w-4 text-champagne-light" />
              <span>{gift.buttonLabel}</span>
            </button>
          </div>
        </motion.div>
      </div>

      {/* Wedding Gift QR Modal */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="gift-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={() => setIsOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Hộp mừng cưới"
            className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/75 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              data-lenis-prevent
              className="relative max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-champagne/45 bg-white p-5 shadow-luxury sm:p-7"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-4 border-b border-mocha-border/70 pb-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-champagne-dark">
                    {gift.eyebrow}
                  </p>
                  <h3 className="mt-1 font-serif text-2xl font-medium text-charcoal">
                    {gift.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Đóng hộp mừng cưới"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-mocha-border bg-ivory text-charcoal transition-colors hover:border-champagne hover:text-champagne-dark"
                >
                  <X className="h-[18px] w-[18px]" />
                </button>
              </div>

              {/* Mobile Segmented Switcher (mặc định chọn sẵn đúng tab Nhà Trai / Nhà Gái) */}
              <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-paper p-1 sm:hidden">
                {gift.accounts.map((account) => {
                  const active = mobileTabId === account.id;
                  return (
                    <button
                      key={account.id}
                      type="button"
                      onClick={() => setMobileTabId(account.id)}
                      className={`rounded-lg py-2 text-xs font-medium transition-all ${
                        active
                          ? 'bg-white text-charcoal shadow-sm'
                          : 'text-mocha hover:text-charcoal'
                      }`}
                    >
                      {account.sideLabel}
                    </button>
                  );
                })}
              </div>

              {/* Mobile Single Active Card */}
              <div className="mt-4 sm:hidden">
                {gift.accounts
                  .filter((a) => a.id === mobileTabId)
                  .map((account) => renderBankCard(account))}
              </div>

              {/* Tablet / Desktop Side-by-side Cards (tự highlight thẻ của Nhà Trai / Nhà Gái) */}
              <div className="mt-5 hidden gap-5 sm:grid sm:grid-cols-2">
                {gift.accounts.map((account) => renderBankCard(account))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </SectionStage>
  );
}
