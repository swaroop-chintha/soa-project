import React, { useEffect, useState, useRef } from 'react';

interface CountUpProps {
  to: number;
  from?: number;
  duration?: number; // duration in seconds
  decimals?: number;
  separator?: string;
  decimal?: string;
  prefix?: string;
  suffix?: string;
  className?: string;
}

/**
 * CountUp — React Bits minimalist metric counter component.
 * Gently animates numeric values from 0 (or `from`) to `to` on mount.
 * Respects `prefers-reduced-motion`.
 */
export const CountUp: React.FC<CountUpProps> = ({
  to,
  from = 0,
  duration = 1.0,
  decimals = 0,
  separator = ',',
  decimal = '.',
  prefix = '',
  suffix = '',
  className = '',
}) => {
  const [value, setValue] = useState<number>(from);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    // Check for prefers-reduced-motion
    if (typeof window !== 'undefined') {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) {
        setValue(to);
        return;
      }
    }

    const startTime = performance.now();
    const durationMs = duration * 1000;

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / durationMs, 1);

      // Smooth ease-out cubic
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const currentVal = from + (to - from) * easeOut;

      setValue(currentVal);

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(animate);
      } else {
        setValue(to);
      }
    };

    frameRef.current = requestAnimationFrame(animate);

    return () => {
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, [to, from, duration]);

  // Format value with commas and decimals
  const formatNumber = (num: number): string => {
    const fixed = num.toFixed(decimals);
    const [intPart, decPart] = fixed.split('.');
    const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
    return decPart !== undefined ? `${formattedInt}${decimal}${decPart}` : formattedInt;
  };

  return (
    <span className={className}>
      {prefix}
      {formatNumber(value)}
      {suffix}
    </span>
  );
};
