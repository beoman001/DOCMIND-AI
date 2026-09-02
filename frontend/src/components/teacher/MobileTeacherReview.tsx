import React, { useState } from 'react';
import { ProfileField } from '../../types';
import { ConfidenceIndicator } from '../common/ConfidenceIndicator';
import { Button } from '../common/Button';
import { Check, AlertTriangle, ShieldCheck, ChevronRight, ChevronLeft } from 'lucide-react';
import api from '../../services/api';

interface MobileTeacherReviewProps {
  student: { id: string; name: string; status: string };
  fields: ProfileField[];
  onRefresh: () => void;
}

export const MobileTeacherReview: React.FC<MobileTeacherReviewProps> = ({ student, fields, onRefresh }) => {
  const flaggedFields = fields.filter(f => f.confidence_score < 0.90 || f.has_validation_conflict);
  const [currentIndex, setCurrentIndex] = useState(0);
  const currentField = flaggedFields[currentIndex] || fields[0];

  const handleVerifyCurrent = async () => {
    if (!currentField) return;
    await api.patch(`/teacher/profile-fields/${currentField.id}`, {
      field_name: currentField.field_name,
      value: currentField.value,
      is_verified: true,
    });
    if (currentIndex < flaggedFields.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
    onRefresh();
  };

  return (
    <div className="md:hidden space-y-4 pb-20">
      <div className="bg-blue-600 text-white p-4 rounded-xl shadow-md">
        <h2 className="text-base font-bold">{student.name}</h2>
        <p className="text-xs opacity-90">Processing Flagged Items: {currentIndex + 1} of {flaggedFields.length || 1}</p>
      </div>

      {currentField ? (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase">{currentField.category}</span>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{currentField.display_name}</h3>
            </div>
            <ConfidenceIndicator score={currentField.confidence_score} />
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm font-mono font-bold text-slate-900 dark:text-white">
            {currentField.value || 'NOT_FOUND'}
          </div>

          {currentField.has_validation_conflict && (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg text-xs text-amber-800 dark:text-amber-200 font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              {currentField.validation_error_message}
            </div>
          )}

          <div className="flex justify-between items-center pt-2">
            <Button
              variant="outline"
              size="sm"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex(currentIndex - 1)}
            >
              <ChevronLeft className="w-4 h-4" /> Previous
            </Button>
            <Button size="sm" onClick={handleVerifyCurrent}>
              <Check className="w-4 h-4 mr-1" /> Mark Verified
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={currentIndex === flaggedFields.length - 1}
              onClick={() => setCurrentIndex(currentIndex + 1)}
            >
              Next <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      ) : (
        <div className="text-center p-6 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 text-emerald-800 dark:text-emerald-300 font-semibold text-sm">
          All flagged items have been reviewed!
        </div>
      )}

      {/* Sticky Bottom Action Area (Section 24) */}
      <div className="fixed bottom-0 left-0 right-0 p-3 bg-white dark:bg-[#111827] border-t border-slate-200 dark:border-slate-800 flex gap-2 z-40">
        <Button variant="danger" className="flex-1" onClick={async () => {
          await api.post(`/teacher/students/${student.id}/request-revision`, { reason: "Mobile review correction requested." });
          onRefresh();
        }}>
          <AlertTriangle className="w-4 h-4 mr-1.5" /> Request Revision
        </Button>
        <Button className="flex-1" onClick={async () => {
          await api.post(`/teacher/students/${student.id}/approve`);
          onRefresh();
        }}>
          <ShieldCheck className="w-4 h-4 mr-1.5" /> Approve Profile
        </Button>
      </div>
    </div>
  );
};
