import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { DashboardStats, BatchItem, StudentItem } from '../types';
import { MetricCard } from '../components/teacher/MetricCard';
import { StudentRosterTable } from '../components/teacher/StudentRosterTable';
import { Modal } from '../components/common/Modal';
import { Button } from '../components/common/Button';
import { Users, CheckCircle2, Clock, AlertTriangle, FileSpreadsheet, ShieldCheck, Plus, Search, LogOut, Sun, Moon, History, FolderPlus } from 'lucide-react';
import api from '../services/api';

interface TeacherDashboardProps {
  onNavigateReview: (studentId: string) => void;
  onNavigateExports: () => void;
  onNavigateAudit: () => void;
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
  onNavigateReview,
  onNavigateExports,
  onNavigateAudit,
}) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [batches, setBatches] = useState<BatchItem[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string>('');
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [search, setSearch] = useState<string>('');

  // Add Student modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentPhone, setNewStudentPhone] = useState('+91');
  const [isAddLoading, setIsAddLoading] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Add Batch modal
  const [showAddBatchModal, setShowAddBatchModal] = useState(false);
  const [newBatchName, setNewBatchName] = useState('');
  const [newBatchYear, setNewBatchYear] = useState('2026');
  const [isBatchLoading, setIsBatchLoading] = useState(false);
  const [batchError, setBatchError] = useState<string | null>(null);

  const [dashboardError, setDashboardError] = useState<string | null>(null);

  const [batchesLoaded, setBatchesLoaded] = useState(false);

  const fetchDashboardData = async () => {
    try {
      setDashboardError(null);
      const statsRes = await api.get('/teacher/dashboard');
      setStats(statsRes.data);

      const batchesRes = await api.get('/teacher/batches');
      setBatches(batchesRes.data);
      if (batchesRes.data.length > 0 && !selectedBatchId) {
        setSelectedBatchId(batchesRes.data[0].id);
      }
      setBatchesLoaded(true);
    } catch (err: any) {
      console.error("Failed to load teacher dashboard", err);
      setDashboardError(err.response?.data?.detail || "Failed to load dashboard data.");
      setBatchesLoaded(true);
    }
  };

  const fetchStudents = async () => {
    try {
      const params: any = {};
      if (selectedBatchId) params.batch_id = selectedBatchId;
      if (statusFilter) params.status_filter = statusFilter;
      if (search) params.search = search;
      const res = await api.get('/teacher/students', { params });
      setStudents(res.data);
    } catch (err: any) {
      console.error("Failed to load students roster", err);
      setDashboardError(err.response?.data?.detail || "Failed to load student roster.");
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useEffect(() => {
    if (!batchesLoaded) return;
    fetchStudents();
  }, [batchesLoaded, selectedBatchId, statusFilter, search]);

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatchId) return;
    setIsAddLoading(true);
    setAddError(null);
    try {
      await api.post('/teacher/students', {
        batch_id: selectedBatchId,
        name: newStudentName,
        phone_number: newStudentPhone,
      });
      setShowAddModal(false);
      setNewStudentName('');
      setNewStudentPhone('+91');
      fetchDashboardData();
      fetchStudents();
    } catch (err: any) {
      setAddError(err.response?.data?.detail || "Failed to add student.");
    } finally {
      setIsAddLoading(false);
    }
  };

  const handleAddBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsBatchLoading(true);
    setBatchError(null);
    try {
      const res = await api.post('/teacher/batches', {
        name: newBatchName,
        academic_year: newBatchYear,
      });
      setShowAddBatchModal(false);
      setNewBatchName('');
      setNewBatchYear('2026');
      
      // Refresh batches & select newly created batch
      const batchesRes = await api.get('/teacher/batches');
      setBatches(batchesRes.data);
      if (res.data && res.data.id) {
        setSelectedBatchId(res.data.id);
      }
      fetchDashboardData();
    } catch (err: any) {
      setBatchError(err.response?.data?.detail || "Failed to create new batch.");
    } finally {
      setIsBatchLoading(false);
    }
  };

  const handleDownloadPdf = async (studentId: string) => {
    try {
      setDashboardError(null);
      const res = await api.get(`/exports/pdf/${studentId}`, { responseType: 'blob' });
      const blobUrl = URL.createObjectURL(res.data);
      window.open(blobUrl, '_blank');
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
    } catch (err: any) {
      setDashboardError(err.response?.data?.detail || "Failed to generate student PDF.");
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120]">
      {/* Navbar */}
      <nav className="bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-lg text-white">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-base text-slate-900 dark:text-white leading-tight">DocMind AI</h1>
              <p className="text-xs text-slate-500">Teacher & Administrative Command Center</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button size="sm" variant="outline" onClick={onNavigateExports}>
              <FileSpreadsheet className="w-4 h-4 mr-1 text-emerald-600" /> ETLAB Exports
            </Button>
            <Button size="sm" variant="outline" onClick={onNavigateAudit}>
              <History className="w-4 h-4 mr-1 text-purple-600" /> Audit Logs
            </Button>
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

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        {dashboardError && (
          <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-700 dark:text-red-300 font-medium">
            {dashboardError}
          </div>
        )}
        {/* Metric Cards */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <MetricCard title="Total Students" value={stats.total_students} icon={<Users className="w-5 h-5 text-blue-600" />} colorClass="bg-blue-50 dark:bg-blue-950/40" />
            <MetricCard title="Needs Review" value={stats.needs_review} icon={<Clock className="w-5 h-5 text-amber-600" />} colorClass="bg-amber-50 dark:bg-amber-950/40" />
            <MetricCard title="Revisions" value={stats.revisions_requested} icon={<AlertTriangle className="w-5 h-5 text-red-600" />} colorClass="bg-red-50 dark:bg-red-950/40" />
            <MetricCard title="Approved" value={stats.approved} icon={<CheckCircle2 className="w-5 h-5 text-emerald-600" />} colorClass="bg-emerald-50 dark:bg-emerald-950/40" />
            <MetricCard title="Export Ready" value={stats.export_ready} icon={<FileSpreadsheet className="w-5 h-5 text-purple-600" />} colorClass="bg-purple-50 dark:bg-purple-950/40" />
            <MetricCard title="Completed" value={stats.completed} icon={<ShieldCheck className="w-5 h-5 text-indigo-600" />} colorClass="bg-indigo-50 dark:bg-indigo-950/40" />
          </div>
        )}

        {/* Batch Selector & Roster Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm">
          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Select Batch:</label>
            <select
              value={selectedBatchId}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              className="px-3 py-1.5 text-xs font-semibold border rounded-lg dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            >
              {batches.map((b) => (
                <option key={b.id} value={b.id}>{b.name} ({b.academic_year})</option>
              ))}
            </select>
            <Button size="sm" variant="outline" onClick={() => { setBatchError(null); setShowAddBatchModal(true); }}>
              <FolderPlus className="w-3.5 h-3.5 mr-1" /> New Batch
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px] max-w-lg">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search by student name or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-lg dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-semibold border rounded-lg dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            >
              <option value="">All Statuses</option>
              <option value="INVITED">INVITED</option>
              <option value="DRAFT">DRAFT</option>
              <option value="SUBMITTED">SUBMITTED</option>
              <option value="UNDER_REVIEW">UNDER_REVIEW</option>
              <option value="REVISIONS_REQUESTED">REVISIONS_REQUESTED</option>
              <option value="APPROVED">APPROVED</option>
              <option value="ETLAB_EXPORTED">ETLAB_EXPORTED</option>
            </select>
          </div>

          <Button size="sm" onClick={() => { setAddError(null); setShowAddModal(true); }} disabled={!selectedBatchId}>
            <Plus className="w-4 h-4 mr-1" /> Add Student
          </Button>
        </div>

        {/* Student Roster Table */}
        <StudentRosterTable
          students={students}
          onReviewClick={(student) => onNavigateReview(student.id)}
          onPdfClick={handleDownloadPdf}
        />
      </main>

      {/* Add New Batch Modal */}
      <Modal isOpen={showAddBatchModal} onClose={() => setShowAddBatchModal(false)} title="Add New Class / Batch">
        <form onSubmit={handleAddBatch} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Batch / Class Name</label>
            <input
              type="text"
              required
              placeholder="e.g. B.Tech ECE 2026 or M.Tech AI 2026"
              value={newBatchName}
              onChange={(e) => setNewBatchName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg dark:bg-slate-900 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Academic Year</label>
            <input
              type="text"
              required
              placeholder="2026"
              value={newBatchYear}
              onChange={(e) => setNewBatchYear(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg dark:bg-slate-900 text-slate-900 dark:text-white"
            />
          </div>

          {batchError && <p className="text-xs text-red-600 font-medium">{batchError}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setShowAddBatchModal(false)}>Cancel</Button>
            <Button type="submit" isLoading={isBatchLoading}>Create Batch</Button>
          </div>
        </form>
      </Modal>

      {/* Add Student Modal */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Register New Student">
        <form onSubmit={handleAddStudent} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Student Name</label>
            <input
              type="text"
              required
              placeholder="John Doe"
              value={newStudentName}
              onChange={(e) => setNewStudentName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg dark:bg-slate-900 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Phone Number (For Student OTP Login)</label>
            <input
              type="text"
              required
              placeholder="+919876543210"
              value={newStudentPhone}
              onChange={(e) => setNewStudentPhone(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg dark:bg-slate-900 text-slate-900 dark:text-white"
            />
          </div>

          {addError && <p className="text-xs text-red-600 font-medium">{addError}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setShowAddModal(false)}>Cancel</Button>
            <Button type="submit" isLoading={isAddLoading}>Register Student</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
