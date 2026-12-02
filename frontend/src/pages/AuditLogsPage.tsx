import React, { useEffect, useState } from 'react';
import { Button } from '../components/common/Button';
import { AuditLogItem } from '../types';
import { ArrowLeft, History, User, ShieldCheck, FileText, ArrowRight } from 'lucide-react';
import api from '../services/api';

interface AuditLogsPageProps {
  onBack: () => void;
}

export const AuditLogsPage: React.FC<AuditLogsPageProps> = ({ onBack }) => {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [actionFilter, setActionFilter] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const params: any = {};
    if (actionFilter) params.action = actionFilter;
    api.get('/audit/logs', { params })
      .then(res => {
        setLogs(res.data);
      })
      .catch(err => {
        setError(err.response?.data?.detail || 'Failed to load audit logs.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [actionFilter]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
        </Button>
        <div className="flex items-center gap-3">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="px-3 py-1.5 text-xs font-semibold border rounded-lg dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
          >
            <option value="">All Actions</option>
            <option value="DOCUMENT_UPLOADED">DOCUMENT_UPLOADED</option>
            <option value="DOCUMENT_REPLACED">DOCUMENT_REPLACED</option>
            <option value="EXTRACTION_COMPLETED">EXTRACTION_COMPLETED</option>
            <option value="STUDENT_EDITED_FIELD">STUDENT_EDITED_FIELD</option>
            <option value="TEACHER_EDITED_FIELD">TEACHER_EDITED_FIELD</option>
            <option value="PROFILE_SUBMITTED">PROFILE_SUBMITTED</option>
            <option value="REVISION_REQUESTED">REVISION_REQUESTED</option>
            <option value="STUDENT_APPROVED">STUDENT_APPROVED</option>
            <option value="ETLAB_EXPORT_CREATED">ETLAB_EXPORT_CREATED</option>
          </select>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <History className="w-5 h-5 text-purple-600" /> Immutable System Audit Trail
          </h1>
        </div>
      </div>

      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm">
        {loading ? (
          <p className="text-center text-xs text-slate-500 py-8">Loading immutable audit trail...</p>
        ) : error ? (
          <p className="text-center text-xs text-red-600 dark:text-red-400 py-8">{error}</p>
        ) : logs.length === 0 ? (
          <p className="text-center text-xs text-slate-500 py-8">No audit logs recorded yet.</p>
        ) : (
          <div className="relative border-l-2 border-slate-200 dark:border-slate-800 ml-4 space-y-6">
            {logs.map((log) => (
              <div key={log.id} className="relative pl-6">
                {/* Dot */}
                <div className="absolute -left-[9px] top-1.5 w-4 h-4 rounded-full bg-blue-600 border-2 border-white dark:border-[#111827]" />
                
                <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl text-xs space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-blue-600" /> {log.actor} ({log.actor_role})
                      </span>
                      <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 text-[10px] font-bold">
                        {log.action}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {new Date(log.timestamp).toLocaleString()}
                    </span>
                  </div>

                  {log.field && (
                    <div className="text-slate-700 dark:text-slate-300 font-medium">
                      Field Changed: <code className="bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 rounded">{log.field}</code>
                    </div>
                  )}

                  {(log.old_value || log.new_value) && (
                    <div className="flex items-center gap-2 font-mono text-[11px] bg-white dark:bg-slate-950 p-2 rounded border border-slate-200 dark:border-slate-800">
                      <span className="text-red-500 line-through">{log.old_value || 'None'}</span>
                      <ArrowRight className="w-3 h-3 text-slate-400" />
                      <span className="text-emerald-600 font-bold">{log.new_value || 'None'}</span>
                    </div>
                  )}

                  {log.reason && (
                    <p className="text-slate-500 italic">Reason: "{log.reason}"</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
