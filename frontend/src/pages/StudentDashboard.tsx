import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { StudentProfileOverview, ChecklistItem, ProfileField } from '../types';
import { DocumentChecklist } from '../components/student/DocumentChecklist';
import { DocumentUploader } from '../components/student/DocumentUploader';
import { SupplementaryIntakeForm } from '../components/student/SupplementaryIntakeForm';
import { ProgressBar } from '../components/common/ProgressBar';
import { StatusBadge } from '../components/common/StatusBadge';
import { Button } from '../components/common/Button';
import { ConfidenceIndicator } from '../components/common/ConfidenceIndicator';
import { ShieldCheck, LogOut, Sun, Moon, Send, AlertTriangle, AlertCircle, RefreshCw, Edit2, Check, X } from 'lucide-react';
import api from '../services/api';

export const StudentDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [profile, setProfile] = useState<StudentProfileOverview | null>(null);
  const [fields, setFields] = useState<ProfileField[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'checklist' | 'intake' | 'review'>('checklist');
  const [selectedUploadItem, setSelectedUploadItem] = useState<ChecklistItem | null>(null);
  const [isSubmitLoading, setIsSubmitLoading] = useState(false);
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  const [editError, setEditError] = useState<string | null>(null);

  const fetchProfileData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/student/me');
      setProfile(res.data);
      const fieldsRes = await api.get('/student/profile');
      setFields(fieldsRes.data);
    } catch (err: any) {
      console.error("Failed to load student profile", err);
      if (err.response?.status === 401 || err.response?.status === 403) {
        logout();
        return;
      }
      setError(err.response?.data?.detail || "Could not load student profile. Please verify your connection.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfileData();
  }, []);

  const handleSubmitProfile = async () => {
    setIsSubmitLoading(true);
    setEditError(null);
    try {
      await api.post('/student/submit');
      fetchProfileData();
    } catch (err: any) {
      setEditError(err.response?.data?.detail || "Failed to submit profile.");
    } finally {
      setIsSubmitLoading(false);
    }
  };

  const handleSaveFieldEdit = async (field: ProfileField) => {
    setEditError(null);
    try {
      await api.patch('/student/profile', {
        field_id: field.id,
        field_name: field.field_name,
        proposed_value: editValue,
        reason: 'Student proposed correction during profile review',
      });
      setEditingFieldId(null);
      fetchProfileData();
    } catch (err: any) {
      setEditError(err.response?.data?.detail || "Failed to save field correction.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] flex items-center justify-center p-6 text-slate-500">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-semibold">Loading Student Verification Portal...</p>
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] flex items-center justify-center p-6">
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 rounded-2xl max-w-md w-full text-center space-y-4 shadow-lg">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Portal Connection Issue</h2>
          <p className="text-xs text-slate-500">{error || "Unable to retrieve student record."}</p>
          <div className="flex justify-center gap-3 pt-2">
            <Button variant="outline" size="sm" onClick={fetchProfileData}>
              <RefreshCw className="w-4 h-4 mr-1.5" /> Try Again
            </Button>
            <Button size="sm" onClick={logout}>
              <LogOut className="w-4 h-4 mr-1.5" /> Return to Login
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] pb-12">
      {/* Top Navbar */}
      <nav className="bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800 sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-600 rounded-lg text-white">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-sm text-slate-900 dark:text-white leading-tight">DocMind AI</h1>
              <p className="text-[10px] text-slate-500">Student Verification Portal</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="p-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 rounded-lg"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <Button size="sm" variant="ghost" onClick={logout}>
              <LogOut className="w-4 h-4 mr-1" /> Sign Out
            </Button>
          </div>
        </div>
      </nav>

      {/* Main Student Container */}
      <main className="max-w-4xl mx-auto px-4 pt-6 space-y-6">
        {/* Welcome Header Card */}
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Student Dashboard</span>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">Welcome, {profile.name}</h2>
              <p className="text-xs text-slate-500 mt-0.5">Batch: {profile.batch_name} | Phone: {profile.phone_number}</p>
            </div>
            <StatusBadge status={profile.status} />
          </div>

          {/* Profile completion breakdown */}
          <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl space-y-3 border border-slate-100 dark:border-slate-800">
            <ProgressBar percentage={profile.profile_completion_percentage} label="Total Profile Completion" />
            <div className="grid grid-cols-3 gap-2 text-center pt-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <div className="p-2 bg-white dark:bg-slate-950 rounded border border-slate-200 dark:border-slate-800">
                <span className="block font-bold text-slate-900 dark:text-white">{profile.documents_uploaded_count} / {profile.total_required_documents_count}</span>
                <span className="text-[10px] text-slate-500">Documents</span>
              </div>
              <div className="p-2 bg-white dark:bg-slate-950 rounded border border-slate-200 dark:border-slate-800">
                <span className="block font-bold text-slate-900 dark:text-white">{profile.fields_filled_count} / {profile.total_fields_count}</span>
                <span className="text-[10px] text-slate-500">Fields Extracted</span>
              </div>
              <div className="p-2 bg-white dark:bg-slate-950 rounded border border-slate-200 dark:border-slate-800">
                <span className="block font-bold text-emerald-600 dark:text-emerald-400">{profile.fields_verified_count} / {profile.total_fields_count}</span>
                <span className="text-[10px] text-slate-500">Teacher Verified</span>
              </div>
            </div>
          </div>

          {/* Teacher Revision Banner */}
          {profile.status === 'REVISIONS_REQUESTED' && (
            <div className="p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-800 dark:text-red-300 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <strong className="font-bold block text-sm">Teacher Requested Revision</strong>
                <p className="mt-1">{profile.revision_reason || "Please review and re-upload requested document copies."}</p>
              </div>
            </div>
          )}
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 dark:border-slate-800">
          <button
            onClick={() => setActiveTab('checklist')}
            className={`px-4 py-3 text-xs font-bold border-b-2 transition-colors ${
              activeTab === 'checklist'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            1. Document Checklist ({profile.documents_uploaded_count}/{profile.total_required_documents_count})
          </button>
          <button
            onClick={() => setActiveTab('intake')}
            className={`px-4 py-3 text-xs font-bold border-b-2 transition-colors ${
              activeTab === 'intake'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            2. Supplementary Intake Form
          </button>
          <button
            onClick={() => setActiveTab('review')}
            className={`px-4 py-3 text-xs font-bold border-b-2 transition-colors ${
              activeTab === 'review'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            3. Review Extracted Profile ({fields.length})
          </button>
        </div>

        {/* Tab Content */}
        {(() => {
          const isLocked = ['UNDER_REVIEW', 'APPROVED', 'ETLAB_EXPORTED'].includes(profile.status);
          return (
            <>
              {activeTab === 'checklist' && (
                <DocumentChecklist
                  checklist={profile.checklist}
                  disabled={isLocked}
                  onUploadClick={(item) => setSelectedUploadItem(item)}
                />
              )}

              {activeTab === 'intake' && (
                <SupplementaryIntakeForm
                  existingFields={fields}
                  disabled={isLocked}
                  onComplete={() => {
                    fetchProfileData();
                    setActiveTab('review');
                  }}
                />
              )}

              {activeTab === 'review' && (
                <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-4">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">Extracted Student Profile Summary</h2>
                  <p className="text-xs text-slate-500">Review your extracted data. You can propose updates for editable, low-confidence, or conflicting fields before final teacher approval.</p>

                  {editError && (
                    <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300 font-medium">
                      {editError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[450px] overflow-y-auto pr-1">
                    {fields.map((f) => {
                      const canEdit = !isLocked && (f.editable_by_student || f.confidence_score < 0.90 || f.has_validation_conflict);
                      return (
                        <div
                          key={f.id}
                          className={`p-3 rounded-lg text-xs space-y-1.5 border ${
                            f.has_validation_conflict
                              ? 'bg-amber-50/70 border-amber-300 dark:bg-amber-950/30 dark:border-amber-800'
                              : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          <div className="flex justify-between items-center gap-2">
                            <span className="font-bold text-slate-900 dark:text-white">{f.display_name}</span>
                            <div className="flex items-center gap-1.5">
                              <ConfidenceIndicator score={f.confidence_score} />
                              {canEdit && editingFieldId !== f.id && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingFieldId(f.id);
                                    setEditValue(f.value || '');
                                  }}
                                  className="p-1 text-slate-500 hover:text-blue-600 dark:hover:text-blue-400"
                                  title="Propose Correction"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          {editingFieldId === f.id ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                className="flex-1 px-2 py-1.5 text-xs font-mono border border-blue-500 rounded bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveFieldEdit(f)}
                                className="p-1.5 bg-emerald-600 text-white rounded hover:bg-emerald-700"
                                title="Save"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingFieldId(null)}
                                className="p-1.5 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded"
                                title="Cancel"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="font-mono bg-white dark:bg-slate-950 p-2 rounded border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200">
                              {f.value || <span className="text-slate-400 italic">NOT_FOUND</span>}
                            </div>
                          )}

                          {f.has_validation_conflict && f.validation_error_message && (
                            <div className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                              <span>{f.validation_error_message}</span>
                            </div>
                          )}

                          <div className="flex justify-between text-[10px] text-slate-400">
                            <span>Source: {f.source_document_type || 'Intake'}</span>
                            <span>{f.is_verified ? 'Verified' : 'Pending Verification'}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Submission Action */}
                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end">
                    <Button
                      onClick={handleSubmitProfile}
                      isLoading={isSubmitLoading}
                      disabled={isLocked}
                    >
                      <Send className="w-4 h-4 mr-1.5" /> Submit Profile to Teacher
                    </Button>
                  </div>
                </div>
              )}
            </>
          );
        })()}
      </main>

      {/* Upload Modal */}
      <DocumentUploader
        isOpen={selectedUploadItem !== null}
        onClose={() => setSelectedUploadItem(null)}
        item={selectedUploadItem}
        onSuccess={fetchProfileData}
      />
    </div>
  );
};
