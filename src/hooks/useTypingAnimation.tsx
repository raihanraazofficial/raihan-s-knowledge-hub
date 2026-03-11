import { useState, useEffect } from 'react';

interface UseTypingAnimationOptions {
  text: string;
  speed?: number;
  delay?: number;
  loop?: boolean;
  onComplete?: () => void;
}

export function useTypingAnimation({
  text,
  speed = 100,
  delay = 0,
  loop = false,
  onComplete,
}: UseTypingAnimationOptions) {
  const [displayText, setDisplayText] = useState('');
  const [isComplete, setIsComplete] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;

    if (delay > 0 && currentIndex === 0) {
      timeout = setTimeout(() => {
        setCurrentIndex(1);
      }, delay);
      return () => clearTimeout(timeout);
    }

    if (currentIndex > 0 && currentIndex <= text.length) {
      timeout = setTimeout(() => {
        setDisplayText(text.slice(0, currentIndex));
        setCurrentIndex(currentIndex + 1);
      }, speed);
    } else if (currentIndex > text.length) {
      setIsComplete(true);
      onComplete?.();
      
      if (loop) {
        timeout = setTimeout(() => {
          setDisplayText('');
          setCurrentIndex(1);
          setIsComplete(false);
        }, 2000);
      }
    }

    return () => clearTimeout(timeout);
  }, [currentIndex, text, speed, delay, loop, onComplete]);

  // Start the animation
  useEffect(() => {
    if (delay === 0) {
      setCurrentIndex(1);
    }
  }, [delay]);

  return { displayText, isComplete };
}

// Component for typing text with cursor
interface TypingTextProps {
  text: string;
  speed?: number;
  delay?: number;
  className?: string;
  cursorClassName?: string;
  showCursor?: boolean;
  onComplete?: () => void;
}

export function TypingText({
  text,
  speed = 100,
  delay = 0,
  className = '',
  cursorClassName = '',
  showCursor = true,
  onComplete,
}: TypingTextProps) {
  const { displayText, isComplete } = useTypingAnimation({
    text,
    speed,
    delay,
    onComplete,
  });

  return (
    <span className={className}>
      {displayText}
      {showCursor && !isComplete && (
        <span className={`animate-pulse ${cursorClassName}`}>|</span>
      )}
    </span>
  );
}
