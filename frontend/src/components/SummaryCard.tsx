import React from 'react';
import { LucideIcon } from 'lucide-react';
import { CountUp } from './animations/CountUp';

interface SummaryCardProps {
  title: string;
  value: string | number;
  numericValue?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  subtitle?: string;
  icon?: LucideIcon | React.ReactNode;
  badge?: React.ReactNode;
  trend?: {
    label: string;
    positive?: boolean;
  };
  onClick?: () => void;
  className?: string;
}

export const SummaryCard: React.FC<SummaryCardProps> = ({
  title,
  value,
  numericValue,
  prefix = '',
  suffix = '',
  decimals,
  subtitle,
  icon,
  badge,
  trend,
  onClick,
  className = '',
}) => {
  const isClickable = Boolean(onClick);

  const renderIcon = () => {
    if (!icon) return null;
    if (React.isValidElement(icon)) {
      return icon;
    }
    const IconComp = icon as React.ComponentType<{ size?: number | string; strokeWidth?: number | string; className?: string }>;
    try {
      return <IconComp size={16} strokeWidth={2} />;
    } catch {
      return null;
    }
  };

  // Determine whether to animate the value with CountUp
  const renderMetric = () => {
    if (typeof numericValue === 'number') {
      return (
        <CountUp
          to={numericValue}
          prefix={prefix}
          suffix={suffix}
          decimals={decimals ?? (Number.isInteger(numericValue) ? 0 : 2)}
        />
      );
    }

    if (typeof value === 'number') {
      return (
        <CountUp
          to={value}
          prefix={prefix}
          suffix={suffix}
          decimals={decimals ?? (Number.isInteger(value) ? 0 : 2)}
        />
      );
    }

    // Try parsing currency strings (e.g. "$12,450" or "₹14,000")
    if (typeof value === 'string') {
      const match = value.match(/^([$₹€£]?)\s*([\d,]+(?:\.\d+)?)\s*(%?)$/);
      if (match) {
        const detectedPrefix = prefix || match[1];
        const numStr = match[2].replace(/,/g, '');
        const detectedSuffix = suffix || match[3];
        const num = parseFloat(numStr);
        if (!isNaN(num)) {
          const hasDecimals = match[2].includes('.');
          return (
            <CountUp
              to={num}
              prefix={detectedPrefix}
              suffix={detectedSuffix}
              decimals={decimals ?? (hasDecimals ? 2 : 0)}
            />
          );
        }
      }
    }

    return <span>{value}</span>;
  };

  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-xl border border-[#EAE6F2] p-5 sm:p-6 transition-all duration-200 hover:border-[#D4C7F5] hover:shadow-subtle hover:-translate-y-0.5 ${
        isClickable ? 'cursor-pointer' : ''
      } ${className}`}
    >
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {icon && (
            <div className="w-8 h-8 rounded-lg bg-[#F0EDFF] text-[#5B4886] flex items-center justify-center shrink-0 shadow-2xs">
              {renderIcon()}
            </div>
          )}
          <span className="text-xs sm:text-[13px] font-semibold uppercase tracking-wider text-[#777181] truncate">
            {title}
          </span>
        </div>
        {badge && <div className="shrink-0">{badge}</div>}
      </div>

      <div className="flex items-baseline justify-between gap-2">
        <span className="text-2xl sm:text-[28px] font-bold text-[#30264A] tracking-tight leading-none">
          {renderMetric()}
        </span>
        {trend && (
          <span
            className={`text-xs font-medium px-2 py-0.5 rounded-full ${
              trend.positive
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                : 'bg-neutral-100 text-[#777181] border border-neutral-200/60'
            }`}
          >
            {trend.label}
          </span>
        )}
      </div>

      {subtitle && (
        <p className="mt-2 text-xs text-[#777181] leading-relaxed line-clamp-1">
          {subtitle}
        </p>
      )}
    </div>
  );
};
