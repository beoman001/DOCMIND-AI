import React, { useState } from 'react';
import { Button } from '../common/Button';
import { CheckCircle2, ArrowRight, ArrowLeft } from 'lucide-react';
import api from '../../services/api';

interface SupplementaryIntakeFormProps {
  onComplete: () => void;
}

export const SupplementaryIntakeForm: React.FC<SupplementaryIntakeFormProps> = ({ onComplete }) => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    house_name: 'Green Valley Villa',
    post_office: 'Kottayam Head Post Office',
    district: 'Kottayam',
    state: 'Kerala',
    nationality: 'Indian',
    religion: 'Christian',
    blood_group: 'O+',
    father_name: 'Binesh Joseph',
    mother_name: 'Mary Binesh',
    parent_phone: '+919876543200',
    guardian_name: 'Binesh Joseph',
    emergency_contact: '+919876543200',
    religion_category: 'SEBC',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleNext = async () => {
    if (step < 5) {
      setStep(step + 1);
    } else {
      // Save all fields to student profile
      for (const [key, val] of Object.entries(formData)) {
        await api.patch('/student/profile', {
          field_name: key,
          proposed_value: val,
          reason: 'Supplementary Intake Form Submission',
        });
      }
      onComplete();
    }
  };

  return (
    <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-6">
      {/* Stepper Header */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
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

      {/* Step Contents */}
      {step === 1 && (
        <div className="space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Step 1: Address Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">House Name / Door No.</label>
              <input name="house_name" value={formData.house_name} onChange={handleChange} className="w-full px-3 py-2 text-sm border rounded-lg dark:bg-slate-900 border-slate-300 dark:border-slate-700" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Post Office</label>
              <input name="post_office" value={formData.post_office} onChange={handleChange} className="w-full px-3 py-2 text-sm border rounded-lg dark:bg-slate-900 border-slate-300 dark:border-slate-700" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">District</label>
              <input name="district" value={formData.district} onChange={handleChange} className="w-full px-3 py-2 text-sm border rounded-lg dark:bg-slate-900 border-slate-300 dark:border-slate-700" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">State</label>
              <input name="state" value={formData.state} onChange={handleChange} className="w-full px-3 py-2 text-sm border rounded-lg dark:bg-slate-900 border-slate-300 dark:border-slate-700" />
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
              <input name="nationality" value={formData.nationality} onChange={handleChange} className="w-full px-3 py-2 text-sm border rounded-lg dark:bg-slate-900 border-slate-300 dark:border-slate-700" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Blood Group</label>
              <select name="blood_group" value={formData.blood_group} onChange={handleChange} className="w-full px-3 py-2 text-sm border rounded-lg dark:bg-slate-900 border-slate-300 dark:border-slate-700">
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
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Step 3: Parent Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Father's Full Name</label>
              <input name="father_name" value={formData.father_name} onChange={handleChange} className="w-full px-3 py-2 text-sm border rounded-lg dark:bg-slate-900 border-slate-300 dark:border-slate-700" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Mother's Full Name</label>
              <input name="mother_name" value={formData.mother_name} onChange={handleChange} className="w-full px-3 py-2 text-sm border rounded-lg dark:bg-slate-900 border-slate-300 dark:border-slate-700" />
            </div>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Step 4: Emergency Contact</h3>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Emergency Contact Number</label>
            <input name="emergency_contact" value={formData.emergency_contact} onChange={handleChange} className="w-full px-3 py-2 text-sm border rounded-lg dark:bg-slate-900 border-slate-300 dark:border-slate-700" />
          </div>
        </div>
      )}

      {step === 5 && (
        <div className="space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Step 5: Review Summary</h3>
          <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-lg text-xs space-y-2">
            {Object.entries(formData).map(([k, v]) => (
              <div key={k} className="flex justify-between border-b border-slate-200 dark:border-slate-800 pb-1">
                <span className="font-medium text-slate-600 dark:text-slate-400 uppercase">{k.replace('_', ' ')}:</span>
                <span className="font-semibold text-slate-900 dark:text-white">{v}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Buttons */}
      <div className="flex justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
        <Button variant="outline" disabled={step === 1} onClick={() => setStep(step - 1)}>
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Previous
        </Button>
        <Button onClick={handleNext}>
          {step === 5 ? 'Submit & Save Intake Form' : 'Next Step'} <ArrowRight className="w-4 h-4 ml-1.5" />
        </Button>
      </div>
    </div>
  );
};
