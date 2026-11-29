import React, { useEffect, useState } from 'react';

interface SplitTextProps {
  text: string;
  className?: string;
  delay?: number; // ms per character or word
  splitBy?: 'chars' | 'words';
  textAlign?: 'left' | 'center' | 'right';
}

/**
 * SplitText — React Bits minimalist animation component.
 * Delivers a subtle, restrained character or word entrance animation for main dashboard headings.
 * Respects `prefers-reduced-motion`.
 */
export const SplitText: React.FC<SplitTextProps> = ({
  text,
  className = '',
  delay = 25,
  splitBy = 'words',
  textAlign = 'left',
}) => {
  const [isMounted, setIsMounted] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      setPrefersReducedMotion(mediaQuery.matches);

      const handleChange = (e: MediaQueryListEvent) => {
        setPrefersReducedMotion(e.matches);
      };
      mediaQuery.addEventListener('change', handleChange);
      setIsMounted(true);

      return () => {
        mediaQuery.removeEventListener('change', handleChange);
      };
    }
  }, []);

  // Immediate fallback for SSR or users preferring reduced motion
  if (!isMounted || prefersReducedMotion) {
    return <span className={className}>{text}</span>;
  }

  const items = splitBy === 'words' ? text.split(' ') : text.split('');

  return (
    <span
      className={`inline-flex flex-wrap ${
        textAlign === 'center'
          ? 'justify-center'
          : textAlign === 'right'
          ? 'justify-end'
          : 'justify-start'
      } ${className}`}
      aria-label={text}
    >
      {items.map((item, index) => {
        const itemDelay = index * delay;
        return (
          <span
            key={index}
            className="inline-block transform-gpu transition-all duration-500 ease-out"
            style={{
              opacity: isMounted ? 1 : 0,
              transform: isMounted ? 'translateY(0)' : 'translateY(8px)',
              transitionDelay: `${itemDelay}ms`,
              marginRight: splitBy === 'words' && index < items.length - 1 ? '0.28em' : undefined,
            }}
          >
            {item}
          </span>
        );
      })}
    </span>
  );
};
