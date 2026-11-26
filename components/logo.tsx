import Image from 'next/image';
import { cn } from '@/lib/utils';

export function Logo({
  className,
  iconSize = 44,
  tone = 'default'
}: {
  className?: string;
  iconSize?: number;
  /** 'default' para fondo claro, 'inverted' para fondos oscuros/de color */
  tone?: 'default' | 'inverted';
}) {
  return (
    <span className={cn('inline-flex items-center gap-3', className)}>
      <Image
        src="/essere-isotipo.png"
        alt=""
        width={iconSize}
        height={iconSize}
        priority
        className="shrink-0 object-contain"
        style={{ width: iconSize, height: iconSize }}
      />
      <span
        className={cn(
          'text-xl font-bold tracking-[0.12em]',
          tone === 'inverted' ? 'text-current' : 'text-essere-blue-deep'
        )}
      >
        Essere
      </span>
    </span>
  );
}
