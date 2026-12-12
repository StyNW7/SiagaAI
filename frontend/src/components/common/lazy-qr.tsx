import { lazy, Suspense, type ComponentProps } from 'react';
import { cn } from '@/lib/utils';

const QrCodeImpl = lazy(() => import('./qr-code').then((m) => ({ default: m.QrCode })));

/** QR code with the encoder loaded on demand (keeps it out of the main bundle). */
export function QrCode(props: ComponentProps<typeof QrCodeImpl>) {
  return (
    <Suspense fallback={<span className={cn('block animate-pulse rounded-xl bg-neutral-100', props.className)} aria-hidden />}>
      <QrCodeImpl {...props} />
    </Suspense>
  );
}
