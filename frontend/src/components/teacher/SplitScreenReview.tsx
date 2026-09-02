import React, { useState } from 'react';
import { ProfileField, DocumentReviewItem } from '../../types';
import { ConfidenceIndicator } from '../common/ConfidenceIndicator';
import { StatusBadge } from '../common/StatusBadge';
import { Button } from '../common/Button';
import { Check, Edit2, AlertTriangle, FileText, Send, CheckCircle2, ShieldCheck } from 'lucide-react';
import api from '../../services/api';

interface SplitScreenReviewProps {
  student: { id: string; name: string; phone_number: string; status: string; batch_name: string };
  documents: DocumentReviewItem[];
  fields: ProfileField[];
  onRefresh: () => void;
}

export const SplitScreenReview: React.FC<SplitScreenReviewProps> = ({
  student,
  documents,
  fields,
  onRefresh,
}) => {
  const [selectedDoc, setSelectedDoc] = useState<DocumentReviewItem | null>(documents[0] || null);
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  const [revisionReason, setRevisionReason] = useState('');
  const [showRevisionModal, setShowRevisionModal] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleSaveField = async (fieldId: string) => {
    try {
      await api.patch(`/teacher/profile-fields/${fieldId}`, {
        field_name: fields.find(f => f.id === fieldId)?.field_name,
        value: editValue,
        is_verified: true,
      });
      setEditingFieldId(null);
      onRefresh();
    } catch (err: any) {
      setActionError(err.response?.data?.detail || "Failed to update field.");
    }
  };

  const handleApprove = async () => {
    setActionError(null);
    try {
      await api.post(`/teacher/students/${student.id}/approve`);
      onRefresh();
    } catch (err: any) {
      setActionError(err.response?.data?.detail || "Could not approve student profile.");
    }
  };

  const handleRequestRevision = async () => {
    if (!revisionReason) return;
    try {
      await api.post(`/teacher/students/${student.id}/request-revision`, {
        reason: revisionReason,
      });
      setShowRevisionModal(false);
      onRefresh();
    } catch (err: any) {
      setActionError(err.response?.data?.detail || "Failed to submit revision request.");
    }
  };

  return (
    <div className="space-y-4">
      {/* Action Header */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span>{student.name}</span>
            <StatusBadge status={student.status} />
          </h2>
          <p className="text-xs text-slate-500 mt-1">Batch: {student.batch_name} | Phone: {student.phone_number}</p>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => setShowRevisionModal(true)}>
            <AlertTriangle className="w-4 h-4 mr-1.5 text-amber-600" /> Request Revision
          </Button>
          <Button onClick={handleApprove} disabled={student.status === 'APPROVED'}>
            <ShieldCheck className="w-4 h-4 mr-1.5" /> Approve Student Profile
          </Button>
        </div>
      </div>

      {actionError && (
        <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300">
          <strong>Approval Blocked: </strong>{actionError}
        </div>
      )}

      {/* Split Screen Grid (Section 23) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[600px]">
        {/* LEFT: Original Document Preview */}
        <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-col">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3 flex items-center justify-between">
            <span>Original Document Preview</span>
            <span className="text-xs text-slate-500">{documents.length} Uploaded</span>
          </h3>

          {/* Doc Tabs */}
          <div className="flex gap-2 mb-3 overflow-x-auto pb-2">
            {documents.map((d) => (
              <button
                key={d.id}
                onClick={() => setSelectedDoc(d)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap transition-colors ${
                  selectedDoc?.id === d.id
                    ? 'bg-blue-50 border-blue-600 text-blue-700 dark:bg-blue-950 dark:border-blue-500 dark:text-blue-200'
                    : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-400'
                }`}
              >
                {d.document_type.replace('_', ' ')}
              </button>
            ))}
          </div>

          {/* Preview Container */}
          <div className="flex-1 bg-slate-900 rounded-lg border border-slate-800 flex items-center justify-center p-2 min-h-[400px]">
            {selectedDoc ? (
              selectedDoc.signed_url.endsWith('.pdf') ? (
                <iframe src={selectedDoc.signed_url} className="w-full h-full min-h-[500px] rounded" title="Document Preview" />
              ) : (
                <img src={selectedDoc.signed_url} alt="Document Preview" className="max-h-[500px] object-contain rounded" />
              )
            ) : (
              <div className="text-center text-slate-500 text-xs">
                <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                Select a document above to view original image
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Extracted Canonical 52-Fields List (Section 23) */}
        <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-col">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
            Extracted Fields & Verification (Provenance Tracked)
          </h3>

          <div className="flex-1 overflow-y-auto space-y-3 pr-1 max-h-[550px]">
            {fields.map((f) => (
              <div
                key={f.id}
                className={`p-3 rounded-lg border transition-colors ${
                  f.has_validation_conflict
                    ? 'bg-amber-50/70 border-amber-300 dark:bg-amber-950/30 dark:border-amber-800'
                    : 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">{f.display_name}</span>
                      <ConfidenceIndicator score={f.confidence_score} />
                    </div>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">Source: {f.source_document_type || 'Intake Form'}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    {editingFieldId === f.id ? (
                      <button
                        onClick={() => handleSaveField(f.id)}
                        className="px-2 py-1 bg-emerald-600 text-white rounded text-xs font-semibold hover:bg-emerald-700 flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> Save
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setEditingFieldId(f.id);
                          setEditValue(f.value || '');
                        }}
                        className="p-1 text-slate-500 hover:text-blue-600 dark:hover:text-blue-400"
                        title="Edit Field Value"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-2">
                  {editingFieldId === f.id ? (
                    <input
                      type="text"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-blue-500 rounded bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  ) : (
                    <div className="text-xs font-medium text-slate-800 dark:text-slate-200 font-mono bg-white dark:bg-slate-950 p-2 rounded border border-slate-200 dark:border-slate-800">
                      {f.value || <span className="text-slate-400 italic">NOT_FOUND</span>}
                    </div>
                  )}
                </div>

                {f.has_validation_conflict && (
                  <div className="mt-2 text-[11px] text-amber-700 dark:text-amber-300 font-semibold flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                    {f.validation_error_message}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Revision Request Modal */}
      {showRevisionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 max-w-md w-full space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Request Student Revision</h3>
            <p className="text-xs text-slate-500">State clearly what document or field needs correction by the student.</p>
            <textarea
              rows={3}
              value={revisionReason}
              onChange={(e) => setRevisionReason(e.target.value)}
              placeholder="e.g. Please upload a clearer copy of your Aadhaar certificate."
              className="w-full p-3 text-xs border border-slate-300 dark:border-slate-700 rounded-lg dark:bg-slate-900 text-slate-900 dark:text-white"
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowRevisionModal(false)}>Cancel</Button>
              <Button variant="danger" onClick={handleRequestRevision}>Send Request</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
