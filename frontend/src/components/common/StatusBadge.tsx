import React from 'react';
import { CheckCircle2, AlertCircle, Clock, AlertTriangle, FileCheck, FileX } from 'lucide-react';

interface StatusBadgeProps {
  status: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const getBadgeConfig = (st: string) => {
    switch (st.toUpperCase()) {
      case 'APPROVED':
      case 'VERIFIED':
      case 'VALID':
        return {
          icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />,
          label: st.replace('_', ' '),
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
        };
      case 'NEEDS_REVIEW':
      case 'UNDER_REVIEW':
      case 'SUBMITTED':
        return {
          icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />,
          label: st.replace('_', ' '),
          bg: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
        };
      case 'REVISIONS_REQUESTED':
      case 'NEEDS_REUPLOAD':
      case 'ACTION_REQUIRED':
        return {
          icon: <AlertCircle className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />,
          label: st.replace('_', ' '),
          bg: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800',
        };
      case 'PROCESSING':
      case 'EXTRACTED':
        return {
          icon: <Clock className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 animate-spin" />,
          label: st.replace('_', ' '),
          bg: 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/40 dark:text-cyan-300 dark:border-cyan-800',
        };
      case 'ETLAB_EXPORTED':
        return {
          icon: <FileCheck className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />,
          label: 'ETLAB EXPORTED',
          bg: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800',
        };
      default:
        return {
          icon: <FileX className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />,
          label: st.replace('_', ' '),
          bg: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
        };
    }
  };

  const config = getBadgeConfig(status);

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md border ${config.bg}`}>
      {config.icon}
      <span>{config.label}</span>
    </span>
  );
};
