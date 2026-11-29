import React from 'react';
import { ClaimStatus } from '../types/claim';
import { PolicyStatus } from '../types/policy';
import {
  Check,
  Clock,
  X,
  ShieldCheck,
  CalendarClock
} from 'lucide-react';

interface StatusBadgeProps {
  status: ClaimStatus | PolicyStatus | string;
  size?: 'sm' | 'md';
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md', className = '' }) => {
  const normalized = status?.toUpperCase() || 'UNKNOWN';

  const iconSize = size === 'sm' ? 10 : 12;

  const getStyleAndIcon = () => {
    switch (normalized) {
      case 'APPROVED':
        return {
          bg: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
          icon: <Check size={iconSize} strokeWidth={2.5} className="text-emerald-700 shrink-0" />,
          label: 'Approved',
        };
      case 'ACTIVE':
        return {
          bg: 'bg-[#F0EDFF] text-[#5B4886] border-[#D4C7F5]/80',
          icon: <ShieldCheck size={iconSize + 1} strokeWidth={2} className="text-[#5B4886] shrink-0" />,
          label: 'Active',
        };
      case 'SUBMITTED':
        return {
          bg: 'bg-amber-50 text-amber-800 border-amber-200/80',
          icon: <Clock size={iconSize} strokeWidth={2} className="text-amber-700 shrink-0" />,
          label: 'Submitted',
        };
      case 'POLICY_VALIDATED':
        return {
          bg: 'bg-[#F0EDFF] text-[#5B4886] border-[#D4C7F5]/80',
          icon: <Clock size={iconSize} strokeWidth={2} className="text-[#5B4886] shrink-0" />,
          label: 'Policy Validated',
        };
      case 'UNDER_REVIEW':
      case 'PENDING':
        return {
          bg: 'bg-amber-50 text-amber-800 border-amber-200/80',
          icon: <Clock size={iconSize} strokeWidth={2} className="text-amber-700 shrink-0" />,
          label: 'Under Review',
        };
      case 'REJECTED':
      case 'CANCELLED':
        return {
          bg: 'bg-rose-50 text-rose-800 border-rose-200/80',
          icon: <X size={iconSize} strokeWidth={2.5} className="text-rose-700 shrink-0" />,
          label: normalized === 'CANCELLED' ? 'Cancelled' : 'Rejected',
        };
      case 'EXPIRING_SOON':
      case 'EXPIRED':
        return {
          bg: 'bg-amber-50 text-amber-800 border-amber-200/80',
          icon: <CalendarClock size={iconSize} strokeWidth={2} className="text-amber-700 shrink-0" />,
          label: normalized === 'EXPIRING_SOON' ? 'Expiring Soon' : 'Expired',
        };
      case 'INACTIVE':
        return {
          bg: 'bg-[#F7F6FA] text-[#777181] border-[#EAE6F2]',
          icon: <Clock size={iconSize} strokeWidth={2} className="text-[#777181] shrink-0" />,
          label: 'Inactive',
        };
      default:
        return {
          bg: 'bg-slate-50 text-slate-700 border-slate-200',
          icon: <Clock size={iconSize} strokeWidth={2} className="text-slate-500 shrink-0" />,
          label: status || 'Unknown',
        };
    }
  };

  const { bg, icon, label } = getStyleAndIcon();
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs font-medium';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border ${bg} ${sizeClasses} tracking-tight select-none shadow-2xs ${className}`}
    >
      {icon}
      <span>{label}</span>
    </span>
  );
};
