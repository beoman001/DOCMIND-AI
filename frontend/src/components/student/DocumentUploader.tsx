import React, { useEffect, useState } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { UploadCloud, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import api from '../../services/api';
import { ChecklistItem } from '../../types';

interface DocumentUploaderProps {
  isOpen: boolean;
  onClose: () => void;
  item: ChecklistItem | null;
  onSuccess: () => void;
}

export const DocumentUploader: React.FC<DocumentUploaderProps> = ({
  isOpen,
  onClose,
  item,
  onSuccess,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [processingStage, setProcessingStage] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setFile(null);
    setIsDragging(false);
    setErrorMsg(null);
    setIsUploading(false);
    setProcessingStage('');
  }, [isOpen, item?.document_type]);

  if (!item) return null;

  const selectFile = (selected: File) => {
    if (selected.size > 5 * 1024 * 1024) {
      setFile(null);
      setErrorMsg("File size exceeds 5MB limit. Please choose a smaller file.");
      return false;
    }
    setFile(selected);
    setErrorMsg(null);
    return true;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      if (!selectFile(e.target.files[0])) {
        e.target.value = '';
      }
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      selectFile(e.dataTransfer.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setIsUploading(true);
    setErrorMsg(null);

    setProcessingStage('Checking image quality & file format...');
    await new Promise(r => setTimeout(r, 400));

    setProcessingStage('Reading document & extracting fields...');
    await new Promise(r => setTimeout(r, 500));

    setProcessingStage('Validating canonical profile schema & confidence scores...');

    try {
      const formData = new FormData();
      formData.append('document_type', item.document_type);
      formData.append('file', file);

      const res = await api.post('/student/documents', formData);

      if (res.data.quality_status === 'FAILED') {
        setErrorMsg(res.data.message);
        setIsUploading(false);
        onSuccess();
      } else {
        setIsUploading(false);
        setFile(null);
        onSuccess();
        onClose();
      }
    } catch (err: any) {
      setIsUploading(false);
      setErrorMsg(err.response?.data?.detail || "Something went wrong while processing this document. Please try again.");
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Upload ${item.display_name}`}>
      <div className="space-y-4">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors ${
            isDragging
              ? 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/30'
              : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50'
          }`}
        >
          <UploadCloud className="w-10 h-10 text-blue-600 dark:text-blue-400 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Drag & drop file or <label className="text-blue-600 cursor-pointer hover:underline">browse<input type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png" onChange={handleFileChange} /></label>
          </p>
          <p className="text-xs text-slate-500 mt-1">Supported: PDF, JPG, PNG (Max 5MB)</p>
          {file && (
            <div className="mt-3 p-2 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-xs font-semibold rounded flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-blue-600" /> {file.name} ({Math.round(file.size / 1024)} KB)
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <div>
              <strong className="font-semibold block">Action Required</strong>
              <span>{errorMsg}</span>
            </div>
          </div>
        )}

        {isUploading && (
          <div className="p-4 bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-200 dark:border-cyan-800 rounded-lg text-xs text-cyan-800 dark:text-cyan-200 space-y-2">
            <div className="flex items-center gap-2 font-semibold">
              <Loader2 className="w-4 h-4 animate-spin text-cyan-600" />
              <span>{processingStage}</span>
            </div>
            <div className="w-full bg-cyan-200 dark:bg-cyan-900 h-1.5 rounded-full overflow-hidden">
              <div className="bg-cyan-600 h-full animate-pulse w-3/4 rounded-full" />
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose} disabled={isUploading}>
            Cancel
          </Button>
          <Button onClick={handleUpload} isLoading={isUploading} disabled={!file}>
            Process Document
          </Button>
        </div>
      </div>
    </Modal>
  );
};
