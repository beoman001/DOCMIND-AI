import React, { useEffect, useState } from 'react';
import { ProfileField, DocumentReviewItem } from '../../types';
import { ConfidenceIndicator } from '../common/ConfidenceIndicator';
import { StatusBadge } from '../common/StatusBadge';
import { Button } from '../common/Button';
import { Check, Edit2, AlertTriangle, FileText, ShieldCheck, X, CheckCircle2 } from 'lucide-react';
import { Modal } from '../common/Modal';
import api, { resolveApiUrl } from '../../services/api';

interface SplitScreenReviewProps {
  student: { id: string; name: string; phone_number: string; status: string; batch_name: string; revision_reason?: string };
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

  useEffect(() => {
    if (documents.length === 0) {
      setSelectedDoc(null);
      return;
    }
    const matching = selectedDoc ? documents.find(d => d.id === selectedDoc.id) : null;
    setSelectedDoc(matching || documents[0]);
  }, [documents]);

  const isPdfDocument = (doc: DocumentReviewItem) =>
    doc.mime_type === 'application/pdf' || doc.original_filename.toLowerCase().endsWith('.pdf');

  const handleSaveField = async (fieldId: string) => {
    setActionError(null);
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

  const handleVerifyField = async (field: ProfileField) => {
    setActionError(null);
    try {
      await api.patch(`/teacher/profile-fields/${field.id}`, {
        field_name: field.field_name,
        value: field.value || '',
        is_verified: true,
      });
      onRefresh();
    } catch (err: any) {
      setActionError(err.response?.data?.detail || "Failed to verify field.");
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
    if (!revisionReason.trim()) {
      setActionError("Please enter a reason before sending a revision request.");
      return;
    }
    setActionError(null);
    try {
      await api.post(`/teacher/students/${student.id}/request-revision`, {
        reason: revisionReason.trim(),
      });
      setRevisionReason('');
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
          <Button onClick={handleApprove} disabled={['APPROVED', 'ETLAB_EXPORTED'].includes(student.status)}>
            <ShieldCheck className="w-4 h-4 mr-1.5" /> Approve Student Profile
          </Button>
        </div>
      </div>

      {student.status === 'REVISIONS_REQUESTED' && student.revision_reason && (
        <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg text-xs text-amber-800 dark:text-amber-300">
          <strong>Pending Revision Note: </strong>{student.revision_reason}
        </div>
      )}

      {actionError && (
        <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300">
          <strong>Action Blocked: </strong>{actionError}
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
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                  selectedDoc?.id === d.id
                    ? 'bg-blue-50 border-blue-600 text-blue-700 dark:bg-blue-950 dark:border-blue-500 dark:text-blue-200'
                    : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-400'
                }`}
              >
                <span>{d.document_type.replace('_', ' ')}</span>
                <span className="text-[10px] opacity-70">v{d.version}</span>
                {d.quality_status === 'FAILED' && (
                  <span className="text-[10px] px-1 rounded bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300">FAIL</span>
                )}
              </button>
            ))}
          </div>

          {/* Preview Container */}
          <div className="flex-1 bg-slate-900 rounded-lg border border-slate-800 flex items-center justify-center p-2 min-h-[400px]">
            {selectedDoc ? (
              isPdfDocument(selectedDoc) ? (
                <iframe src={resolveApiUrl(selectedDoc.signed_url)} className="w-full h-full min-h-[500px] rounded" title="Document Preview" />
              ) : (
                <img src={resolveApiUrl(selectedDoc.signed_url)} alt="Document Preview" className="max-h-[500px] object-contain rounded" />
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
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">{f.display_name}</span>
                      <ConfidenceIndicator score={f.confidence_score} />
                      {f.is_verified && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded">
                          <CheckCircle2 className="w-3 h-3" /> Verified
                        </span>
                      )}
                      {f.edited_by_student && (
                        <span className="text-[10px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-950/60 px-1.5 py-0.5 rounded">
                          Student Edited
                        </span>
                      )}
                      {f.edited_by_teacher && (
                        <span className="text-[10px] font-semibold text-purple-700 dark:text-purple-300 bg-purple-100 dark:bg-purple-950/60 px-1.5 py-0.5 rounded">
                          Teacher Edited
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">Source: {f.source_document_type || 'Intake Form'}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {editingFieldId === f.id ? (
                      <>
                        <button
                          onClick={() => handleSaveField(f.id)}
                          className="px-2 py-1 bg-emerald-600 text-white rounded text-xs font-semibold hover:bg-emerald-700 flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" /> Save
                        </button>
                        <button
                          onClick={() => setEditingFieldId(null)}
                          className="p-1 text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 rounded"
                          title="Cancel Edit"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <>
                        {!f.is_verified && !f.has_validation_conflict && (
                          <button
                            onClick={() => handleVerifyField(f)}
                            className="px-2 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 rounded hover:bg-emerald-50 dark:hover:bg-emerald-950/40 flex items-center gap-1"
                            title="Verify Field Value"
                          >
                            <Check className="w-3 h-3" /> Verify
                          </button>
                        )}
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
                      </>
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
      <Modal
        isOpen={showRevisionModal}
        onClose={() => {
          setShowRevisionModal(false);
          setRevisionReason('');
        }}
        title="Request Student Revision"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-500">State clearly what document or field needs correction by the student.</p>
          <textarea
            rows={3}
            value={revisionReason}
            onChange={(e) => setRevisionReason(e.target.value)}
            placeholder="e.g. Please upload a clearer copy of your Aadhaar certificate."
            className="w-full p-3 text-xs border border-slate-300 dark:border-slate-700 rounded-lg dark:bg-slate-900 text-slate-900 dark:text-white"
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setShowRevisionModal(false);
                setRevisionReason('');
              }}
            >
              Cancel
            </Button>
            <Button variant="danger" onClick={handleRequestRevision}>Send Request</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
