import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { AuthPage } from './pages/AuthPage';
import { StudentDashboard } from './pages/StudentDashboard';
import { TeacherDashboard } from './pages/TeacherDashboard';
import { TeacherReviewPage } from './pages/TeacherReviewPage';
import { ExportsPage } from './pages/ExportsPage';
import { AuditLogsPage } from './pages/AuditLogsPage';

const AppContent: React.FC = () => {
  const { user } = useAuth();
  const [teacherView, setTeacherView] = useState<'dashboard' | 'review' | 'exports' | 'audit'>('dashboard');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  if (!user) {
    return <AuthPage />;
  }

  if (user.role === 'student') {
    return <StudentDashboard />;
  }

  // Teacher Views
  if (teacherView === 'review' && selectedStudentId) {
    return (
      <TeacherReviewPage
        studentId={selectedStudentId}
        onBack={() => {
          setTeacherView('dashboard');
          setSelectedStudentId(null);
        }}
      />
    );
  }

  if (teacherView === 'exports') {
    return <ExportsPage onBack={() => setTeacherView('dashboard')} />;
  }

  if (teacherView === 'audit') {
    return <AuditLogsPage onBack={() => setTeacherView('dashboard')} />;
  }

  return (
    <TeacherDashboard
      onNavigateReview={(studentId) => {
        setSelectedStudentId(studentId);
        setTeacherView('review');
      }}
      onNavigateExports={() => setTeacherView('exports')}
      onNavigateAudit={() => setTeacherView('audit')}
    />
  );
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
