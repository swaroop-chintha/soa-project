import React, { useEffect, useState } from 'react';

interface AnimatedContentProps {
  children: React.ReactNode;
  delay?: number; // delay in ms
  duration?: number; // duration in ms
  distance?: number; // translation in px
  className?: string;
}

/**
 * AnimatedContent — React Bits subtle entrance wrapper.
 * Provides a gentle fade-in and slight translate-y transition on mount.
 * Respects `prefers-reduced-motion`.
 */
export const AnimatedContent: React.FC<AnimatedContentProps> = ({
  children,
  delay = 0,
  duration = 400,
  distance = 8,
  className = '',
}) => {
  const [isMounted, setIsMounted] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      setPrefersReducedMotion(mediaQuery.matches);
    }
    const timer = setTimeout(() => {
      setIsMounted(true);
    }, 20);

    return () => clearTimeout(timer);
  }, []);

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div
      className={`transform-gpu transition-all ease-out ${className}`}
      style={{
        opacity: isMounted ? 1 : 0,
        transform: isMounted ? 'translateY(0)' : `translateY(${distance}px)`,
        transitionDuration: `${duration}ms`,
        transitionDelay: `${delay}ms`,
      }}
    >
      {children}
    </div>
  );
};
