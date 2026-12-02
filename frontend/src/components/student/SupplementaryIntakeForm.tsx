import React, { useEffect, useState } from 'react';
import { Button } from '../common/Button';
import { ArrowRight, ArrowLeft, AlertCircle } from 'lucide-react';
import { ProfileField } from '../../types';
import api from '../../services/api';

interface SupplementaryIntakeFormProps {
  existingFields: ProfileField[];
  disabled?: boolean;
  onComplete: () => void;
}

const FIELD_LABELS: Record<string, string> = {
  house_name: 'House Name / Door No.',
  post_office: 'Post Office',
  district: 'District',
  state: 'State',
  nationality: 'Nationality',
  religion: 'Religion',
  religion_category: 'Reservation Category',
  blood_group: 'Blood Group',
  father_name: "Father's Full Name",
  mother_name: "Mother's Full Name",
  parent_phone: 'Parent Phone Number',
  guardian_name: 'Guardian Name',
  emergency_contact: 'Emergency Contact Number',
};

const DEFAULT_FORM_DATA = {
  house_name: '',
  post_office: '',
  district: '',
  state: 'Kerala',
  nationality: 'Indian',
  religion: '',
  religion_category: '',
  blood_group: 'O+',
  father_name: '',
  mother_name: '',
  parent_phone: '',
  guardian_name: '',
  emergency_contact: '',
};

export const SupplementaryIntakeForm: React.FC<SupplementaryIntakeFormProps> = ({
  existingFields,
  disabled = false,
  onComplete,
}) => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<Record<string, string>>(DEFAULT_FORM_DATA);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    const fieldMap: Record<string, string> = { ...DEFAULT_FORM_DATA };
    for (const f of existingFields) {
      if (f.field_name in fieldMap && f.value && f.value !== 'NOT_FOUND') {
        fieldMap[f.field_name] = f.value;
      }
    }
    setFormData(fieldMap);
  }, [existingFields]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleNext = async () => {
    setSaveError(null);
    if (step < 5) {
      setStep(step + 1);
      return;
    }

    setIsSaving(true);
    try {
      const nonEmptyFields: Record<string, string> = {};
      for (const [key, val] of Object.entries(formData)) {
        if (val.trim() !== '') {
          nonEmptyFields[key] = val.trim();
        }
      }
      await api.post('/student/intake', { fields: nonEmptyFields });
      onComplete();
    } catch (err: any) {
      setSaveError(err.response?.data?.detail || 'Failed to save intake details. Please check your entries.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-6">
      {/* Stepper Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
        {[
          '1. Address',
          '2. Personal',
          '3. Parents',
          '4. Emergency',
          '5. Review',
        ].map((title, idx) => (
          <div
            key={title}
            className={`text-xs font-semibold px-3 py-1.5 rounded-full ${
              step === idx + 1
                ? 'bg-blue-600 text-white'
                : step > idx + 1
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            {title}
          </div>
        ))}
      </div>

      {disabled && (
        <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg text-xs text-amber-800 dark:text-amber-300 font-medium">
          Your profile is currently locked ({'under review / approved'}). Supplementary intake editing is disabled.
        </div>
      )}

      {saveError && (
        <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{saveError}</span>
        </div>
      )}

      {/* Step Contents */}
      {step === 1 && (
        <div className="space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Step 1: Address Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">House Name / Door No.</label>
              <input name="house_name" value={formData.house_name} onChange={handleChange} disabled={disabled} placeholder="e.g. Green Valley Villa" className="w-full px-3 py-2 text-sm border rounded-lg dark:bg-slate-900 border-slate-300 dark:border-slate-700" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Post Office</label>
              <input name="post_office" value={formData.post_office} onChange={handleChange} disabled={disabled} placeholder="e.g. Kottayam Head Post Office" className="w-full px-3 py-2 text-sm border rounded-lg dark:bg-slate-900 border-slate-300 dark:border-slate-700" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">District</label>
              <input name="district" value={formData.district} onChange={handleChange} disabled={disabled} placeholder="e.g. Kottayam" className="w-full px-3 py-2 text-sm border rounded-lg dark:bg-slate-900 border-slate-300 dark:border-slate-700" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">State</label>
              <input name="state" value={formData.state} onChange={handleChange} disabled={disabled} placeholder="e.g. Kerala" className="w-full px-3 py-2 text-sm border rounded-lg dark:bg-slate-900 border-slate-300 dark:border-slate-700" />
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Step 2: Additional Personal Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Nationality</label>
              <input name="nationality" value={formData.nationality} onChange={handleChange} disabled={disabled} className="w-full px-3 py-2 text-sm border rounded-lg dark:bg-slate-900 border-slate-300 dark:border-slate-700" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Blood Group</label>
              <select name="blood_group" value={formData.blood_group} onChange={handleChange} disabled={disabled} className="w-full px-3 py-2 text-sm border rounded-lg dark:bg-slate-900 border-slate-300 dark:border-slate-700">
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Religion</label>
              <input name="religion" value={formData.religion} onChange={handleChange} disabled={disabled} placeholder="e.g. Christian / Hindu / Muslim" className="w-full px-3 py-2 text-sm border rounded-lg dark:bg-slate-900 border-slate-300 dark:border-slate-700" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Reservation Category</label>
              <input name="religion_category" value={formData.religion_category} onChange={handleChange} disabled={disabled} placeholder="e.g. General / SEBC / OEC / SC / ST" className="w-full px-3 py-2 text-sm border rounded-lg dark:bg-slate-900 border-slate-300 dark:border-slate-700" />
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Step 3: Parent & Guardian Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Father's Full Name</label>
              <input name="father_name" value={formData.father_name} onChange={handleChange} disabled={disabled} className="w-full px-3 py-2 text-sm border rounded-lg dark:bg-slate-900 border-slate-300 dark:border-slate-700" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Mother's Full Name</label>
              <input name="mother_name" value={formData.mother_name} onChange={handleChange} disabled={disabled} className="w-full px-3 py-2 text-sm border rounded-lg dark:bg-slate-900 border-slate-300 dark:border-slate-700" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Parent Phone Number</label>
              <input name="parent_phone" value={formData.parent_phone} onChange={handleChange} disabled={disabled} placeholder="+919876543200" className="w-full px-3 py-2 text-sm border rounded-lg dark:bg-slate-900 border-slate-300 dark:border-slate-700" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Guardian Name</label>
              <input name="guardian_name" value={formData.guardian_name} onChange={handleChange} disabled={disabled} className="w-full px-3 py-2 text-sm border rounded-lg dark:bg-slate-900 border-slate-300 dark:border-slate-700" />
            </div>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Step 4: Emergency Contact</h3>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Emergency Contact Number</label>
            <input name="emergency_contact" value={formData.emergency_contact} onChange={handleChange} disabled={disabled} placeholder="+919876543200" className="w-full px-3 py-2 text-sm border rounded-lg dark:bg-slate-900 border-slate-300 dark:border-slate-700" />
          </div>
        </div>
      )}

      {step === 5 && (
        <div className="space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Step 5: Review Summary</h3>
          <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-lg text-xs space-y-2">
            {Object.entries(formData).map(([k, v]) => (
              <div key={k} className="flex justify-between border-b border-slate-200 dark:border-slate-800 pb-1">
                <span className="font-medium text-slate-600 dark:text-slate-400">{FIELD_LABELS[k] || k.replace(/_/g, ' ')}:</span>
                <span className="font-semibold text-slate-900 dark:text-white">{v || <span className="text-slate-400 italic">Not provided</span>}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Buttons */}
      <div className="flex justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
        <Button variant="outline" disabled={step === 1 || isSaving} onClick={() => setStep(step - 1)}>
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Previous
        </Button>
        <Button onClick={handleNext} isLoading={isSaving} disabled={step === 5 && disabled}>
          {step === 5 ? 'Submit & Save Intake Form' : 'Next Step'} <ArrowRight className="w-4 h-4 ml-1.5" />
        </Button>
      </div>
    </div>
  );
};
