import React from 'react';
import { AlertCircle, CheckCircle } from 'lucide-react';

interface ConfidenceIndicatorProps {
  score: number; // 0.0 to 1.0
}

export const ConfidenceIndicator: React.FC<ConfidenceIndicatorProps> = ({ score }) => {
  const percentage = Math.round(score * 100);

  if (score >= 0.90) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">
        <CheckCircle className="w-3 h-3" />
        {percentage}% High Confidence
      </span>
    );
  }

  if (score >= 0.70) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded">
        <AlertCircle className="w-3 h-3" />
        {percentage}% Review Recommended
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 px-2 py-0.5 rounded">
      <AlertCircle className="w-3 h-3" />
      {percentage}% Low Confidence
    </span>
  );
};
