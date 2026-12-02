import React from 'react';
import { StudentItem } from '../../types';
import { StatusBadge } from '../common/StatusBadge';
import { Button } from '../common/Button';
import { Eye, FileDown } from 'lucide-react';

interface StudentRosterTableProps {
  students: StudentItem[];
  onReviewClick: (student: StudentItem) => void;
  onPdfClick: (studentId: string) => void;
}

export const StudentRosterTable: React.FC<StudentRosterTableProps> = ({
  students,
  onReviewClick,
  onPdfClick,
}) => {
  return (
    <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
          <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 uppercase font-semibold">
            <tr>
              <th className="px-4 py-3">Student Name</th>
              <th className="px-4 py-3">Batch</th>
              <th className="px-4 py-3">Phone Number</th>
              <th className="px-4 py-3">Completion %</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
            {students.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-8 text-slate-400">
                  No students found matching current filters.
                </td>
              </tr>
            ) : (
              students.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/50 transition-colors">
                  <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{s.name}</td>
                  <td className="px-4 py-3">{s.batch_name}</td>
                  <td className="px-4 py-3 font-mono">{s.phone_number}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-16 bg-slate-200 dark:bg-slate-800 rounded-full h-1.5">
                        <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: `${s.completion_percentage}%` }} />
                      </div>
                      <span className="font-bold">{s.completion_percentage}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={s.status} />
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <Button size="sm" variant="outline" onClick={() => onReviewClick(s)}>
                      <Eye className="w-3.5 h-3.5 mr-1" /> Review
                    </Button>
                    {['APPROVED', 'ETLAB_EXPORTED'].includes(s.status) && (
                      <Button size="sm" variant="ghost" onClick={() => onPdfClick(s.id)}>
                        <FileDown className="w-3.5 h-3.5 text-purple-600" /> PDF
                      </Button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
