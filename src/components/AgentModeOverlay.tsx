import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { X, Copy, Check, ExternalLink } from 'lucide-react';
import KineticMonospaceCanvas from '../webgl/bridge/KineticMonospaceCanvas';

interface AgentModeOverlayProps {
  open: boolean;
  onClose: () => void;
}

export default function AgentModeOverlay({ open, onClose }: AgentModeOverlayProps) {
  const { t } = useTranslation();
  const [llmsText, setLlmsText] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    if (!llmsText) {
      fetch('/llms.txt')
        .then((res) => (res.ok ? res.text() : ''))
        .then((text) => setLlmsText(text))
        .catch(() => {
          setLlmsText('# I2FLabs Vietnam\n/llms.txt');
        });
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose, llmsText]);

  const handleCopy = async () => {
    if (!llmsText) return;
    try {
      await navigator.clipboard.writeText(llmsText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="agent-mode-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 bg-canvas flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={t('agentMode.title')}
        >
          {/* Fullscreen Kinetic Monospace Mask Backdrop */}
          <div className="absolute inset-0 z-0">
            <KineticMonospaceCanvas maskScale={0.86} />
            <div className="absolute inset-0 bg-canvas/60 pointer-events-none" />
          </div>

          {/* Minimal Circular Close Button */}
          <button
            type="button"
            onClick={onClose}
            aria-label={t('agentMode.closeLabel')}
            className="soft-pill fixed top-6 right-6 z-20 w-10 h-10 rounded-full bg-canvas/85 hover:bg-elevated text-ink-primary flex items-center justify-center"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>

          {/* Clean Readable Summary Panel */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-2xl max-h-[80vh] rounded-lg border border-hairline-active bg-canvas/95 flex flex-col overflow-hidden"
            data-lenis-prevent
          >
            <div className="px-6 py-5 border-b border-hairline flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg text-ink-primary font-normal">
                  {t('agentMode.title')}
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">{t('agentMode.subtitle')}</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="soft-pill h-8 px-3 rounded-full bg-surface hover:bg-elevated text-xs text-ink-primary flex items-center gap-1.5"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                  ) : (
                    <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                  )}
                  <span>{copied ? t('agentMode.copiedBtn') : t('agentMode.copyBtn')}</span>
                </button>

                <a
                  href="/llms.txt"
                  target="_blank"
                  rel="noreferrer"
                  className="soft-pill h-8 px-3 rounded-full bg-surface hover:bg-elevated text-xs text-ink-secondary hover:text-ink-primary flex items-center gap-1.5"
                >
                  <span>{t('agentMode.openRawBtn')}</span>
                  <ExternalLink className="w-3 h-3" strokeWidth={1.5} />
                </a>
              </div>
            </div>

            <div className="p-6 overflow-y-auto font-mono text-xs leading-[1.7] text-ink-secondary whitespace-pre-wrap select-text">
              {llmsText || 'Loading /llms.txt...'}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
