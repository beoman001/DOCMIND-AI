import React, { useEffect, useState } from 'react';
import { ProfileField } from '../../types';
import { ConfidenceIndicator } from '../common/ConfidenceIndicator';
import { Button } from '../common/Button';
import { Check, AlertTriangle, ShieldCheck, ChevronRight, ChevronLeft, Edit2 } from 'lucide-react';
import api from '../../services/api';

interface MobileTeacherReviewProps {
  student: { id: string; name: string; status: string };
  fields: ProfileField[];
  onRefresh: () => void;
}

export const MobileTeacherReview: React.FC<MobileTeacherReviewProps> = ({ student, fields, onRefresh }) => {
  const flaggedFields = fields.filter(f => f.confidence_score < 0.90 || f.has_validation_conflict);
  const reviewFields = flaggedFields.length > 0 ? flaggedFields : fields;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);

  useEffect(() => {
    if (currentIndex >= reviewFields.length) {
      setCurrentIndex(Math.max(0, reviewFields.length - 1));
    }
  }, [reviewFields.length, currentIndex]);

  const currentField = reviewFields[currentIndex];

  const handleVerifyCurrent = async () => {
    if (!currentField) return;
    setActionError(null);
    setIsActionLoading(true);
    try {
      await api.patch(`/teacher/profile-fields/${currentField.id}`, {
        field_name: currentField.field_name,
        value: isEditing ? editValue : (currentField.value || ''),
        is_verified: true,
      });
      setIsEditing(false);
      if (currentIndex < reviewFields.length - 1) {
        setCurrentIndex(currentIndex + 1);
      }
      onRefresh();
    } catch (err: any) {
      setActionError(err.response?.data?.detail || "Failed to verify field.");
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleRequestRevision = async () => {
    setActionError(null);
    setIsActionLoading(true);
    try {
      await api.post(`/teacher/students/${student.id}/request-revision`, {
        reason: "Mobile review correction requested.",
      });
      onRefresh();
    } catch (err: any) {
      setActionError(err.response?.data?.detail || "Failed to request revision.");
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleApprove = async () => {
    setActionError(null);
    setIsActionLoading(true);
    try {
      await api.post(`/teacher/students/${student.id}/approve`);
      onRefresh();
    } catch (err: any) {
      setActionError(err.response?.data?.detail || "Could not approve student profile.");
    } finally {
      setIsActionLoading(false);
    }
  };

  return (
    <div className="md:hidden space-y-4 pb-20">
      <div className="bg-blue-600 text-white p-4 rounded-xl shadow-md">
        <h2 className="text-base font-bold">{student.name}</h2>
        <p className="text-xs opacity-90">
          {flaggedFields.length > 0
            ? `Processing Flagged Items: ${currentIndex + 1} of ${flaggedFields.length}`
            : `Reviewing Profile Fields: ${reviewFields.length > 0 ? currentIndex + 1 : 0} of ${reviewFields.length}`}
        </p>
      </div>

      {actionError && (
        <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300 font-medium">
          {actionError}
        </div>
      )}

      {currentField ? (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex justify-between items-start gap-2">
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase">{currentField.category}</span>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{currentField.display_name}</h3>
            </div>
            <div className="flex items-center gap-2">
              <ConfidenceIndicator score={currentField.confidence_score} />
              <button
                type="button"
                onClick={() => {
                  setIsEditing(!isEditing);
                  setEditValue(currentField.value || '');
                }}
                className="p-1 text-slate-500 hover:text-blue-600"
                title="Edit Field"
              >
                <Edit2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {isEditing ? (
            <input
              type="text"
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-blue-500 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
            />
          ) : (
            <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm font-mono font-bold text-slate-900 dark:text-white">
              {currentField.value || 'NOT_FOUND'}
            </div>
          )}

          {currentField.has_validation_conflict && (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg text-xs text-amber-800 dark:text-amber-200 font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              {currentField.validation_error_message}
            </div>
          )}

          <div className="flex justify-between items-center pt-2">
            <Button
              variant="outline"
              size="sm"
              disabled={currentIndex === 0}
              onClick={() => {
                setIsEditing(false);
                setCurrentIndex(currentIndex - 1);
              }}
            >
              <ChevronLeft className="w-4 h-4" /> Previous
            </Button>
            <Button size="sm" onClick={handleVerifyCurrent} isLoading={isActionLoading}>
              <Check className="w-4 h-4 mr-1" /> {isEditing ? 'Save & Verify' : 'Mark Verified'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={currentIndex >= reviewFields.length - 1}
              onClick={() => {
                setIsEditing(false);
                setCurrentIndex(currentIndex + 1);
              }}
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
        <Button variant="danger" className="flex-1" onClick={handleRequestRevision} disabled={isActionLoading}>
          <AlertTriangle className="w-4 h-4 mr-1.5" /> Request Revision
        </Button>
        <Button
          className="flex-1"
          onClick={handleApprove}
          disabled={isActionLoading || ['APPROVED', 'ETLAB_EXPORTED'].includes(student.status)}
        >
          <ShieldCheck className="w-4 h-4 mr-1.5" /> Approve Profile
        </Button>
      </div>
    </div>
  );
};
