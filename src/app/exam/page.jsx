'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Camera, 
  Monitor, 
  Clock, 
  Send, 
  ChevronLeft, 
  ChevronRight, 
  AlertTriangle, 
  Printer, 
  LogOut,
  CheckCircle,
  XCircle,
  FileText
} from 'lucide-react';

const EXAM_CONFIGS = {
  PHR: {
    title: "CBT Potensi Akademik",
    subtitle: "Pertamina Hulu Rokan - Portal Try Out",
    instructionsTitle: "Ketentuan Umum Ujian TPA Online",
    logoColors: ["bg-red-500", "bg-emerald-500", "bg-blue-500"],
    passingGrade: 65,
    durationText: "60 menit",
    categories: {
      'Numerik': { label: 'NUM', fullName: 'Numerik', weight: 1.5 },
      'Penalaran': { label: 'LOG', fullName: 'Penalaran Logis', weight: 1.5 },
      'Spasial': { label: 'SPAS', fullName: 'Spasial / Ruang', weight: 1.0 },
      'Verbal': { label: 'VERB', fullName: 'Verbal & Inggris', weight: 1.0 },
      'Office': { label: 'OFF', fullName: 'Ms. Office & Email', weight: 1.0 },
    },
    defaultCategory: 'Numerik'
  },
  CPNS: {
    title: "CBT Seleksi SKD CPNS",
    subtitle: "Kementerian BKN - Portal Try Out CAT",
    instructionsTitle: "Ketentuan Umum Ujian Seleksi SKD CPNS",
    logoColors: ["bg-amber-500", "bg-indigo-650", "bg-slate-400"],
    passingGrade: 65,
    durationText: "90 menit",
    categories: {
      'TWK': { label: 'TWK', fullName: 'Tes Wawasan Kebangsaan', weight: 1.0 },
      'TIU': { label: 'TIU', fullName: 'Tes Inteligensia Umum', weight: 1.0 },
      'TKP': { label: 'TKP', fullName: 'Tes Karakteristik Pribadi', weight: 1.0 },
    },
    defaultCategory: 'TWK'
  }
};

const choiceLetters = ['A', 'B', 'C', 'D', 'E'];

export default function ExamPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [examStatus, setExamStatus] = useState('LOADING'); // LOADING, NOT_STARTED, IN_PROGRESS, COMPLETED
  const [examType, setExamType] = useState('PHR');
  
  const [currentConfig, setCurrentConfig] = useState({
    title: "CBT Potensi Akademik",
    subtitle: "Pertamina Hulu Rokan - Portal Try Out",
    instructionsTitle: "Ketentuan Umum Ujian TPA Online",
    logoColors: ["bg-red-500", "bg-emerald-500", "bg-blue-500"],
    passingGrade: 65,
    durationText: "60 menit",
    categories: {
      'Numerik': { label: 'NUM', fullName: 'Numerik', weight: 1.5 },
      'Penalaran': { label: 'LOG', fullName: 'Penalaran Logis', weight: 1.5 },
      'Spasial': { label: 'SPAS', fullName: 'Spasial / Ruang', weight: 1.0 },
      'Verbal': { label: 'VERB', fullName: 'Verbal & Inggris', weight: 1.0 },
      'Office': { label: 'OFF', fullName: 'Ms. Office & Email', weight: 1.0 },
    },
    defaultCategory: 'Numerik'
  });
  
  // Exam progress state
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(3600); // Default 60 mins
  
  // Sidebar category navigation
  const [navCategory, setNavCategory] = useState('Numerik');

  useEffect(() => {
    if (questions.length > 0 && questions[currentIndex]) {
      setNavCategory(questions[currentIndex].category);
    }
  }, [currentIndex, questions]);
  
  // Connection / Save state status
  const [savingStatus, setSavingStatus] = useState('idle'); // idle, saving, saved, error
  
  // Proctoring violations
  const [violations, setViolations] = useState(0);
  const [showViolationModal, setShowViolationModal] = useState(false);
  
  // Webcam proctoring
  const [hasWebcam, setHasWebcam] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  
  // Review results state (filled in COMPLETED status)
  const [finalScore, setFinalScore] = useState(null);
  const [scoreDetails, setScoreDetails] = useState(null);
  const [showReview, setShowReview] = useState(false);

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

  // Helper functions for custom alerts and confirms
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

  const showCustomConfirm = (title, message, confirmLabel = 'Ya, Kirim', cancelLabel = 'Batal') => {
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

  const renderCustomDialog = () => {
    if (!dialog.isOpen) return null;
    return (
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
              <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-650 shadow-sm">
                <CheckCircle className="w-6 h-6" />
              </div>
            )}
            {dialog.type === 'confirm' && (
              <div className="w-12 h-12 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-sm">
                <AlertTriangle className="w-6 h-6 text-indigo-650" />
              </div>
            )}
          </div>

          {/* Title & Message */}
          <h3 className="text-lg font-bold text-slate-800 text-center mb-2">{dialog.title}</h3>
          <p className="text-sm text-slate-650 text-center leading-relaxed mb-6 whitespace-pre-line">
            {dialog.message}
          </p>

          {/* Action Buttons */}
          <div className="flex gap-3 justify-center">
            {dialog.type === 'confirm' && (
              <button
                type="button"
                onClick={() => {
                  if (dialog.onCancel) dialog.onCancel();
                }}
                className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-sm transition-all active:scale-[0.98] border border-slate-200/50"
              >
                {dialog.cancelLabel}
              </button>
            )}
            <button
              type="button"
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
    );
  };

  // Fetch initial exam status and user data
  const fetchStatus = async () => {
    try {
      const res = await fetch('/api/exam/status');
      if (!res.ok) {
        if (res.status === 401) {
          router.push('/login');
          return;
        }
        throw new Error('Gagal memuat status ujian.');
      }
      
      const data = await res.json();
      
      if (data.role === 'ADMIN') {
        router.push('/admin');
        return;
      }

      setUser(data.user || { name: 'Peserta' });
      setExamStatus(data.examStatus);
      if (data.examType) {
        setExamType(data.examType);
      }

      let configToUse = currentConfig;
      if (data.examConfig) {
        setCurrentConfig(data.examConfig);
        configToUse = data.examConfig;
      }

      if (data.examStatus === 'IN_PROGRESS') {
        setQuestions(data.questions);
        setAnswers(data.answers || {});
        setRemainingSeconds(data.remainingSeconds);
        if (data.questions && data.questions.length > 0) {
          setNavCategory(data.questions[0].category);
        } else if (configToUse && configToUse.defaultCategory) {
          setNavCategory(configToUse.defaultCategory);
        }
        // Start webcam stream
        initWebcam();
      } else if (data.examStatus === 'COMPLETED') {
        setFinalScore(data.finalScore);
        setQuestions(data.questions);
        setAnswers(data.answers || {});
        setScoreDetails(data.scoreDetails);
        if (data.questions && data.questions.length > 0) {
          setNavCategory(data.questions[0].category);
        } else if (configToUse && configToUse.defaultCategory) {
          setNavCategory(configToUse.defaultCategory);
        }
      }
    } catch (err) {
      console.error(err);
      showCustomAlert('Terjadi Kesalahan', err.message, 'error');
    }
  };

  useEffect(() => {
    fetchStatus();
    
    // Clean up webcam stream on unmount
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // Initialize webcam
  const initWebcam = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 } });
      setStream(mediaStream);
      setHasWebcam(true);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.warn('Webcam not allowed or unavailable:', err);
      setHasWebcam(false);
    }
  };

  // Assign stream to video element when it mounts in IN_PROGRESS mode
  useEffect(() => {
    if (examStatus === 'IN_PROGRESS' && videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [examStatus, stream]);

  // Capture image from webcam and upload
  const captureSnapshot = async () => {
    if (!videoRef.current || !canvasRef.current || !hasWebcam) return;

    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      
      // Draw video frame to canvas
      canvas.width = video.videoWidth || 320;
      canvas.height = video.videoHeight || 240;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      // Convert to base64 image
      const imageBase64 = canvas.toDataURL('image/jpeg', 0.7);

      // Upload snapshot to server
      await fetch('/api/exam/upload-snapshot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: imageBase64 }),
      });
      console.log('Proctoring snapshot uploaded successfully.');
    } catch (err) {
      console.error('Failed to capture snapshot:', err);
    }
  };

  // Snapshot timer (every 3 minutes)
  useEffect(() => {
    if (examStatus !== 'IN_PROGRESS') return;

    // Take initial snapshot after 10s
    const initialTimeout = setTimeout(captureSnapshot, 10000);

    // Regular interval every 3 minutes
    const interval = setInterval(captureSnapshot, 3 * 60 * 1000);

    return () => {
      clearTimeout(initialTimeout);
      clearInterval(interval);
    };
  }, [examStatus, hasWebcam]);

  // Countdown timer thread
  useEffect(() => {
    if (examStatus !== 'IN_PROGRESS') return;

    const timer = setInterval(() => {
      setRemainingSeconds(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          // Auto submit
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [examStatus]);

  // Synchronize server time every 30 seconds to prevent local clock manipulation
  useEffect(() => {
    if (examStatus !== 'IN_PROGRESS') return;

    const syncInterval = setInterval(async () => {
      try {
        const res = await fetch('/api/exam/status');
        if (res.ok) {
          const data = await res.json();
          if (data.examStatus === 'COMPLETED') {
            setExamStatus('COMPLETED');
            setFinalScore(data.finalScore);
            setScoreDetails(data.scoreDetails);
            setQuestions(data.questions);
            setAnswers(data.answers || {});
          } else if (data.examStatus === 'IN_PROGRESS') {
            setRemainingSeconds(data.remainingSeconds);
          }
        }
      } catch (err) {
        console.warn('Time sync error:', err);
      }
    }, 30000);

    return () => clearInterval(syncInterval);
  }, [examStatus]);

  // Proctoring: UI Lockout & Security features
  const lastViolationTimeRef = useRef(0);

  useEffect(() => {
    if (examStatus !== 'IN_PROGRESS') return;

    // 1. Disable Right-click
    const handleContextMenu = (e) => e.preventDefault();
    document.addEventListener('contextmenu', handleContextMenu);

    // 2. Disable Copy / Paste
    const handleCopyPaste = (e) => e.preventDefault();
    document.addEventListener('copy', handleCopyPaste);
    document.addEventListener('paste', handleCopyPaste);

    // 3. Disable DevTools keys (F12, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+U)
    const handleKeyDown = (e) => {
      if (
        e.key === 'F12' || 
        (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C')) || 
        (e.ctrlKey && e.key === 'u')
      ) {
        e.preventDefault();
        showCustomAlert(
          'Pelanggaran Integritas',
          'Fitur Developer Tools dinonaktifkan demi integritas ujian!',
          'warning'
        );
      }
    };
    document.addEventListener('keydown', handleKeyDown);

    // Function to handle logging violation to server with 2-second throttle
    const logViolation = async () => {
      const now = Date.now();
      if (now - lastViolationTimeRef.current < 2000) return;
      lastViolationTimeRef.current = now;

      try {
        const res = await fetch('/api/exam/log-violation', { method: 'POST' });
        const data = await res.json();
        if (data.success) {
          setViolations(data.tabViolations);
          setShowViolationModal(true);
        }
      } catch (err) {
        console.error('Failed to log violation:', err);
      }
    };

    // 4. Visibility API (Tab Change detection)
    const handleVisibilityChange = () => {
      if (document.hidden) {
        logViolation();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // 5. Window Blur (Dual Monitor & Focus Change detection)
    const handleWindowBlur = () => {
      logViolation();
    };
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleCopyPaste);
      document.removeEventListener('paste', handleCopyPaste);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [examStatus]);

  // Start exam action
  const handleStartExam = async () => {
    try {
      const res = await fetch('/api/exam/start', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setExamStatus('IN_PROGRESS');
        fetchStatus();
      } else {
        showCustomAlert('Gagal Memulai', data.message || 'Gagal memulai ujian.', 'error');
      }
    } catch (err) {
      showCustomAlert('Kesalahan Jaringan', 'Terjadi kesalahan saat menghubungi server.', 'error');
    }
  };

  // Auto save answer to server when clicked
  const handleSaveAnswer = async (questionId, selectedIndex) => {
    // Update local answers state
    setAnswers(prev => ({
      ...prev,
      [questionId]: selectedIndex
    }));
    
    setSavingStatus('saving');

    const sendSaveRequest = async (retries = 3) => {
      try {
        const res = await fetch('/api/exam/save-answer', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ questionId, selectedIndex }),
        });

        if (!res.ok) {
          throw new Error('Gagal menyimpan.');
        }

        setSavingStatus('saved');
        setTimeout(() => setSavingStatus('idle'), 1500);
      } catch (err) {
        if (retries > 0) {
          console.warn(`Save answer retrying... (${retries} attempts left)`);
          setTimeout(() => sendSaveRequest(retries - 1), 3000);
        } else {
          setSavingStatus('error');
        }
      }
    };

    sendSaveRequest();
  };

  // Submit exam manually
  const handleSubmitExam = async () => {
    const totalQuestions = questions.length;
    const answeredCount = Object.keys(answers).length;
    const unansweredCount = totalQuestions - answeredCount;

    const confirmMsg = `Apakah Anda yakin ingin mengakhiri ujian?\n\n` +
      `• Total Soal: ${totalQuestions}\n` +
      `• Sudah Dijawab: ${answeredCount}\n` +
      `• Belum Dijawab: ${unansweredCount}\n\n` +
      `Setelah disubmit, Anda tidak dapat mengubah jawaban lagi.`;

    const confirmed = await showCustomConfirm(
      'Konfirmasi Akhiri Ujian',
      confirmMsg,
      'Ya, Submit Sekarang',
      'Batal'
    );

    if (!confirmed) return;

    setExamStatus('LOADING');
    try {
      const res = await fetch('/api/exam/submit', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        // Stop webcam
        if (stream) {
          stream.getTracks().forEach(track => track.stop());
          setStream(null);
        }
        fetchStatus();
      } else {
        showCustomAlert('Gagal Mengirim', data.message || 'Gagal mengirimkan ujian.', 'error');
        setExamStatus('IN_PROGRESS');
      }
    } catch (err) {
      showCustomAlert('Kesalahan Koneksi', 'Kesalahan koneksi saat men-submit ujian.', 'error');
      setExamStatus('IN_PROGRESS');
    }
  };

  // Handle auto submit on time out
  const handleAutoSubmit = async () => {
    setExamStatus('LOADING');
    try {
      const res = await fetch('/api/exam/submit', { method: 'POST' });
      if (res.ok) {
        if (stream) {
          stream.getTracks().forEach(track => track.stop());
          setStream(null);
        }
        await showCustomAlert(
          'Waktu Ujian Habis',
          'Waktu ujian telah habis! Hasil ujian Anda telah disimpan secara otomatis.',
          'info'
        );
        fetchStatus();
      }
    } catch (err) {
      console.error('Failed to auto-submit exam:', err);
      fetchStatus();
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  // Format seconds to HH : MM : SS
  const formatTime = (sec) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${String(h).padStart(2, '0')} : ${String(m).padStart(2, '0')} : ${String(s).padStart(2, '0')}`;
  };

  // Question navigation helpers
  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  };

  // Print results helper
  const handlePrint = () => {
    window.print();
  };

  // LOADING SCREEN
  if (examStatus === 'LOADING') {
    return (
      <div className="flex-1 min-h-screen flex flex-col justify-center items-center bg-slate-50 text-slate-800 animate-in fade-in duration-300">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mb-4" />
        <p className="text-slate-500 font-medium animate-pulse">Menghubungkan ke server CBT...</p>
        {renderCustomDialog()}
      </div>
    );
  }

  // NOT STARTED SCREEN (INSTRUCTIONS)
  if (examStatus === 'NOT_STARTED') {
    return (
      <div className="flex-1 min-h-screen bg-gradient-to-br from-indigo-50/50 via-slate-50 to-blue-50/30 flex justify-center items-center p-4 py-12 animate-in fade-in duration-300">
        <div className="w-full max-w-4xl bg-white border border-slate-200/80 rounded-2xl p-6 md:p-10 shadow-xl shadow-slate-100/50 text-slate-650 transition-all duration-300">
          
          {/* Header */}
          <div className="border-b border-slate-100 pb-6 mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <span className="text-xs font-semibold text-emerald-600 uppercase tracking-widest bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100">
                Jadwal Ujian Aktif
              </span>
              <h1 className="text-2xl font-bold text-slate-850 mt-2">{currentConfig.instructionsTitle}</h1>
            </div>
            <button 
              onClick={handleLogout}
              className="text-xs bg-slate-100 hover:bg-slate-200 hover:text-slate-800 text-slate-600 font-semibold px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition-all shadow-sm active:scale-[0.98]"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          </div>

          {/* Guidelines */}
          <div className="space-y-4 text-sm leading-relaxed mb-8 text-slate-600">
            <p>Halo, <strong className="text-slate-850">{user?.name}</strong> ({user?.email}). Silakan baca dengan saksama seluruh ketentuan pelaksanaan Try Out CBT sebelum memulai ujian:</p>
            
            <ol className="list-decimal pl-5 space-y-3.5 text-slate-600">
              <li>
                <strong className="text-slate-800">Waktu Pengerjaan</strong>: Ujian terdiri dari {examType === 'CPNS' ? 'soal Seleksi Kompetensi Dasar (SKD)' : '100 soal pilihan ganda'} dengan durasi waktu <strong className="text-indigo-600">{currentConfig.durationText}</strong>. Waktu berjalan mundur di server.
              </li>
              <li>
                <strong className="text-slate-800">Akses Kamera (Webcam)</strong>: Ujian ini menggunakan sistem proctoring otomatis. Anda <span className="text-amber-600 font-semibold bg-amber-50 px-1.5 py-0.5 rounded">wajib memberikan izin akses kamera</span> sebelum ujian. Sistem akan mengambil foto secara berkala sebagai bukti audit integritas pengerjaan.
              </li>
              <li>
                <strong className="text-slate-800">Multiple Login Prevention</strong>: Akun Anda hanya dapat dibuka di satu perangkat/browser pada waktu yang sama. Login di perangkat lain akan memutus sesi ujian saat ini secara otomatis.
              </li>
              <li>
                <strong className="text-slate-800">Deteksi Perpindahan Layar & Monitor Ganda</strong>: Sistem mendeteksi jika Anda membuka tab baru, membuka aplikasi lain, meminimalkan browser, atau memindahkan kursor mouse ke <span className="text-rose-600 font-semibold">monitor kedua</span>. Pelanggaran ini akan dicatat dan dapat menggagalkan hasil ujian Anda.
              </li>
              <li>
                <strong className="text-slate-800">Pembatasan UI (Security Lock)</strong>: Selama ujian, klik kanan, blok teks, copy-paste, dan pintasan developer tools (F12) akan dinonaktifkan sepenuhnya.
              </li>
              <li>
                <strong className="text-slate-800">Aturan Penilaian</strong>: Ujian menggunakan pembobotan berbasis tingkat kesulitan per subtes tanpa sistem nilai minus:
                <div className="overflow-x-auto mt-3">
                  <table className="min-w-full divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden text-xs bg-white shadow-xs">
                    <thead>
                      <tr className="bg-slate-50 text-left font-semibold text-slate-600">
                        <th className="px-4 py-2.5 border-r border-slate-250/10">Subtes</th>
                        <th className="px-4 py-2.5">Poin per Benar</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-600">
                      {Object.entries(currentConfig.categories).map(([key, cat]) => (
                        <tr key={key} className="hover:bg-slate-50/50">
                          <td className="px-4 py-2 border-r border-slate-100 font-medium">{cat.fullName}</td>
                          <td className="px-4 py-2 text-slate-700 font-semibold">{cat.weight} Poin</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-3 text-xs text-slate-400">
                  * Batas nilai kelulusan (Passing Grade) adalah <strong className="text-slate-700 font-bold">{currentConfig.passingGrade}/100</strong>.
                </p>
              </li>
            </ol>
          </div>

          {/* Action button */}
          <div className="flex justify-end border-t border-slate-100 pt-6">
            <button
              onClick={handleStartExam}
              className="bg-emerald-600 hover:bg-emerald-700 hover:shadow-lg hover:shadow-emerald-600/20 text-white font-bold text-base px-8 py-3.5 rounded-xl transition-all hover:-translate-y-0.5 active:translate-y-0 flex items-center gap-2"
            >
              Saya Telah Membaca & Siap Memulai Ujian
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
          {renderCustomDialog()}
        </div>
      </div>
    );
  }

  // ACTIVE EXAM IN PROGRESS
  if (examStatus === 'IN_PROGRESS' && questions.length > 0) {
    const currentQuestion = questions[currentIndex];
    
    // Determine category display name dynamically
    const categoryDisplay = currentConfig.categories[currentQuestion?.category]?.fullName || currentQuestion?.category || 'Umum';

    return (
      <div className="flex-1 min-h-screen bg-slate-50 text-slate-800 select-none flex flex-col animate-in fade-in duration-300">
        {/* Hidden canvas for capturing video frames */}
        <canvas ref={canvasRef} className="hidden" />

        {/* Top Header */}
        <header className="bg-white/85 backdrop-blur-md border-b border-slate-200/80 py-3.5 px-6 flex flex-col md:flex-row justify-between items-center gap-4 sticky top-0 z-30 shadow-xs">
          {/* Logo & Info */}
          <div className="flex items-center gap-3">
            <div className="flex items-end h-6 w-6 overflow-hidden relative shrink-0">
              <div className={`absolute top-0 left-0 w-2.5 h-2.5 rounded-sm transform rotate-45 ${currentConfig.logoColors[0]}`} />
              <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-sm ${currentConfig.logoColors[1]}`} />
              <div className={`absolute bottom-0 left-0.5 w-2.5 h-4.5 rounded-sm ${currentConfig.logoColors[2]}`} />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-800 tracking-wide leading-none">{currentConfig.title}</h1>
              <span className="text-[10px] text-slate-455 font-medium">{currentConfig.subtitle}</span>
            </div>
          </div>

          {/* Proctoring camera view & Screen share view mockup */}
          <div className="flex items-center gap-3">
            {/* Camera Frame */}
            <div className="relative w-28 h-16 bg-slate-100 border border-slate-250/70 rounded-xl overflow-hidden flex flex-col items-center justify-center text-[10px] text-slate-400 shadow-inner">
              {hasWebcam ? (
                <video 
                  ref={videoRef} 
                  autoPlay 
                  playsInline 
                  muted 
                  className="w-full h-full object-cover" 
                />
              ) : (
                <>
                  <Camera className="w-5 h-5 mb-1 text-slate-400 animate-pulse" />
                  <span className="text-[9px]">Kamera Mati</span>
                </>
              )}
              <div className="absolute top-1.5 left-1.5 flex items-center gap-1 bg-black/60 px-1.5 py-0.5 rounded text-[8px] text-emerald-400 font-semibold font-mono">
                <div className="w-1 h-1 rounded-full bg-emerald-400 animate-ping" />
                CAM
              </div>
            </div>

            {/* Screen share Frame Mockup */}
            <div className="relative w-28 h-16 bg-slate-100 border border-slate-250/70 rounded-xl overflow-hidden flex flex-col items-center justify-center text-[10px] text-slate-400 shadow-inner">
              <Monitor className="w-5 h-5 mb-1 text-slate-400" />
              <span className="text-[9px]">Layar Utama</span>
              <div className="absolute top-1.5 left-1.5 flex items-center gap-1 bg-black/60 px-1.5 py-0.5 rounded text-[8px] text-slate-350 font-semibold font-mono">
                ACTIVE
              </div>
            </div>
          </div>

          {/* Timer and Submit Action */}
          <div className="flex items-center gap-4">
            <div className="bg-indigo-50/80 border border-indigo-100/50 px-5 py-2 rounded-xl flex items-center gap-2.5 min-w-[150px] justify-center shadow-xs">
              <Clock className="w-5 h-5 text-indigo-600 animate-pulse" />
              <span className="text-lg font-bold font-mono text-indigo-750 tracking-wider">
                {formatTime(remainingSeconds)}
              </span>
            </div>

            <button
              onClick={handleSubmitExam}
              className="bg-indigo-650 hover:bg-indigo-700 hover:shadow-lg hover:shadow-indigo-600/20 text-white font-bold text-sm py-2.5 px-5 rounded-xl active:scale-[0.98] transition-all flex items-center gap-2"
            >
              <Send className="w-4 h-4" />
              Submit Ujian
            </button>
          </div>
        </header>

        {/* Sync Status Banner */}
        {savingStatus !== 'idle' && (
          <div className="relative z-10">
            {savingStatus === 'saving' && (
              <div className="bg-blue-600 text-white text-xs py-1.5 px-4 text-center font-medium animate-pulse">
                Mengamankan jawaban Anda ke server...
              </div>
            )}
            {savingStatus === 'saved' && (
              <div className="bg-emerald-600 text-white text-xs py-1.5 px-4 text-center font-medium flex items-center justify-center gap-1">
                <CheckCircle className="w-3.5 h-3.5" />
                Jawaban berhasil disimpan otomatis.
              </div>
            )}
            {savingStatus === 'error' && (
              <div className="bg-rose-600 text-white text-xs py-1.5 px-4 text-center font-bold flex items-center justify-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 animate-bounce" />
                Gangguan Jaringan. Sistem mencoba menyimpan kembali di latar belakang...
              </div>
            )}
          </div>
        )}

        {/* Main Workspace split */}
        <main className="flex-1 grid grid-cols-1 lg:grid-cols-4 min-h-0 overflow-y-auto">
          {/* Question Display panel */}
          <div className="lg:col-span-3 bg-white p-6 md:p-8 flex flex-col justify-between min-h-[500px] border-r border-slate-200/80">
            <div>
              {/* Question Header Info */}
              <div className="flex justify-between items-center border-b border-slate-100 pb-4 mb-5">
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-slate-800">Soal #{currentIndex + 1}</span>
                  <span className="text-xs bg-slate-100 text-slate-700 font-semibold px-3 py-1 rounded-full border border-slate-200/80 uppercase tracking-wider">
                    {categoryDisplay}
                  </span>
                </div>
                <div className="text-xs text-slate-400 font-medium">
                  Bobot Soal: {currentConfig.categories[currentQuestion?.category]?.weight || '1.0'} Poin
                </div>
              </div>

              {/* Question Card */}
              <div className="bg-slate-50 border border-slate-200/60 rounded-2xl p-6 shadow-xs mb-6 min-h-[160px] relative overflow-hidden flex items-center">
                <p className="text-base md:text-lg leading-relaxed text-slate-800 font-semibold relative z-10">
                  {currentQuestion?.text}
                </p>
                <div className="absolute right-[-10px] bottom-[-20px] text-[120px] font-black text-slate-200/40 pointer-events-none select-none">
                  {String(currentIndex + 1).padStart(2, '0')}
                </div>
              </div>

              {/* Answer options */}
              <div className="space-y-3.5">
                {currentQuestion?.options.map((opt, idx) => {
                  const isChecked = answers[currentQuestion.id] === idx;
                  return (
                    <label
                      key={idx}
                      className={`flex items-center gap-4 border p-4.5 rounded-xl cursor-pointer transition-all duration-300 hover:-translate-y-0.5 select-none ${
                        isChecked
                          ? 'bg-indigo-50/70 border-indigo-500 text-indigo-950 shadow-xs'
                          : 'border-slate-200 bg-white hover:bg-slate-50/50 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q-${currentQuestion.id}`}
                        checked={isChecked}
                        onChange={() => handleSaveAnswer(currentQuestion.id, idx)}
                        className="w-4 h-4 accent-indigo-650 cursor-pointer shrink-0"
                      />
                      <span className="text-sm font-medium">
                        <strong className={`${isChecked ? 'text-indigo-600' : 'text-slate-500'} mr-1.5`}>{choiceLetters[idx]}.</strong> {opt}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Bottom Nav Buttons */}
            <div className="flex justify-between items-center border-t border-slate-100 pt-6 mt-8">
              <button
                onClick={handlePrev}
                disabled={currentIndex === 0}
                className="bg-white border border-slate-250 text-slate-700 font-semibold py-2.5 px-5 rounded-xl flex items-center gap-1.5 hover:bg-slate-50 transition-all disabled:opacity-30 disabled:pointer-events-none active:scale-[0.97]"
              >
                <ChevronLeft className="w-4 h-4" />
                Sebelumnya
              </button>

              {currentIndex === questions.length - 1 ? (
                <button
                  onClick={handleSubmitExam}
                  className="bg-indigo-600 text-white font-bold py-2.5 px-6 rounded-xl flex items-center gap-1.5 hover:bg-indigo-700 hover:shadow-md hover:shadow-indigo-600/10 transition-all active:scale-[0.97]"
                >
                  <Send className="w-4 h-4" />
                  Submit Ujian
                </button>
              ) : (
                <button
                  onClick={handleNext}
                  className="bg-indigo-600 text-white font-semibold py-2.5 px-6 rounded-xl flex items-center gap-1.5 hover:bg-indigo-500 hover:shadow-md hover:shadow-indigo-600/10 transition-all active:scale-[0.97]"
                >
                  Selanjutnya
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Sidebar Question Nav Grid */}
          <aside className="bg-slate-50/30 p-6 flex flex-col justify-between overflow-y-auto">
            <div>
              <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-3">Peta Soal</h2>
              
              {/* Category Tab Selector */}
              <div className={`grid gap-1 mb-4 bg-slate-100 p-1 rounded-xl ${Object.keys(currentConfig.categories).length === 3 ? 'grid-cols-3' : 'grid-cols-5'}`}>
                {Object.keys(currentConfig.categories).map((cat) => {
                  const isActive = navCategory === cat;
                  const tabName = currentConfig.categories[cat]?.label || cat;
                  
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setNavCategory(cat)}
                      title={cat}
                      className={`py-1.5 px-0.5 text-[9px] font-black rounded-lg transition-all text-center uppercase tracking-wider ${
                        isActive
                          ? 'bg-white text-indigo-700 shadow-xs'
                          : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50/50'
                      }`}
                    >
                      {tabName}
                    </button>
                  );
                })}
              </div>

              {/* Grid of Active Category questions */}
              <div className="grid grid-cols-5 gap-2.5 mb-6">
                {questions
                  .filter((q) => q.category === navCategory)
                  .map((q) => {
                    const absIndex = questions.findIndex((origQ) => origQ.id === q.id);
                    const isCurrent = absIndex === currentIndex;
                    const isAnswered = answers[q.id] !== undefined && answers[q.id] !== null;
                    
                    let buttonClass = "bg-white border-slate-200 text-slate-600 hover:border-slate-350 shadow-xs hover:bg-slate-50/50";
                    if (isAnswered) buttonClass = "bg-emerald-50 border-emerald-300 text-emerald-700 font-semibold shadow-xs hover:bg-emerald-100/50";
                    if (isCurrent) buttonClass = "bg-indigo-600 border-indigo-600 text-white font-bold ring-4 ring-indigo-100 shadow-md shadow-indigo-600/10";

                    return (
                      <button
                        key={q.id}
                        onClick={() => setCurrentIndex(absIndex)}
                        className={`h-10 rounded-xl text-xs font-mono border transition-all active:scale-[0.93] flex items-center justify-center ${buttonClass}`}
                      >
                        {absIndex + 1}
                      </button>
                    );
                  })}
              </div>
            </div>

            {/* Legend info */}
            <div className="border-t border-slate-200/80 pt-4 text-xs space-y-2.5 text-slate-500">
              <div className="flex items-center gap-2.5">
                <div className="w-4 h-4 bg-indigo-600 border border-indigo-500 rounded-md shadow-xs shadow-indigo-600/10" />
                <span className="font-semibold text-slate-700">Soal Aktif</span>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="w-4 h-4 bg-emerald-50 border border-emerald-300 rounded-md shadow-xs" />
                <span className="font-semibold text-slate-750">Sudah Dijawab</span>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="w-4 h-4 bg-white border border-slate-200 rounded-md shadow-xs" />
                <span className="font-semibold text-slate-750">Belum Dijawab</span>
              </div>
              <div className="pt-4 border-t border-slate-100 mt-2">
                <button
                  onClick={handleSubmitExam}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 hover:shadow-lg hover:shadow-indigo-600/20 text-white font-bold text-xs py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.97] cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  Akhiri & Submit Ujian
                </button>
              </div>
            </div>
          </aside>
        </main>

        {/* Tab Switch & Monitor Violation Modal Alert */}
        {showViolationModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex justify-center items-center p-4 animate-in fade-in duration-200">
            <div className="bg-white border border-red-200 p-7 rounded-2xl w-full max-w-md shadow-2xl text-center animate-in scale-in duration-200">
              <div className="mx-auto w-12 h-12 bg-rose-50 border border-rose-100 rounded-full flex items-center justify-center text-rose-600 mb-4 animate-bounce">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">Peringatan Keras Proctoring!</h3>
              <p className="text-sm text-slate-600 leading-relaxed mb-5">
                Sistem mendeteksi Anda keluar dari halaman ujian (membuka tab baru, meminimalkan browser, membuka aplikasi lain, atau berpindah ke monitor kedua). Pelanggaran Anda terekam di sistem!
              </p>
              <div className="bg-rose-50 border border-rose-100 p-3 rounded-xl text-rose-700 font-semibold text-sm mb-6 flex justify-center items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                Total Pelanggaran Deteksi: {violations} Kali
              </div>
              <button
                onClick={() => setShowViolationModal(false)}
                className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-3 rounded-xl shadow-lg shadow-rose-600/10 active:scale-[0.98] transition-all"
              >
                Kembali & Lanjutkan Ujian
              </button>
            </div>
          </div>
        )}
        {renderCustomDialog()}
      </div>
    );
  }

  // EXAM COMPLETED - RESULTS SHEET DISPLAY
  if (examStatus === 'COMPLETED') {
    const isPassed = finalScore >= 65;

    return (
      <div className="flex-1 bg-slate-50 text-slate-700 min-h-screen p-4 md:p-8 flex flex-col justify-start items-center animate-in fade-in duration-300">
        
        {/* Results Card */}
        <div className="w-full max-w-4xl bg-white border border-slate-200/80 rounded-2xl p-6 md:p-8 shadow-xl shadow-slate-100/50 relative overflow-hidden print:bg-white print:text-black print:shadow-none print:border-none print:p-0">
          
          {/* Top strip decorator */}
          <div className={`absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r print:hidden ${examType === 'CPNS' ? 'from-amber-500 via-indigo-650 to-slate-400' : 'from-red-500 via-blue-500 to-emerald-500'}`} />

          {/* Action header */}
          <div className="flex justify-between items-center border-b border-slate-100 pb-5 mb-8 print:hidden">
            <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-600" />
              Lembar Rekap Hasil Try Out - {currentConfig.title}
            </h1>
            <div className="flex items-center gap-3">
              <button
                onClick={handlePrint}
                className="bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold py-2 px-4 rounded-xl border border-slate-300 shadow-xs transition-all flex items-center gap-1.5 active:scale-[0.98]"
              >
                <Printer className="w-3.5 h-3.5 text-slate-500" />
                Cetak Hasil
              </button>
              <button
                onClick={handleLogout}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold py-2 px-4 rounded-xl border border-slate-200 shadow-xs transition-all flex items-center gap-1.5 active:scale-[0.98]"
              >
                <LogOut className="w-3.5 h-3.5 text-slate-500" />
                Keluar Portal
              </button>
            </div>
          </div>

          {/* Candidate Info Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-b border-slate-100 pb-6 mb-6 text-sm">
            <div className="space-y-1.5">
              <p><span className="text-slate-400 font-medium">Nama Peserta:</span> <strong className="text-slate-800 print:text-black">{user?.name}</strong></p>
              <p><span className="text-slate-400 font-medium">Alamat Email:</span> <span className="text-slate-600 print:text-black font-mono">{user?.email}</span></p>
              <p><span className="text-slate-400 font-medium">Status Akun:</span> <span className="text-slate-600 print:text-black">Terverifikasi</span></p>
            </div>
            <div className="space-y-1.5 md:text-right">
              <p><span className="text-slate-400 font-medium">Waktu Selesai:</span> <span className="text-slate-600 print:text-black font-mono">{new Date().toLocaleString('id-ID')}</span></p>
              <p><span className="text-slate-400 font-medium">Sistem Proctoring:</span> <span className="text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">Terekam & Diaudit</span></p>
            </div>
          </div>

          {/* Results Summary Box */}
          <div className="flex flex-col md:flex-row items-center gap-8 bg-slate-50 border border-slate-200/80 p-6 rounded-2xl mb-8 print:bg-slate-50 print:border-slate-350">
            {/* Score Big Circle Gauge */}
            <div className={`relative shrink-0 w-36 h-36 rounded-full flex flex-col items-center justify-center border-8 shadow-inner ${
              isPassed 
                ? 'border-emerald-500 bg-emerald-50/50 print:border-emerald-500' 
                : 'border-red-500 bg-red-50/50 print:border-red-500'
            }`}>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest leading-none mb-1">Skor Akhir</span>
              <span className={`text-4xl font-extrabold font-mono leading-none ${isPassed ? 'text-emerald-600' : 'text-rose-600'}`}>
                {finalScore}
              </span>
              <span className="text-[9px] text-slate-400 font-medium mt-1">Skala 100</span>
            </div>

            {/* Counts & Status */}
            <div className="flex-1 space-y-4">
              <div>
                <span className={`inline-block px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-2 ${
                  isPassed 
                    ? 'bg-emerald-100 text-emerald-800' 
                    : 'bg-rose-100 text-rose-800'
                }`}>
                  {isPassed ? `LULUS (Passing Grade >= ${currentConfig.passingGrade})` : `BELUM LULUS (Passing Grade < ${currentConfig.passingGrade})`}
                </span>
                <p className="text-xs text-slate-500 leading-relaxed max-w-xl">
                  {isPassed 
                    ? `Selamat! Hasil nilai simulasi CBT Anda telah mencapai/melebihi standar minimum kelulusan ${examType === 'CPNS' ? 'SKD CPNS' : 'TPA PHR'}. Pertahankan dan persiapkan diri menghadapi tes resmi.`
                    : `Hasil nilai simulasi CBT Anda belum mencapai skor minimal kelulusan ${currentConfig.passingGrade}. Manfaatkan pembahasan soal di bawah ini untuk mengidentifikasi kelemahan Anda.`
                  }
                </p>
              </div>

              {/* Mini Pills counts */}
              <div className="flex flex-wrap gap-3.5 text-xs font-semibold">
                <div className="bg-emerald-50 border border-emerald-250 px-3.5 py-1.5 rounded-lg text-emerald-700 flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Benar: {scoreDetails?.correctCount || 0}
                </div>
                <div className="bg-rose-50 border border-rose-250 px-3.5 py-1.5 rounded-lg text-rose-700 flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                  Salah: {scoreDetails?.wrongCount || 0}
                </div>
                <div className="bg-slate-100 border border-slate-200 px-3.5 py-1.5 rounded-lg text-slate-700 flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                  Kosong: {scoreDetails?.emptyCount || 0}
                </div>
              </div>
            </div>
          </div>

          {/* Subtest category stats bar chart list */}
          <div className="mb-8">
            <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-4">Analisis Kekuatan Subtes</h3>
            <div className="space-y-4">
              {scoreDetails && Object.entries(scoreDetails.categoryStats).map(([cat, stats], idx) => {
                const pct = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;
                
                // Colors based on Pertamina/harmony palette
                const barColors = ['bg-blue-500', 'bg-emerald-500', 'bg-purple-500', 'bg-indigo-500', 'bg-rose-500'];
                const colorClass = barColors[idx % barColors.length];

                const displayName = currentConfig.categories[cat]?.fullName || cat;

                return (
                  <div key={cat} className="space-y-1.5">
                     <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-slate-700 print:text-black">{displayName}</span>
                      <span className="font-mono text-slate-400 print:text-black">
                        {stats.correct} / {stats.total} Soal Benar ({pct}%)
                      </span>
                    </div>
                    {/* Progress Bar track */}
                    <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200 print:bg-slate-250">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ${colorClass}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Review toggle button */}
          <div className="border-t border-slate-100 pt-6 mt-8 flex justify-center print:hidden">
            <button
              onClick={() => setShowReview(!showReview)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-8 rounded-xl hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center gap-2 shadow-lg shadow-indigo-600/10"
            >
              {showReview ? 'Sembunyikan Kunci & Pembahasan' : 'Lihat Kunci & Pembahasan Soal'}
            </button>
          </div>

          {/* Review Pembahasan section */}
          {showReview && (
            <div className="mt-8 border-t border-slate-100 pt-6 space-y-6 print:block">
              <h3 className="text-lg font-bold text-slate-800 mb-4 print:text-black">Hasil Evaluasi Detail &amp; Pembahasan</h3>
              
              <div className="space-y-6">
                {questions.map((q) => {
                  const userAns = answers[q.id];
                  const isUserCorrect = userAns === q.correctIndex;
                  const isUserEmpty = userAns === undefined || userAns === null;

                  return (
                    <div key={q.id} className="bg-slate-50/50 border border-slate-200/80 rounded-2xl p-5 space-y-3.5 print:bg-white print:text-black print:border-slate-350">
                      <div className="flex justify-between items-start gap-4">
                        <span className="font-bold text-slate-700 print:text-black text-sm">Soal #{q.id} ({currentConfig.categories[q.category]?.fullName || q.category})</span>
                        
                        {/* Correctness badge */}
                        {isUserEmpty ? (
                          <span className="bg-slate-100 text-slate-500 text-[10px] font-bold px-2 py-0.5 rounded-full border border-slate-200">Kosong</span>
                        ) : isUserCorrect ? (
                          <span className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-full">Benar</span>
                        ) : (
                          <span className="bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-bold px-2 py-0.5 rounded-full">Salah</span>
                        )}
                      </div>

                      <p className="text-sm font-semibold text-slate-800 print:text-black leading-relaxed">{q.text}</p>

                      {/* Options rendering */}
                      <ul className="text-xs space-y-1.5 pl-3 list-disc text-slate-500 print:text-black">
                        {q.options.map((opt, oIdx) => {
                          const isCorrectKey = oIdx === q.correctIndex;
                          return (
                            <li 
                              key={oIdx} 
                              className={`${isCorrectKey ? 'text-emerald-750 font-bold print:text-emerald-700' : ''}`}
                            >
                              {choiceLetters[oIdx]}. {opt} {isCorrectKey && ' (Kunci)'}
                            </li>
                          );
                        })}
                      </ul>

                      {/* Candidate Answer / Keys comparison */}
                      <div className="text-xs space-y-1.5 bg-white p-4.5 rounded-xl border border-slate-200 shadow-xs print:bg-slate-50 print:border-slate-300">
                        <p>
                          <span className="text-slate-450">Jawaban Anda:</span>{' '}
                          {isUserEmpty ? (
                            <span className="text-slate-500 italic">Tidak Menjawab</span>
                          ) : (
                            <strong className={isUserCorrect ? 'text-emerald-700 font-bold' : 'text-rose-700 font-bold'}>
                              {choiceLetters[userAns]}. {q.options[userAns]}
                            </strong>
                          )}
                        </p>
                        <p>
                          <span className="text-slate-455">Kunci Jawaban:</span>{' '}
                          <strong className="text-emerald-750 font-bold">
                            {choiceLetters[q.correctIndex]}. {q.options[q.correctIndex]}
                          </strong>
                        </p>
                        <p className="mt-2.5 text-slate-600 print:text-black leading-relaxed border-t border-slate-100 pt-2.5">
                          <span className="text-slate-450 font-bold block mb-1">Penjelasan:</span>
                          {q.explanation || 'Tidak ada penjelasan khusus.'}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>
        {renderCustomDialog()}
      </div>
    );
  }

  return null;
}
