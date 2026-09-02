import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/common/Button';
import { ShieldCheck, Phone, KeyRound, Lock, Sparkles, Building2, UserPlus, Mail, User } from 'lucide-react';
import api from '../services/api';

export const AuthPage: React.FC = () => {
  const { login } = useAuth();
  const [activeTab, setActiveTab] = useState<'student' | 'teacher'>('student');
  const [isRegisterMode, setIsRegisterMode] = useState(false);

  // Student OTP state
  const [phoneNumber, setPhoneNumber] = useState('+919876543211');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [studentError, setStudentError] = useState<string | null>(null);
  const [isStudentLoading, setIsStudentLoading] = useState(false);

  // Teacher Login & Register state
  const [email, setEmail] = useState('teacher@docmind.edu');
  const [password, setPassword] = useState('admin123');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('+91');
  const [regPassword, setRegPassword] = useState('');
  const [teacherError, setTeacherError] = useState<string | null>(null);
  const [isTeacherLoading, setIsTeacherLoading] = useState(false);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setStudentError(null);
    setIsStudentLoading(true);
    try {
      const res = await api.post('/auth/request-otp', { phone_number: phoneNumber });
      setOtpSent(true);
      if (res.data.dev_otp) {
        setDevOtpHint(res.data.dev_otp);
        setOtp(res.data.dev_otp);
      }
    } catch (err: any) {
      setStudentError(err.response?.data?.detail || "Failed to request OTP.");
    } finally {
      setIsStudentLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setStudentError(null);
    setIsStudentLoading(true);
    try {
      const res = await api.post('/auth/verify-otp', { phone_number: phoneNumber, otp });
      login({
        token: res.data.access_token,
        role: 'student',
        userId: res.data.user_id,
        name: res.data.name,
      });
    } catch (err: any) {
      setStudentError(err.response?.data?.detail || "Invalid OTP code.");
    } finally {
      setIsStudentLoading(false);
    }
  };

  const handleTeacherLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setTeacherError(null);
    setIsTeacherLoading(true);
    try {
      const res = await api.post('/auth/teacher/login', { email, password });
      login({
        token: res.data.access_token,
        role: 'teacher',
        userId: res.data.user_id,
        name: res.data.name,
      });
    } catch (err: any) {
      setTeacherError(err.response?.data?.detail || "Invalid email or password.");
    } finally {
      setIsTeacherLoading(false);
    }
  };

  const handleTeacherRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setTeacherError(null);
    setIsTeacherLoading(true);
    try {
      const res = await api.post('/auth/teacher/register', {
        name: regName,
        email: regEmail,
        phone: regPhone,
        password: regPassword,
      });
      login({
        token: res.data.access_token,
        role: 'teacher',
        userId: res.data.user_id,
        name: res.data.name,
      });
    } catch (err: any) {
      setTeacherError(err.response?.data?.detail || "Registration failed. Email may already exist.");
    } finally {
      setIsTeacherLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B1120] flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl max-w-md w-full overflow-hidden">
        {/* Header Branding */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-6 text-white text-center">
          <div className="inline-flex items-center justify-center p-3 bg-white/10 backdrop-blur-md rounded-xl mb-3">
            <ShieldCheck className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">DocMind AI</h1>
          <p className="text-xs text-blue-100 mt-1">From Documents to Verified Student Data</p>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 dark:border-slate-800">
          <button
            onClick={() => setActiveTab('student')}
            className={`flex-1 py-3 text-xs font-semibold flex items-center justify-center gap-2 border-b-2 transition-colors ${
              activeTab === 'student'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Phone className="w-4 h-4" /> Student Portal OTP
          </button>
          <button
            onClick={() => setActiveTab('teacher')}
            className={`flex-1 py-3 text-xs font-semibold flex items-center justify-center gap-2 border-b-2 transition-colors ${
              activeTab === 'teacher'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Building2 className="w-4 h-4" /> Teacher / Admin Portal
          </button>
        </div>

        {/* Tab Forms */}
        <div className="p-6">
          {activeTab === 'student' ? (
            !otpSent ? (
              <form onSubmit={handleRequestOtp} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Registered Mobile Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+919876543211"
                      required
                      className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-lg dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                {studentError && (
                  <p className="text-xs text-red-600 dark:text-red-400 font-medium">{studentError}</p>
                )}

                <Button type="submit" className="w-full" isLoading={isStudentLoading}>
                  Send 6-Digit OTP
                </Button>

                <p className="text-[11px] text-slate-400 text-center">
                  Use pre-registered demo number: <span className="font-mono font-bold">+919876543211</span>
                </p>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Enter 6-Digit Security OTP
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="123456"
                      required
                      className="w-full pl-9 pr-3 py-2.5 text-sm font-mono text-center tracking-widest border border-slate-300 dark:border-slate-700 rounded-lg dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                {devOtpHint && (
                  <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg text-xs text-amber-800 dark:text-amber-300 flex items-center justify-between">
                    <span className="flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" /> Dev Mode OTP:</span>
                    <strong className="font-mono text-sm">{devOtpHint}</strong>
                  </div>
                )}

                {studentError && (
                  <p className="text-xs text-red-600 dark:text-red-400 font-medium">{studentError}</p>
                )}

                <Button type="submit" className="w-full" isLoading={isStudentLoading}>
                  Verify & Access Portal
                </Button>

                <button
                  type="button"
                  onClick={() => setOtpSent(false)}
                  className="w-full text-xs text-slate-500 hover:underline text-center"
                >
                  Change Phone Number
                </button>
              </form>
            )
          ) : !isRegisterMode ? (
            /* Teacher Login Form */
            <form onSubmit={handleTeacherLogin} className="space-y-4">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Teacher Login</h2>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Teacher Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-lg dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-lg dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {teacherError && (
                <p className="text-xs text-red-600 dark:text-red-400 font-medium">{teacherError}</p>
              )}

              <Button type="submit" className="w-full" isLoading={isTeacherLoading}>
                Sign In to Teacher Portal
              </Button>

              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => setIsRegisterMode(true)}
                  className="text-xs text-blue-600 hover:underline font-semibold"
                >
                  New Teacher? Register a new account here
                </button>
              </div>

              <div className="p-2.5 bg-slate-50 dark:bg-slate-900 rounded-lg text-[11px] text-slate-500 text-center space-y-0.5">
                <p>Demo Teacher Credentials:</p>
                <p className="font-mono font-semibold text-slate-700 dark:text-slate-300">teacher@docmind.edu / admin123</p>
              </div>
            </form>
          ) : (
            /* Teacher Registration Form */
            <form onSubmit={handleTeacherRegister} className="space-y-3">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-blue-600" /> New Teacher Account Registration
              </h2>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Prof. Alan Turing"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="turing@college.edu"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Phone Number (Optional)</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="+919876543210"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {teacherError && (
                <p className="text-xs text-red-600 dark:text-red-400 font-medium">{teacherError}</p>
              )}

              <Button type="submit" className="w-full" isLoading={isTeacherLoading}>
                Register & Sign In
              </Button>

              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={() => setIsRegisterMode(false)}
                  className="text-xs text-slate-500 hover:underline"
                >
                  Already have an account? Sign In
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
