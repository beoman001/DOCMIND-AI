import React, { useEffect, useState } from 'react';
import { Button } from '../components/common/Button';
import { BatchItem } from '../types';
import { ArrowLeft, FileSpreadsheet, Download, ShieldCheck, AlertCircle } from 'lucide-react';
import api from '../services/api';

interface ExportsPageProps {
  onBack: () => void;
}

export const ExportsPage: React.FC<ExportsPageProps> = ({ onBack }) => {
  const [batches, setBatches] = useState<BatchItem[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string>('');
  const [exportError, setExportError] = useState<string | null>(null);
  const [downloadingFormat, setDownloadingFormat] = useState<'csv' | 'xlsx' | null>(null);

  useEffect(() => {
    api.get('/teacher/batches')
      .then(res => {
        setBatches(res.data);
        if (res.data.length > 0) setSelectedBatchId(res.data[0].id);
      })
      .catch(err => {
        setExportError(err.response?.data?.detail || 'Failed to load batches.');
      });
  }, []);

  const handleDownload = async (format: 'csv' | 'xlsx') => {
    if (!selectedBatchId) return;
    setExportError(null);
    setDownloadingFormat(format);
    try {
      const res = await api.get(`/exports/${format}`, {
        params: { batch_id: selectedBatchId },
        responseType: 'blob',
      });
      const blobUrl = URL.createObjectURL(res.data);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `ETLAB_Export_${selectedBatchId.slice(0, 8)}.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (err: any) {
      let msg = `Failed to download ${format.toUpperCase()} export.`;
      if (err.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          const parsed = JSON.parse(text);
          if (parsed?.detail) msg = parsed.detail;
        } catch {
          // keep fallback message
        }
      } else if (err.response?.data?.detail) {
        msg = err.response.data.detail;
      }
      setExportError(msg);
    } finally {
      setDownloadingFormat(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
        </Button>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-emerald-600" /> ETLAB Bulk Import Exporter
        </h1>
      </div>

      {/* Safety Gate Banner (Section 31 & Section 54) */}
      <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-900 dark:text-emerald-300 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        <div>
          <strong className="font-bold text-sm block">Strict Human Gate Enforcement</strong>
          <p className="mt-1 leading-relaxed">
            Only students with status <span className="font-bold underline">VERIFIED + APPROVED</span> by teacher authority enter the final ETLAB export file. Unverified AI extractions are strictly excluded.
          </p>
        </div>
      </div>

      {exportError && (
        <div className="p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-700 dark:text-red-300 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
          <div>
            <strong className="font-bold block">Export Blocked</strong>
            <span>{exportError}</span>
          </div>
        </div>
      )}

      {/* Export Controls Card */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-6">
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">Select Target Batch</label>
          <select
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            className="w-full px-4 py-2.5 text-sm font-semibold border rounded-lg dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
          >
            {batches.map((b) => (
              <option key={b.id} value={b.id}>{b.name} ({b.academic_year}) — {b.student_count} Students</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="p-4 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3">
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">ETLAB CSV Bulk Export</h3>
            <p className="text-xs text-slate-500">Standard flat table CSV file with UTF-8 encoding for ETLAB system import.</p>
            <Button
              className="w-full"
              onClick={() => handleDownload('csv')}
              isLoading={downloadingFormat === 'csv'}
              disabled={!selectedBatchId || downloadingFormat !== null}
            >
              <Download className="w-4 h-4 mr-2" /> Download ETLAB .CSV
            </Button>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3">
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">ETLAB Excel (.XLSX) Export</h3>
            <p className="text-xs text-slate-500">Formatted Excel workbook sheet ready for administrative records.</p>
            <Button
              variant="secondary"
              className="w-full"
              onClick={() => handleDownload('xlsx')}
              isLoading={downloadingFormat === 'xlsx'}
              disabled={!selectedBatchId || downloadingFormat !== null}
            >
              <Download className="w-4 h-4 mr-2" /> Download ETLAB .XLSX
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
