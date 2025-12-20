import { useEffect, useRef, useState, forwardRef } from 'react';

interface UseScrollAnimationOptions {
  threshold?: number;
  rootMargin?: string;
  triggerOnce?: boolean;
}

export function useScrollAnimation<T extends HTMLElement = HTMLDivElement>(
  options: UseScrollAnimationOptions = {}
) {
  const { threshold = 0.1, rootMargin = '0px', triggerOnce = true } = options;
  const ref = useRef<T>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          if (triggerOnce) {
            observer.unobserve(element);
          }
        } else if (!triggerOnce) {
          setIsVisible(false);
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, [threshold, rootMargin, triggerOnce]);

  return { ref, isVisible };
}

// Component wrapper for animated sections
interface AnimatedSectionProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  animation?: 'fade-up' | 'fade-in' | 'scale-in' | 'slide-left' | 'slide-right';
}

export const AnimatedSection = forwardRef<HTMLDivElement, AnimatedSectionProps>(
  ({ children, className = '', delay = 0, animation = 'fade-up' }, forwardedRef) => {
    const { ref, isVisible } = useScrollAnimation<HTMLDivElement>();

    const animationStyles: Record<string, { initial: string; visible: string }> = {
      'fade-up': {
        initial: 'opacity-0 translate-y-8',
        visible: 'opacity-100 translate-y-0',
      },
      'fade-in': {
        initial: 'opacity-0',
        visible: 'opacity-100',
      },
      'scale-in': {
        initial: 'opacity-0 scale-95',
        visible: 'opacity-100 scale-100',
      },
      'slide-left': {
        initial: 'opacity-0 translate-x-8',
        visible: 'opacity-100 translate-x-0',
      },
      'slide-right': {
        initial: 'opacity-0 -translate-x-8',
        visible: 'opacity-100 translate-x-0',
      },
    };

    const style = animationStyles[animation];

    return (
      <div
        ref={(node) => {
          // Handle both the internal ref and any forwarded ref
          (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
          if (typeof forwardedRef === 'function') {
            forwardedRef(node);
          } else if (forwardedRef) {
            forwardedRef.current = node;
          }
        }}
        className={`transition-all duration-700 ease-out ${isVisible ? style.visible : style.initial} ${className}`}
        style={{ transitionDelay: `${delay}ms` }}
      >
        {children}
      </div>
    );
  }
);

AnimatedSection.displayName = 'AnimatedSection';

// Hook for staggered children animations
export function useStaggeredAnimation<T extends HTMLElement = HTMLDivElement>(
  itemCount: number,
  baseDelay: number = 100
) {
  const { ref, isVisible } = useScrollAnimation<T>();
  
  const getItemDelay = (index: number) => index * baseDelay;
  
  return { ref, isVisible, getItemDelay };
}
