import { useState, useEffect, useRef } from 'react';

interface AnimNumProps {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  duration?: number;
}

export function AnimNum({ value, prefix = '', suffix = '', decimals = 0, duration = 2000 }: AnimNumProps) {
  const [display, setDisplay] = useState(0);
  const startRef = useRef<number | null>(null);
  const targetRef = useRef(value);
  const fromRef = useRef(0);

  useEffect(() => {
    fromRef.current = display;
    targetRef.current = value;
    startRef.current = performance.now();
    let raf: number;
    const tick = () => {
      const elapsed = performance.now() - startRef.current!;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(fromRef.current + (targetRef.current - fromRef.current) * eased);
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  const formatted = decimals > 0 ? display.toFixed(decimals) : Math.round(display).toLocaleString();
  return <span>{prefix}{formatted}{suffix}</span>;
}
