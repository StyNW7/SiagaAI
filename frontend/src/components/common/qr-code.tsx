import qrcode from 'qrcode-generator';
import { useMemo } from 'react';
import { cn } from '@/lib/utils';

/** Crisp, theme-safe QR code rendered as a single SVG path (always dark-on-white for scanners). */
export function QrCode({
  value,
  className,
  label,
}: {
  value: string;
  className?: string;
  label?: string;
}) {
  const { d, size } = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(value);
    qr.make();
    const n = qr.getModuleCount();
    let path = '';
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++) if (qr.isDark(r, c)) path += `M${c + 2} ${r + 2}h1v1h-1z`;
    return { d: path, size: n + 4 };
  }, [value]);
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className={cn('rounded-xl bg-white', className)}
      role="img"
      aria-label={label ?? value}
      shapeRendering="crispEdges"
    >
      <path d={d} fill="#141413" />
    </svg>
  );
}
