import React from 'react';
import { ChecklistItem } from '../../types';
import { StatusBadge } from '../common/StatusBadge';
import { Upload, AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '../common/Button';

interface DocumentChecklistProps {
  checklist: ChecklistItem[];
  onUploadClick: (item: ChecklistItem) => void;
  disabled?: boolean;
}

export const DocumentChecklist: React.FC<DocumentChecklistProps> = ({ checklist, onUploadClick, disabled = false }) => {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center justify-between">
        <span>Required Documents Checklist</span>
        <span className="text-xs font-normal text-slate-500">
          {checklist.filter(c => ['EXTRACTED', 'VERIFIED', 'VALID'].includes(c.status)).length} / {checklist.length} Completed
        </span>
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {checklist.map((item) => (
          <div
            key={item.document_type}
            className="p-4 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white text-sm">{item.display_name}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {item.required ? 'Mandatory Requirement' : 'Optional (if applicable)'}
                  </p>
                </div>
                <StatusBadge status={item.status} />
              </div>

              {item.quality_message && item.status === 'NEEDS_REUPLOAD' && (
                <div className="my-2 p-2.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-semibold block mb-0.5">Action Required</strong>
                    <span>{item.quality_message}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              {item.status === 'NOT_UPLOADED' ? (
                <Button size="sm" onClick={() => onUploadClick(item)} disabled={disabled}>
                  <Upload className="w-3.5 h-3.5 mr-1.5" /> Upload Document
                </Button>
              ) : (
                <Button size="sm" variant="outline" onClick={() => onUploadClick(item)} disabled={disabled}>
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Re-upload File
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
