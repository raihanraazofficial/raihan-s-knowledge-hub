import { CSSProperties, ReactNode, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  /** Classes for the outer (non-tilting) wrapper, e.g. scroll-reveal animation */
  wrapperClassName?: string;
  style?: CSSProperties;
  /** Max tilt in degrees */
  max?: number;
  /** Show moving light glare */
  glare?: boolean;
}

/**
 * Wraps content in a perspective container that tilts toward the pointer,
 * giving cards a physical 3D feel. Children can use `translate-z-*` style
 * (transform: translateZ) to pop out of the surface.
 */
export function TiltCard({ children, className, wrapperClassName, style, max = 10, glare = true }: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState('rotateX(0deg) rotateY(0deg)');
  const [glarePos, setGlarePos] = useState({ x: 50, y: 50, o: 0 });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * max * 2;
    const ry = (px - 0.5) * max * 2;
    setTransform(`rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale3d(1.02,1.02,1.02)`);
    setGlarePos({ x: px * 100, y: py * 100, o: 1 });
  };

  const reset = () => {
    setTransform('rotateX(0deg) rotateY(0deg)');
    setGlarePos((g) => ({ ...g, o: 0 }));
  };

  return (
    <div className={cn('[perspective:1000px]', wrapperClassName)} style={style}>
      <div
        ref={ref}
        onPointerMove={handleMove}
        onPointerLeave={reset}
        className={cn('relative h-full [transform-style:preserve-3d] transition-transform duration-200 ease-out will-change-transform', className)}
        style={{ transform }}
      >
        {children}
        {glare && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
            style={{
              opacity: glarePos.o,
              background: `radial-gradient(circle at ${glarePos.x}% ${glarePos.y}%, rgba(255,255,255,0.18), transparent 55%)`,
            }}
          />
        )}
      </div>
    </div>
  );
}
