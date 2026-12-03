import { Square, Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Tip } from '@/components/ui/overlays';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { canSpeak, speak, stopSpeaking } from './device';
import { NEED_BY } from './meta';
import { useAccessStore, type AccessNeed, type Companion } from './store';

/** Round companion photo, or their initial on a warm tint. */
export function CompanionAvatar({
  companion,
  size = 48,
  className,
}: {
  companion: Pick<Companion, 'name' | 'photo'> | null;
  size?: number;
  className?: string;
}) {
  const initial = (companion?.name || '?').trim().charAt(0).toUpperCase();
  return companion?.photo ? (
    <img
      src={companion.photo}
      alt=""
      aria-hidden
      width={size}
      height={size}
      className={cn('shrink-0 rounded-full object-cover', className)}
      style={{ width: size, height: size }}
    />
  ) : (
    <span
      aria-hidden
      className={cn(
        'grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-soft to-[var(--risk-moderate-soft)] font-bold text-brand-dark',
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}
    >
      {initial}
    </span>
  );
}

/** Small coloured badge for a selected need. */
export function NeedBadge({ need, className }: { need: AccessNeed; className?: string }) {
  const m = NEED_BY[need];
  const Icon = m.icon;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full py-1 pl-1 pr-2.5 text-[12px] font-semibold text-ink ring-1 ring-inset ring-line',
        className,
      )}
      style={{ background: m.soft }}
    >
      <span className="grid size-5 place-items-center rounded-full text-white" style={{ background: m.color }}>
        <Icon className="size-3" aria-hidden />
      </span>
      {m.short}
    </span>
  );
}

/**
 * "Dengarkan" — reads a short text aloud with the device voice. Useful for everyone,
 * essential for blind / low-vision and intellectual-disability profiles.
 */
export function SpeakButton({
  lines,
  label,
  className,
  variant = 'chip',
}: {
  lines: () => string[];
  label?: string;
  className?: string;
  variant?: 'chip' | 'icon';
}) {
  const [speaking, setSpeaking] = useState(false);
  const rate = useAccessStore((s) => s.prefs.voiceRate);
  useEffect(() => () => stopSpeaking(), []);
  if (!canSpeak()) return null;
  const text = label ?? t('Dengarkan', 'Listen');
  const toggle = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    void speak(lines(), { rate, onEnd: () => setSpeaking(false) }).then(() => setSpeaking(false));
  };
  const Icon = speaking ? Square : Volume2;
  const aria = speaking ? t('Hentikan suara', 'Stop reading') : text;
  if (variant === 'icon')
    return (
      <Tip content={aria}>
        <button
          type="button"
          onClick={toggle}
          aria-label={aria}
          aria-pressed={speaking}
          className={cn(
            'grid size-9 place-items-center rounded-lg text-muted transition-colors hover:bg-neutral-100 hover:text-ink',
            speaking && 'bg-ai-soft text-ai',
            className,
          )}
        >
          <Icon className={cn('size-4', speaking && 'fill-current')} aria-hidden />
        </button>
      </Tip>
    );
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={speaking}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-[12.5px] font-semibold text-ink transition-colors hover:border-line-strong hover:bg-raised',
        speaking && 'border-ai/30 bg-ai-soft text-ai-deep',
        className,
      )}
    >
      {speaking ? (
        <span className="flex h-3 items-end gap-[2px]" aria-hidden>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="w-[3px] animate-[eq_0.9s_ease-in-out_infinite] rounded-full bg-current"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </span>
      ) : (
        <Icon className="size-3.5" aria-hidden />
      )}
      {speaking ? t('Berhenti', 'Stop') : text}
    </button>
  );
}
