'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  Users, 
  Activity, 
  CheckCircle2, 
  Clock, 
  Camera, 
  Plus, 
  Download, 
  RotateCcw, 
  Trash2, 
  HelpCircle, 
  LogOut,
  AlertTriangle,
  UserPlus,
  XCircle,
  X
} from 'lucide-react';
import * as XLSX from 'xlsx';

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState({ total: 0, notStarted: 0, inProgress: 0, completed: 0 });
  const [participants, setParticipants] = useState([]);
  const [snapshots, setSnapshots] = useState([]);
  const [loading, setLoading] = useState(true);

  // New candidate form state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState('PARTICIPANT');
  const [newExamType, setNewExamType] = useState('PHR');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Exam list & question count states
  const [exams, setExams] = useState([]);
  const [questionCounts, setQuestionCounts] = useState({});

  // Manage Exams Modal State
  const [showExamsModal, setShowExamsModal] = useState(false);

  // New exam form state
  const [newExamCode, setNewExamCode] = useState('');
  const [newExamName, setNewExamName] = useState('');
  const [newExamDuration, setNewExamDuration] = useState('60');
  const [newExamPassingGrade, setNewExamPassingGrade] = useState('65');
  const [newExamCategories, setNewExamCategories] = useState('');
  const [newExamTitle, setNewExamTitle] = useState('');
  const [newExamSubtitle, setNewExamSubtitle] = useState('');
  const [newExamLogoColors, setNewExamLogoColors] = useState('');
  const [newExamInstructionsTitle, setNewExamInstructionsTitle] = useState('');

  const [examFormError, setExamFormError] = useState('');
  const [examFormSuccess, setExamFormSuccess] = useState('');
  const [examSubmitting, setExamSubmitting] = useState(false);

  // Custom Dialog State
  const [dialog, setDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    type: 'warning', // 'info' | 'warning' | 'error' | 'confirm'
    confirmLabel: 'OK',
    cancelLabel: 'Batal',
    onConfirm: null,
    onCancel: null
  });

  const showCustomAlert = (title, message, type = 'warning') => {
    return new Promise((resolve) => {
      setDialog({
        isOpen: true,
        title,
        message,
        type,
        confirmLabel: 'OK',
        cancelLabel: 'Batal',
        onConfirm: () => {
          setDialog(prev => ({ ...prev, isOpen: false }));
          resolve(true);
        },
        onCancel: null
      });
    });
  };

  const showCustomConfirm = (title, message, confirmLabel = 'Ya, Konfirmasi', cancelLabel = 'Batal') => {
    return new Promise((resolve) => {
      setDialog({
        isOpen: true,
        title,
        message,
        type: 'confirm',
        confirmLabel,
        cancelLabel,
        onConfirm: () => {
          setDialog(prev => ({ ...prev, isOpen: false }));
          resolve(true);
        },
        onCancel: () => {
          setDialog(prev => ({ ...prev, isOpen: false }));
          resolve(false);
        }
      });
    });
  };

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/admin/stats');
      if (!res.ok) {
        if (res.status === 403 || res.status === 401) {
          router.push('/login');
          return;
        }
        throw new Error('Gagal memuat statistik admin.');
      }
      const data = await res.json();
      setStats(data.stats);
      setParticipants(data.participants);
      setSnapshots(data.snapshots);
      if (data.questionCounts) {
        setQuestionCounts(data.questionCounts);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchExams = async () => {
    try {
      const res = await fetch('/api/admin/exams');
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setExams(data.exams);
          if (data.exams.length > 0) {
            const hasPHR = data.exams.some(e => e.code === 'PHR');
            if (hasPHR) {
              setNewExamType('PHR');
            } else {
              setNewExamType(data.exams[0].code);
            }
          }
        }
      }
    } catch (err) {
      console.error('Fetch exams error:', err);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchExams();
    
    // Auto-refresh Live Monitor stats every 10 seconds
    const interval = setInterval(fetchStats, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  // Reset a participant's exam state
  const handleResetExam = async (userId, name) => {
    const confirmed = await showCustomConfirm(
      'Reset Ujian Peserta',
      `Apakah Anda yakin ingin me-reset status ujian untuk "${name}"?\n\nSemua jawaban dan rekaman snapshot webcam saat ini akan DIHAPUS secara permanen dari server.`,
      'Ya, Reset Ujian',
      'Batal'
    );

    if (!confirmed) return;

    try {
      const res = await fetch('/api/admin/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      const data = await res.json();
      if (data.success) {
        showCustomAlert('Berhasil', data.message, 'info');
        fetchStats();
      } else {
        showCustomAlert('Gagal', data.message || 'Gagal me-reset ujian.', 'error');
      }
    } catch (err) {
      showCustomAlert('Kesalahan', 'Terjadi kesalahan koneksi saat mencoba mereset.', 'error');
    }
  };

  // Delete user account
  const handleDeleteUser = async (userId, name) => {
    const confirmed = await showCustomConfirm(
      'Hapus Akun Peserta',
      `Apakah Anda yakin ingin menghapus akun "${name}" secara permanen?\nTindakan ini tidak dapat dibatalkan.`,
      'Ya, Hapus Akun',
      'Batal'
    );

    if (!confirmed) return;

    try {
      const res = await fetch(`/api/admin/users?id=${userId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        showCustomAlert('Berhasil', data.message, 'info');
        fetchStats();
      } else {
        showCustomAlert('Gagal', data.message || 'Gagal menghapus user.', 'error');
      }
    } catch (err) {
      showCustomAlert('Kesalahan', 'Terjadi kesalahan koneksi saat menghapus.', 'error');
    }
  };

  // Add new user submission
  const handleAddUser = async (e) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) return;

    setSubmitting(true);
    setFormError('');
    setFormSuccess('');

    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName.trim(),
          email: newEmail.trim(),
          role: newRole,
          examType: newExamType,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Gagal menambahkan user.');
      }

      setFormSuccess(data.message);
      setNewName('');
      setNewEmail('');
      setNewRole('PARTICIPANT');
      setNewExamType('PHR');
      fetchStats();
      setTimeout(() => {
        setShowAddModal(false);
        setFormSuccess('');
      }, 1500);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Add new exam configuration
  const handleCreateExam = async (e) => {
    e.preventDefault();
    if (!newExamCode.trim() || !newExamName.trim() || !newExamCategories.trim()) {
      setExamFormError('Kode, nama, dan kategori subtes wajib diisi.');
      return;
    }

    setExamSubmitting(true);
    setExamFormError('');
    setExamFormSuccess('');

    try {
      const res = await fetch('/api/admin/exams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: newExamCode.trim().toUpperCase(),
          name: newExamName.trim(),
          duration: parseInt(newExamDuration, 10) || 60,
          passingGrade: parseFloat(newExamPassingGrade) || 65.0,
          categories: newExamCategories.trim(),
          title: newExamTitle.trim() || null,
          subtitle: newExamSubtitle.trim() || null,
          logoColors: newExamLogoColors.trim() || null,
          instructionsTitle: newExamInstructionsTitle.trim() || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Gagal menyimpan jenis ujian.');
      }

      setExamFormSuccess(data.message);
      setNewExamCode('');
      setNewExamName('');
      setNewExamDuration('60');
      setNewExamPassingGrade('65');
      setNewExamCategories('');
      setNewExamTitle('');
      setNewExamSubtitle('');
      setNewExamLogoColors('');
      setNewExamInstructionsTitle('');
      
      // Refresh list of exams
      fetchExams();
      
      setTimeout(() => {
        setExamFormSuccess('');
      }, 2000);
    } catch (err) {
      setExamFormError(err.message);
    } finally {
      setExamSubmitting(false);
    }
  };

  // Export report to Excel file using SheetJS
  const handleExportExcel = () => {
    const reportData = participants.map((p) => {
      const startTime = p.examStartDate ? new Date(p.examStartDate).toLocaleString('id-ID') : '-';
      const endTime = p.examEndDate ? new Date(p.examEndDate).toLocaleString('id-ID') : '-';
      
      let statusLabel = 'Belum Mulai';
      if (p.examStatus === 'IN_PROGRESS') statusLabel = 'Sedang Mengerjakan';
      if (p.examStatus === 'COMPLETED') statusLabel = 'Selesai';

      const totalQ = questionCounts[p.examType] || 100;

      return {
        'Nama Peserta': p.name,
        'Email': p.email,
        'Tipe Ujian': p.examType || 'PHR',
        'Status Ujian': statusLabel,
        'Waktu Mulai': startTime,
        'Waktu Berakhir': endTime,
        'Soal Terisi': `${p.answeredCount} / ${totalQ}`,
        'Pelanggaran Tab': p.tabViolations,
        'Skor Akhir (Skala 100)': p.finalScore !== null ? p.finalScore : '-',
        'Hasil Kelulusan': p.finalScore !== null ? (p.finalScore >= 65 ? 'LULUS' : 'TIDAK LULUS') : '-',
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(reportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Hasil Ujian CBT');
    
    // Auto-adjust column widths
    const max_width = reportData.reduce((w, r) => Math.max(w, Object.keys(r).length), 10);
    worksheet['!cols'] = Array(max_width).fill({ wch: 22 });

    XLSX.writeFile(workbook, `Rekap_Hasil_CBT_${Date.now()}.xlsx`);
  };

  if (loading) {
    return (
      <div className="flex-1 min-h-screen flex flex-col justify-center items-center bg-slate-50 text-slate-800 animate-in fade-in duration-300">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-650 mb-4" />
        <p className="text-slate-500 font-medium animate-pulse">Memuat Dasbor Admin...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-slate-50 text-slate-700 min-h-screen flex flex-col animate-in fade-in duration-300">
      {/* Top Navbar */}
      <nav className="bg-white/85 backdrop-blur-md border-b border-slate-200/80 px-6 py-4 flex justify-between items-center sticky top-0 z-30 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex items-end h-6 w-6 overflow-hidden relative shrink-0">
            <div className="absolute top-0 left-0 w-2.5 h-2.5 bg-red-500 rounded-sm transform rotate-45" />
            <div className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 rounded-sm" />
            <div className="absolute bottom-0 left-0.5 w-2.5 h-4.5 bg-blue-500 rounded-sm" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-850 tracking-wide leading-none">Dasbor Admin CBT</h1>
            <span className="text-[10px] text-slate-450 font-medium">Pertamina Hulu Rokan - Portal Live Monitor</span>
          </div>
        </div>

        {/* Links */}
        <div className="flex items-center gap-5 text-sm font-semibold">
          <Link href="/admin" className="text-indigo-600 border-b-2 border-indigo-600 pb-1.5 pt-1 px-1 transition-all">
            Live Monitor
          </Link>
          <Link href="/admin/questions" className="text-slate-550 hover:text-indigo-600 pb-1.5 pt-1 px-1 transition-all">
            Kelola Bank Soal
          </Link>
          <button 
            onClick={handleLogout}
            className="text-xs bg-slate-105 hover:bg-slate-200 hover:text-slate-800 text-slate-600 font-semibold px-3 py-2 rounded-xl flex items-center gap-1.5 transition-all shadow-xs"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>
      </nav>

      {/* Main Container */}
      <main className="flex-1 p-6 space-y-6 max-w-7xl mx-auto w-full">
        {/* Statistics Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Card 1 */}
          <div className="bg-white border border-slate-200/85 rounded-2xl p-5 flex items-center gap-4 shadow-xs hover:-translate-y-0.5 transition-all duration-300">
            <div className="w-12 h-12 bg-blue-50 border border-blue-100 text-blue-600 rounded-xl flex items-center justify-center shrink-0 shadow-xs">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Total Peserta</span>
              <span className="text-2xl font-black text-slate-800">{stats.total}</span>
            </div>
          </div>
          {/* Card 2 */}
          <div className="bg-white border border-slate-200/85 rounded-2xl p-5 flex items-center gap-4 shadow-xs hover:-translate-y-0.5 transition-all duration-300">
            <div className="w-12 h-12 bg-amber-50 border border-amber-100 text-amber-600 rounded-xl flex items-center justify-center shrink-0 shadow-xs">
              <Clock className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Belum Mulai</span>
              <span className="text-2xl font-black text-slate-800">{stats.notStarted}</span>
            </div>
          </div>
          {/* Card 3 */}
          <div className="bg-white border border-slate-200/85 rounded-2xl p-5 flex items-center gap-4 shadow-xs hover:-translate-y-0.5 transition-all duration-300">
            <div className="w-12 h-12 bg-emerald-50 border border-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center shrink-0 shadow-xs">
              <Activity className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Sedang Ujian</span>
              <span className="text-2xl font-black text-slate-800">{stats.inProgress}</span>
            </div>
          </div>
          {/* Card 4 */}
          <div className="bg-white border border-slate-200/85 rounded-2xl p-5 flex items-center gap-4 shadow-xs hover:-translate-y-0.5 transition-all duration-300">
            <div className="w-12 h-12 bg-indigo-50 border border-indigo-100 text-indigo-650 rounded-xl flex items-center justify-center shrink-0 shadow-xs">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Telah Selesai</span>
              <span className="text-2xl font-black text-slate-800">{stats.completed}</span>
            </div>
          </div>
        </section>

        {/* Webcam Proctoring Snapshot Gallery */}
        <section className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-3">
            <Camera className="w-5 h-5 text-indigo-600 animate-pulse" />
            <h2 className="text-sm font-bold text-slate-850 uppercase tracking-widest">Live Webcam Snapshots</h2>
          </div>

          {snapshots.length === 0 ? (
            <p className="text-xs text-slate-400 italic py-4 text-center">Belum ada snapshot terunggah dari webcam peserta.</p>
          ) : (
            <div className="flex gap-4 overflow-x-auto pb-3 scrollbar-thin scrollbar-thumb-slate-200">
              {snapshots.map((snap) => (
                <div key={snap.id} className="relative w-36 shrink-0 bg-slate-50 border border-slate-200/80 rounded-xl overflow-hidden shadow-xs hover:shadow-sm hover:border-slate-300 transition-all duration-200">
                  <img 
                    src={snap.imagePath} 
                    alt={`Snapshot ${snap.user.name}`} 
                    className="w-full h-24 object-cover"
                  />
                  <div className="p-2 text-[10px]">
                    <p className="font-bold text-slate-750 truncate">{snap.user.name}</p>
                    <p className="text-slate-400 font-mono mt-0.5">{new Date(snap.capturedAt).toLocaleTimeString('id-ID')}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Participants Table List & Actions */}
        <section className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
          {/* Table Header Control Row */}
          <div className="p-5 border-b border-slate-150/70 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50/50">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-widest flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-600" />
              Live Monitoring Progress Peserta
            </h2>
            
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                onClick={() => {
                  setExamFormError('');
                  setExamFormSuccess('');
                  setShowExamsModal(true);
                }}
                className="bg-slate-700 hover:bg-slate-800 text-white font-bold text-xs py-2.5 px-4.5 rounded-xl flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Kelola Jenis Ujian
              </button>

              <button
                onClick={() => {
                  setFormError('');
                  setFormSuccess('');
                  setShowAddModal(true);
                }}
                className="bg-indigo-650 hover:bg-indigo-700 hover:shadow-lg hover:shadow-indigo-600/20 text-white font-bold text-xs py-2.5 px-4.5 rounded-xl flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Tambah Peserta
              </button>

              <button
                onClick={handleExportExcel}
                disabled={participants.length === 0}
                className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 hover:shadow-lg hover:shadow-emerald-600/20 text-white font-bold text-xs py-2.5 px-4.5 rounded-xl flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Ekspor Laporan
              </button>
            </div>
          </div>

          {/* Table Container */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-slate-650">
              <thead className="text-xs text-slate-455 uppercase bg-slate-50 border-b border-slate-200/80 font-bold">
                <tr>
                  <th className="px-6 py-4">Nama & Email</th>
                  <th className="px-6 py-4 text-center">Tipe Ujian</th>
                  <th className="px-6 py-4 text-center">Status</th>
                  <th className="px-6 py-4 text-center">Progres Pengerjaan</th>
                  <th className="px-6 py-4 text-center">Pelanggaran Tab</th>
                  <th className="px-6 py-4 text-center">Nilai (Skala 100)</th>
                  <th className="px-6 py-4 text-right">Aksi Kontrol</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {participants.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-10 text-center text-slate-400 italic">
                      Belum ada peserta terdaftar. Silakan tambah peserta baru.
                    </td>
                  </tr>
                ) : (
                  participants.map((p) => {
                    let statusBadge = (
                      <span className="bg-slate-100 text-slate-600 border border-slate-200 px-2.5 py-1 rounded-full text-xs font-semibold">
                        Belum Mulai
                      </span>
                    );
                    if (p.examStatus === 'IN_PROGRESS') {
                      statusBadge = (
                        <span className="bg-emerald-50 text-emerald-700 border border-emerald-250 px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 max-w-[130px] mx-auto justify-center">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                          Mengerjakan
                        </span>
                      );
                    } else if (p.examStatus === 'COMPLETED') {
                      statusBadge = (
                        <span className="bg-indigo-50 text-indigo-700 border border-indigo-250 px-2.5 py-1 rounded-full text-xs font-semibold max-w-[100px] mx-auto justify-center flex">
                          Selesai
                        </span>
                      );
                    }

                    // Progress percentage
                    const totalQ = questionCounts[p.examType] || 100;
                    const progressPct = Math.min(100, Math.round((p.answeredCount / totalQ) * 100));

                    return (
                      <tr key={p.id} className="hover:bg-slate-50/20 transition-colors align-middle">
                        <td className="px-6 py-4">
                          <div className="font-bold text-slate-800 text-sm">{p.name}</div>
                          <div className="text-xs text-slate-450 font-mono mt-0.5">{p.email}</div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                            p.examType === 'CPNS'
                              ? 'bg-amber-50 border-amber-200 text-amber-800'
                              : 'bg-blue-50 border-blue-200 text-blue-800'
                          }`}>
                            {p.examType || 'PHR'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">{statusBadge}</td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-2 max-w-[160px] mx-auto">
                            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden border border-slate-200">
                              <div className="bg-indigo-600 h-full rounded-full transition-all duration-300" style={{ width: `${progressPct}%` }} />
                            </div>
                            <span className="font-mono text-xs font-semibold text-slate-500 shrink-0">
                              {p.answeredCount}/{totalQ}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center font-mono font-semibold">
                          <span className={`px-2.5 py-0.5 rounded-md text-xs ${
                            p.tabViolations > 0 ? 'bg-rose-50 border border-rose-100 text-rose-600 font-bold' : 'text-slate-400'
                          }`}>
                            {p.tabViolations}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center font-bold font-mono text-sm">
                          {p.finalScore !== null ? (
                            <span className={p.finalScore >= 65 ? 'text-emerald-700' : 'text-rose-700'}>
                              {p.finalScore}
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2.5">
                            {/* Reset Ujian Button */}
                            <button
                              onClick={() => handleResetExam(p.id, p.name)}
                              title="Reset status pengerjaan ujian peserta"
                              className="p-2 bg-white hover:bg-amber-50 border border-slate-200 hover:border-amber-250 text-slate-450 hover:text-amber-600 rounded-xl transition-all cursor-pointer shadow-xs"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>

                            {/* Hapus Akun Button */}
                            <button
                              onClick={() => handleDeleteUser(p.id, p.name)}
                              title="Hapus akun peserta"
                              className="p-2 bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-250 text-slate-450 hover:text-rose-600 rounded-xl transition-all cursor-pointer shadow-xs"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Add Candidate Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-center items-center p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200/80 rounded-2xl w-full max-w-md shadow-2xl p-6 relative animate-in scale-in duration-200">
            <button 
              onClick={() => setShowAddModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-650 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-slate-800 mb-5 flex items-center gap-2 border-b border-slate-100 pb-3">
              <UserPlus className="w-5 h-5 text-indigo-650" />
              Daftarkan Pengguna Baru
            </h3>

            {formError && (
              <div className="bg-rose-50 border border-rose-100 text-rose-700 p-3.5 rounded-xl text-xs mb-4 flex items-center gap-2 animate-pulse">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span className="font-semibold">{formError}</span>
              </div>
            )}

            {formSuccess && (
              <div className="bg-emerald-50 border border-emerald-100 text-emerald-700 p-3.5 rounded-xl text-xs mb-4 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span className="font-semibold">{formSuccess}</span>
              </div>
            )}

            <form onSubmit={handleAddUser} className="space-y-4 text-sm text-slate-700">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  placeholder="Nama Lengkap"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-slate-850 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all shadow-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Alamat Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="nama@email.com"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-slate-850 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all shadow-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Peran / Akses
                </label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-slate-850 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all cursor-pointer shadow-xs"
                >
                  <option value="PARTICIPANT">Peserta Ujian (PARTICIPANT)</option>
                  <option value="ADMIN">Administrator (ADMIN)</option>
                </select>
              </div>

              {newRole === 'PARTICIPANT' && (
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Tipe Ujian
                  </label>
                  <select
                    value={newExamType}
                    onChange={(e) => setNewExamType(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-slate-850 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all cursor-pointer shadow-xs"
                  >
                    {exams.map((exam) => (
                      <option key={exam.code} value={exam.code}>
                        {exam.name} ({exam.code})
                      </option>
                    ))}
                    {exams.length === 0 && (
                      <>
                        <option value="PHR">Pertamina Hulu Rokan TPA (PHR)</option>
                        <option value="CPNS">Seleksi SKD CPNS (CPNS)</option>
                      </>
                    )}
                  </select>
                </div>
              )}

              <div className="flex gap-3 justify-end border-t border-slate-100 pt-4 mt-6">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs py-2.5 px-4 rounded-xl transition-all shadow-xs active:scale-[0.98]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2.5 px-5 rounded-xl transition-all disabled:opacity-50 shadow-md shadow-indigo-600/10 active:scale-[0.98]"
                >
                  {submitting ? 'Menyimpan...' : 'Daftarkan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Dialog Modal Render */}
      {dialog.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div 
            className="bg-white border border-slate-200/80 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95 duration-200"
            role="dialog"
            aria-modal="true"
          >
            {/* Icon based on type */}
            <div className="flex justify-center mb-4 animate-bounce">
              {dialog.type === 'error' && (
                <div className="w-12 h-12 rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 shadow-sm">
                  <XCircle className="w-6 h-6" />
                </div>
              )}
              {dialog.type === 'warning' && (
                <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shadow-sm">
                  <AlertTriangle className="w-6 h-6" />
                </div>
              )}
              {dialog.type === 'info' && (
                <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shadow-sm">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
              )}
              {dialog.type === 'confirm' && (
                <div className="w-12 h-12 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-650 shadow-sm">
                  <AlertTriangle className="w-6 h-6 text-indigo-650" />
                </div>
              )}
            </div>

            {/* Title & Message */}
            <h3 className="text-lg font-bold text-slate-800 text-center mb-2">{dialog.title}</h3>
            <p className="text-sm text-slate-600 text-center leading-relaxed mb-6 whitespace-pre-line">
              {dialog.message}
            </p>

            {/* Action Buttons */}
            <div className="flex gap-3 justify-center">
              {dialog.type === 'confirm' && (
                <button
                  onClick={() => {
                    if (dialog.onCancel) dialog.onCancel();
                  }}
                  className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-sm transition-all active:scale-[0.98] border border-slate-200/50"
                >
                  {dialog.cancelLabel}
                </button>
              )}
              <button
                onClick={() => {
                  if (dialog.onConfirm) dialog.onConfirm();
                }}
                className={`flex-1 py-2.5 px-4 font-semibold rounded-xl text-sm transition-all active:scale-[0.98] text-white shadow-md ${
                  dialog.type === 'error' 
                    ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/10' 
                    : dialog.type === 'warning' 
                    ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/10' 
                    : dialog.type === 'confirm' 
                    ? 'bg-indigo-650 hover:bg-indigo-700 shadow-indigo-600/10' 
                    : 'bg-indigo-650 hover:bg-indigo-700 shadow-indigo-600/10'
                }`}
              >
                {dialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Kelola Jenis Ujian Modal */}
      {showExamsModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-center items-center p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200/80 rounded-2xl w-full max-w-4xl shadow-2xl p-6 relative animate-in scale-in duration-200 max-h-[90vh] overflow-y-auto">
            <button 
              onClick={() => setShowExamsModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-650 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-slate-800 mb-5 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Activity className="w-5 h-5 text-indigo-650" />
              Kelola Jenis Ujian
            </h3>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Existing Exams List */}
              <div className="space-y-4">
                <h4 className="text-sm font-bold text-slate-600 uppercase tracking-wider">Daftar Ujian Aktif</h4>
                <div className="border border-slate-200/80 rounded-xl overflow-hidden max-h-[400px] overflow-y-auto">
                  <table className="w-full text-xs text-left text-slate-650">
                    <thead className="bg-slate-50 font-bold text-slate-550 border-b border-slate-200/80">
                      <tr>
                        <th className="px-3 py-2">Kode</th>
                        <th className="px-3 py-2">Nama</th>
                        <th className="px-3 py-2 text-center">Durasi</th>
                        <th className="px-3 py-2 text-center">Passing</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {exams.map((exam) => (
                        <tr key={exam.code} className="hover:bg-slate-50/50">
                          <td className="px-3 py-2 font-mono font-bold text-indigo-650">{exam.code}</td>
                          <td className="px-3 py-2 font-medium">{exam.name}</td>
                          <td className="px-3 py-2 text-center">{exam.duration}m</td>
                          <td className="px-3 py-2 text-center">{exam.passingGrade}</td>
                        </tr>
                      ))}
                      {exams.length === 0 && (
                        <tr>
                          <td colSpan="4" className="text-center py-4 text-slate-400 italic">Belum ada jenis ujian terdaftar.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Add Exam Form */}
              <div>
                <h4 className="text-sm font-bold text-slate-600 uppercase tracking-wider mb-3">Tambah Jenis Ujian</h4>
                {examFormError && (
                  <div className="bg-rose-50 border border-rose-100 text-rose-700 p-3 rounded-xl text-xs mb-3 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span className="font-semibold">{examFormError}</span>
                  </div>
                )}
                {examFormSuccess && (
                  <div className="bg-emerald-50 border border-emerald-100 text-emerald-700 p-3 rounded-xl text-xs mb-3 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span className="font-semibold">{examFormSuccess}</span>
                  </div>
                )}

                <form onSubmit={handleCreateExam} className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-400 uppercase tracking-wider mb-1">Kode Ujian</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. BUMN, ODP"
                        value={newExamCode}
                        onChange={(e) => setNewExamCode(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg py-2 px-3 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-400 uppercase tracking-wider mb-1">Nama Ujian</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Tes BUMN FHCI"
                        value={newExamName}
                        onChange={(e) => setNewExamName(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg py-2 px-3 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-400 uppercase tracking-wider mb-1">Durasi (Menit)</label>
                      <input
                        type="number"
                        required
                        placeholder="e.g. 60"
                        value={newExamDuration}
                        onChange={(e) => setNewExamDuration(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg py-2 px-3 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-400 uppercase tracking-wider mb-1">Passing Grade</label>
                      <input
                        type="number"
                        step="0.1"
                        required
                        placeholder="e.g. 65.0"
                        value={newExamPassingGrade}
                        onChange={(e) => setNewExamPassingGrade(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg py-2 px-3 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-400 uppercase tracking-wider mb-1">Kategori Subtes (Koma-separated)</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. TWK,TIU,TKP atau Numerik,Verbal"
                      value={newExamCategories}
                      onChange={(e) => setNewExamCategories(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg py-2 px-3 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-400 uppercase tracking-wider mb-1">Judul Halaman (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. CBT Potensi Akademik FHCI BUMN"
                      value={newExamTitle}
                      onChange={(e) => setNewExamTitle(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg py-2 px-3 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-400 uppercase tracking-wider mb-1">Sub-judul Halaman (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. Forum Human Capital Indonesia - Portal Try Out"
                      value={newExamSubtitle}
                      onChange={(e) => setNewExamSubtitle(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg py-2 px-3 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-400 uppercase tracking-wider mb-1">Judul Ketentuan (Optional)</label>
                      <input
                        type="text"
                        placeholder="e.g. Ketentuan Umum Ujian BUMN"
                        value={newExamInstructionsTitle}
                        onChange={(e) => setNewExamInstructionsTitle(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg py-2 px-3 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-400 uppercase tracking-wider mb-1">Warna Logo (Koma-separated)</label>
                      <input
                        type="text"
                        placeholder="e.g. bg-blue-500,bg-orange-500,bg-slate-400"
                        value={newExamLogoColors}
                        onChange={(e) => setNewExamLogoColors(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg py-2 px-3 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2 justify-end pt-3">
                    <button
                      type="submit"
                      disabled={examSubmitting}
                      className="bg-indigo-650 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-lg transition-all disabled:opacity-50"
                    >
                      {examSubmitting ? 'Menyimpan...' : 'Simpan Jenis Ujian'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
