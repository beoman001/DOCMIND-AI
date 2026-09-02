import React, { useEffect, useState } from 'react';
import { SplitScreenReview } from '../components/teacher/SplitScreenReview';
import { MobileTeacherReview } from '../components/teacher/MobileTeacherReview';
import { Button } from '../components/common/Button';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import api from '../services/api';

interface TeacherReviewPageProps {
  studentId: string;
  onBack: () => void;
}

export const TeacherReviewPage: React.FC<TeacherReviewPageProps> = ({ studentId, onBack }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchReviewData = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/teacher/students/${studentId}/review`);
      setData(res.data);
    } catch (err) {
      console.error("Failed to fetch student review data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviewData();
  }, [studentId]);

  if (loading || !data) {
    return <div className="p-8 text-center text-slate-500">Loading student review workspace...</div>;
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] p-6 space-y-6 max-w-[1600px] mx-auto">
      <div className="flex items-center justify-between">
        <Button variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Roster
        </Button>
        <Button variant="ghost" size="sm" onClick={fetchReviewData}>
          <RefreshCw className="w-4 h-4 mr-1" /> Refresh Data
        </Button>
      </div>

      {/* Desktop Split-Screen View */}
      <div className="hidden md:block">
        <SplitScreenReview
          student={data.student}
          documents={data.documents}
          fields={data.fields}
          onRefresh={fetchReviewData}
        />
      </div>

      {/* Mobile Stacked Review View */}
      <div className="block md:hidden">
        <MobileTeacherReview
          student={data.student}
          fields={data.fields}
          onRefresh={fetchReviewData}
        />
      </div>
    </div>
  );
};
