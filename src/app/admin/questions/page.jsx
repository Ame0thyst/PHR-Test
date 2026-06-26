'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  HelpCircle, 
  Plus, 
  Upload, 
  Edit, 
  Trash2, 
  LogOut, 
  AlertTriangle, 
  CheckCircle,
  FileSpreadsheet,
  XCircle,
  Download,
  X
} from 'lucide-react';
import * as XLSX from 'xlsx';

const choiceLetters = ['A', 'B', 'C', 'D', 'E'];

export default function QuestionsManagement() {
  const router = useRouter();
  const [questions, setQuestions] = useState([]);
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterExamType, setFilterExamType] = useState('ALL');

  // Form Modals states
  const [showFormModal, setShowFormModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  
  // Single question form state
  const [editingId, setEditingId] = useState(null); // null means adding
  const [qText, setQText] = useState('');
  const [qCategory, setQCategory] = useState('Numerik');
  const [qOptions, setQOptions] = useState(['', '', '', '', '']);
  const [qCorrectIndex, setQCorrectIndex] = useState(0);
  const [qExplanation, setQExplanation] = useState('');
  const [qExamType, setQExamType] = useState('PHR');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // File import state
  const [importingFile, setImportingFile] = useState(null);
  const [importErrors, setImportErrors] = useState([]);
  const [importSuccess, setImportSuccess] = useState('');

  // Computed categories map based on db exams
  const categoriesByExam = {
    PHR: ['Numerik', 'Penalaran', 'Spasial', 'Verbal', 'Office'],
    CPNS: ['TWK', 'TIU', 'TKP']
  };
  
  exams.forEach(exam => {
    if (exam.categories) {
      categoriesByExam[exam.code] = exam.categories.split(',').map(c => c.trim()).filter(Boolean);
    }
  });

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

  const fetchQuestions = async () => {
    try {
      const res = await fetch('/api/admin/questions');
      if (!res.ok) {
        if (res.status === 403 || res.status === 401) {
          router.push('/login');
          return;
        }
        throw new Error('Gagal memuat bank soal.');
      }
      const data = await res.json();
      setQuestions(data.questions);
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
        }
      }
    } catch (err) {
      console.error('Fetch exams error:', err);
    }
  };

  useEffect(() => {
    fetchQuestions();
    fetchExams();
  }, []);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  const handleOpenAddModal = () => {
    setEditingId(null);
    setQText('');
    const defaultExam = exams[0]?.code || 'PHR';
    setQExamType(defaultExam);
    const defaultCats = categoriesByExam[defaultExam] || ['Numerik'];
    setQCategory(defaultCats[0] || 'Numerik');
    setQOptions(['', '', '', '', '']);
    setQCorrectIndex(0);
    setQExplanation('');
    setFormError('');
    setFormSuccess('');
    setShowFormModal(true);
  };

  const handleOpenEditModal = (q) => {
    setEditingId(q.id);
    setQText(q.text);
    setQCategory(q.category);
    // Support options if parsed from prisma JSON
    const optionsArray = Array.isArray(q.options) ? q.options : ['', '', '', '', ''];
    setQOptions([...optionsArray]);
    setQCorrectIndex(q.correctIndex);
    setQExplanation(q.explanation);
    setQExamType(q.examType || 'PHR');
    setFormError('');
    setFormSuccess('');
    setShowFormModal(true);
  };

  const handleOptionChange = (idx, value) => {
    const nextOpts = [...qOptions];
    nextOpts[idx] = value;
    setQOptions(nextOpts);
  };

  const handleSaveQuestion = async (e) => {
    e.preventDefault();
    if (!qText.trim()) return;

    // Check if options are filled
    const invalidOptions = qOptions.some(o => !o.trim());
    if (invalidOptions) {
      setFormError('Semua 5 pilihan jawaban harus diisi.');
      return;
    }

    setSubmitting(true);
    setFormError('');
    setFormSuccess('');

    const payload = {
      text: qText.trim(),
      options: qOptions.map(o => o.trim()),
      correctIndex: parseInt(qCorrectIndex, 10),
      explanation: qExplanation.trim(),
      category: qCategory,
      examType: qExamType,
    };

    try {
      let res;
      if (editingId) {
        // PUT for update
        res = await fetch('/api/admin/questions', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: editingId, ...payload }),
        });
      } else {
        // POST for create
        res = await fetch('/api/admin/questions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal menyimpan soal.');

      setFormSuccess(editingId ? 'Soal berhasil diperbarui.' : 'Soal berhasil ditambahkan.');
      fetchQuestions();
      setTimeout(() => {
        setShowFormModal(false);
      }, 1500);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteQuestion = async (id) => {
    const confirmed = await showCustomConfirm(
      'Hapus Soal Ujian',
      'Apakah Anda yakin ingin menghapus soal ini dari bank soal?\nTindakan ini akan menghapus soal secara permanen dari server.',
      'Ya, Hapus Soal',
      'Batal'
    );

    if (!confirmed) return;

    try {
      const res = await fetch(`/api/admin/questions?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        showCustomAlert('Berhasil', data.message, 'info');
        fetchQuestions();
      } else {
        showCustomAlert('Gagal', data.message || 'Gagal menghapus soal.', 'error');
      }
    } catch (err) {
      showCustomAlert('Kesalahan', 'Terjadi kesalahan jaringan saat menghapus.', 'error');
    }
  };

  // Client-side Excel/CSV File Parser using SheetJS
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImportingFile(file);
      setImportErrors([]);
      setImportSuccess('');
    }
  };

  const handleImportSubmit = async (e) => {
    e.preventDefault();
    if (!importingFile) return;

    setSubmitting(true);
    setImportErrors([]);
    setImportSuccess('');

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const dataStr = evt.target.result;
        const workbook = XLSX.read(dataStr, { type: 'binary' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        // Parse rows to JSON list of objects
        const rawRows = XLSX.utils.sheet_to_json(worksheet);

        if (rawRows.length === 0) {
          throw new Error('File kosong atau tidak dapat di-parse.');
        }

        const formattedQuestions = [];
        const errors = [];

        rawRows.forEach((row, idx) => {
          const rowNum = idx + 2; // header is row 1
          
          const text = row.text || row.soal || row.Soal || row.TEXT;
          const optA = row.optionA || row.A || row.a || row.OptionA;
          const optB = row.optionB || row.B || row.b || row.OptionB;
          const optC = row.optionC || row.C || row.c || row.OptionC;
          const optD = row.optionD || row.D || row.d || row.OptionD;
          const optE = row.optionE || row.E || row.e || row.OptionE;
          
          let rawKey = row.correctIndex !== undefined ? row.correctIndex : (row.kunci || row.Kunci || row.key || row.Key);
          let correctIndex = -1;

          if (rawKey !== undefined) {
            const keyStr = String(rawKey).trim().toUpperCase();
            if (keyStr === 'A' || keyStr === '0') correctIndex = 0;
            else if (keyStr === 'B' || keyStr === '1') correctIndex = 1;
            else if (keyStr === 'C' || keyStr === '2') correctIndex = 2;
            else if (keyStr === 'D' || keyStr === '3') correctIndex = 3;
            else if (keyStr === 'E' || keyStr === '4') correctIndex = 4;
          }

          const explanation = row.explanation || row.pembahasan || row.Pembahasan || row.Explanation || '';
          const category = row.category || row.kategori || row.Kategori || row.Category || 'Numerik';
          const examType = row.examType || row.tipeUjian || row.TipeUjian || row.EXAMTYPE || 'PHR';

          if (!text) {
            errors.push(`Baris ${rowNum}: Kolom Soal/Text kosong.`);
            return;
          }
          if (!optA || !optB || !optC || !optD || !optE) {
            errors.push(`Baris ${rowNum}: Salah satu pilihan jawaban (A-E) kosong.`);
            return;
          }
          if (correctIndex === -1) {
            errors.push(`Baris ${rowNum}: Kunci jawaban tidak valid (harus A, B, C, D, atau E).`);
            return;
          }

          formattedQuestions.push({
            text: String(text),
            options: [String(optA), String(optB), String(optC), String(optD), String(optE)],
            correctIndex,
            explanation: String(explanation),
            category: String(category).trim(),
            examType: String(examType).trim().toUpperCase(),
          });
        });

        if (errors.length > 0) {
          setImportErrors(errors);
          setSubmitting(false);
          return;
        }

        // Upload questions payload
        const res = await fetch('/api/admin/questions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ questions: formattedQuestions }),
        });

        const data = await res.json();
        
        if (!res.ok) {
          throw new Error(data.message || 'Gagal menyimpan hasil import.');
        }

        setImportSuccess(data.message);
        fetchQuestions();
        setTimeout(() => {
          setShowImportModal(false);
          setImportingFile(null);
          setImportSuccess('');
        }, 1500);

      } catch (err) {
        setImportErrors([err.message]);
      } finally {
        setSubmitting(false);
      }
    };

    reader.readAsBinaryString(importingFile);
  };

  const handleDownloadTemplate = () => {
    const templateData = [
      {
        soal: 'Contoh deret angka: 2, 4, 6, 8, ... Berapakah angka berikutnya?',
        A: '9',
        B: '10',
        C: '11',
        D: '12',
        E: '13',
        kunci: 'B',
        pembahasan: 'Deret ditambah 2 setiap langkah.',
        kategori: 'Numerik',
        examType: 'PHR'
      },
      {
        soal: 'Semua mobil memiliki roda. X adalah mobil. Maka...',
        A: 'X memiliki roda',
        B: 'X tidak memiliki roda',
        C: 'X mungkin beroda',
        D: 'X beroda empat',
        E: 'Semua salah',
        kunci: 'A',
        pembahasan: 'Logika deduktif silogisme.',
        kategori: 'Penalaran',
        examType: 'PHR'
      }
    ];

    const worksheet = XLSX.utils.json_to_sheet(templateData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Template Bank Soal');
    XLSX.writeFile(workbook, 'Template_Bank_Soal_CBT.xlsx');
  };

  if (loading) {
    return (
      <div className="flex-1 min-h-screen flex flex-col justify-center items-center bg-slate-50 text-slate-800 animate-in fade-in duration-300">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-650 mb-4" />
        <p className="text-slate-500 font-medium animate-pulse">Memuat Bank Soal...</p>
      </div>
    );
  }

  const filteredQuestions = filterExamType === 'ALL' 
    ? questions 
    : questions.filter(q => q.examType === filterExamType);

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
            <h1 className="text-base font-bold text-slate-855 tracking-wide leading-none">Dasbor Admin CBT</h1>
            <span className="text-[10px] text-slate-450 font-medium">Pertamina Hulu Rokan - Portal Bank Soal</span>
          </div>
        </div>

        {/* Links */}
        <div className="flex items-center gap-5 text-sm font-semibold">
          <Link href="/admin" className="text-slate-550 hover:text-indigo-600 pb-1.5 pt-1 px-1 transition-all">
            Live Monitor
          </Link>
          <Link href="/admin/questions" className="text-indigo-600 border-b-2 border-indigo-600 pb-1.5 pt-1 px-1 transition-all">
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
        
        {/* Title Action Bar */}
        <section className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-slate-200/80 p-5 rounded-2xl shadow-xs">
          <div>
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-widest flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-indigo-600 animate-pulse" />
              Kelola Bank Soal ({filteredQuestions.length} Soal)
            </h2>
            <p className="text-xs text-slate-450 mt-1">Anda dapat menambah, mengedit, menghapus, atau mengunggah bank soal dalam jumlah besar via file Excel.</p>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              onClick={handleOpenAddModal}
              className="bg-indigo-650 hover:bg-indigo-700 hover:shadow-lg hover:shadow-indigo-600/20 text-white font-bold text-xs py-2.5 px-4 rounded-xl flex items-center gap-1.5 transition-all active:scale-[0.98] shadow-md shadow-indigo-600/10 shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tambah Soal
            </button>

            <button
              onClick={() => {
                setImportErrors([]);
                setImportSuccess('');
                setShowImportModal(true);
              }}
              className="bg-emerald-600 hover:bg-emerald-700 hover:shadow-lg hover:shadow-emerald-600/20 text-white font-bold text-xs py-2.5 px-4 rounded-xl flex items-center gap-1.5 transition-all active:scale-[0.98] shadow-md shadow-emerald-600/10 shrink-0 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              Unggah Massal (.xlsx)
            </button>
          </div>
        </section>

        {/* Questions Table List */}
        <section className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
          {/* Exam Type Tabs */}
          <div className="flex border-b border-slate-250/60 bg-slate-50/50 p-4 gap-2 overflow-x-auto">
            <button
              onClick={() => setFilterExamType('ALL')}
              className={`py-1.5 px-4 text-xs font-bold rounded-lg transition-all shrink-0 cursor-pointer ${
                filterExamType === 'ALL'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50/50'
              }`}
            >
              Semua Soal ({questions.length})
            </button>
            {exams.map(exam => {
              const count = questions.filter(q => q.examType === exam.code).length;
              return (
                <button
                  key={exam.code}
                  onClick={() => setFilterExamType(exam.code)}
                  className={`py-1.5 px-4 text-xs font-bold rounded-lg transition-all shrink-0 cursor-pointer ${
                    filterExamType === exam.code
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50/50'
                  }`}
                >
                  {exam.name} ({count})
                </button>
              );
            })}
            {exams.length === 0 && (
              <>
                <button
                  onClick={() => setFilterExamType('PHR')}
                  className={`py-1.5 px-4 text-xs font-bold rounded-lg transition-all shrink-0 cursor-pointer ${
                    filterExamType === 'PHR'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50/50'
                  }`}
                >
                  PHR ({questions.filter(q => q.examType === 'PHR').length})
                </button>
                <button
                  onClick={() => setFilterExamType('CPNS')}
                  className={`py-1.5 px-4 text-xs font-bold rounded-lg transition-all shrink-0 cursor-pointer ${
                    filterExamType === 'CPNS'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50/50'
                  }`}
                >
                  CPNS ({questions.filter(q => q.examType === 'CPNS').length})
                </button>
              </>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-slate-650">
              <thead className="text-xs text-slate-455 uppercase bg-slate-50 border-b border-slate-200/80 font-bold">
                <tr>
                  <th className="px-6 py-4 w-16 text-center">No</th>
                  <th className="px-6 py-4 w-28 text-center">Tipe Ujian</th>
                  <th className="px-6 py-4 w-28 text-center">Kategori</th>
                  <th className="px-6 py-4">Soal & Pilihan Jawaban</th>
                  <th className="px-6 py-4 w-28 text-center">Kunci</th>
                  <th className="px-6 py-4 w-28 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredQuestions.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-10 text-center text-slate-400 italic">
                      Tidak ada soal untuk filter ini. Silakan tambah soal baru.
                    </td>
                  </tr>
                ) : (
                  filteredQuestions.map((q, idx) => {
                    const optionsArray = Array.isArray(q.options) ? q.options : [];
                    
                    let categoryDisplay = q.category;
                    if (q.category === 'Office') categoryDisplay = 'Ms. Office & Email';
                    if (q.category === 'Verbal') categoryDisplay = 'Verbal & Inggris';
                    if (q.category === 'Penalaran') categoryDisplay = 'Penalaran Logis';

                    return (
                      <tr key={q.id} className="hover:bg-slate-50/20 transition-colors align-top">
                        <td className="px-6 py-4 text-center font-bold text-slate-800 font-mono text-sm">{idx + 1}</td>
                        <td className="px-6 py-4 text-center">
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border block text-center uppercase tracking-wider ${
                            q.examType === 'CPNS'
                              ? 'bg-amber-50 border-amber-200 text-amber-800'
                              : 'bg-blue-50 border-blue-200 text-blue-800'
                          }`}>
                            {q.examType || 'PHR'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider block text-center">
                            {categoryDisplay}
                          </span>
                        </td>
                        <td className="px-6 py-4 space-y-2">
                          <div className="font-semibold text-slate-800 leading-relaxed text-sm">{q.text}</div>
                          {optionsArray.length > 0 && (
                            <ul className="text-xs space-y-1 pl-4 list-disc text-slate-500">
                              {optionsArray.map((opt, oIdx) => (
                                <li key={oIdx} className={oIdx === q.correctIndex ? 'text-emerald-700 font-bold' : ''}>
                                  <strong>{choiceLetters[oIdx]}.</strong> {opt} {oIdx === q.correctIndex && '(Kunci)'}
                                </li>
                              ))}
                            </ul>
                          )}
                          {q.explanation && (
                            <div className="text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-slate-600 mt-2">
                              <strong className="text-slate-700">Pembahasan:</strong> {q.explanation}
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 text-center font-bold text-emerald-750 font-mono text-base">
                          {choiceLetters[q.correctIndex]}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleOpenEditModal(q)}
                              className="p-2 bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-250 text-slate-450 hover:text-blue-600 rounded-xl transition-all shadow-xs cursor-pointer"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteQuestion(q.id)}
                              className="p-2 bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-250 text-slate-450 hover:text-rose-600 rounded-xl transition-all shadow-xs cursor-pointer"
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

      {/* Add/Edit Modal */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-center items-center p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200/80 rounded-2xl w-full max-w-2xl shadow-2xl p-6 relative max-h-[90vh] overflow-y-auto animate-in scale-in duration-200">
            <button 
              onClick={() => setShowFormModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-650 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-slate-800 mb-5 border-b border-slate-100 pb-3">
              {editingId ? 'Edit Soal Ujian' : 'Tambah Soal Ujian Baru'}
            </h3>

            {formError && (
              <div className="bg-rose-50 border border-rose-100 text-rose-700 p-3.5 rounded-xl text-xs mb-4 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span className="font-semibold">{formError}</span>
              </div>
            )}

            {formSuccess && (
              <div className="bg-emerald-50 border border-emerald-100 text-emerald-700 p-3.5 rounded-xl text-xs mb-4 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span className="font-semibold">{formSuccess}</span>
              </div>
            )}

            <form onSubmit={handleSaveQuestion} className="space-y-4 text-sm text-slate-700">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Tipe Ujian
                  </label>
                  <select
                    value={qExamType}
                    onChange={(e) => {
                      const newType = e.target.value;
                      setQExamType(newType);
                      const cats = categoriesByExam[newType] || ['Numerik'];
                      setQCategory(cats[0] || 'Numerik');
                    }}
                    className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-4 text-slate-850 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all cursor-pointer shadow-xs"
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

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Kategori Subtes
                  </label>
                  <select
                    value={qCategory}
                    onChange={(e) => setQCategory(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-4 text-slate-850 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all cursor-pointer shadow-xs"
                  >
                    {(categoriesByExam[qExamType] || categoriesByExam.PHR || ['Numerik']).map((cat) => (
                      <option key={cat} value={cat}>
                        {cat === 'Office' ? 'Ms. Office & Email' : 
                         cat === 'Verbal' ? 'Verbal & Inggris' : 
                         cat === 'Penalaran' ? 'Penalaran Logis' : cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Kunci Jawaban Benar
                  </label>
                  <select
                    value={qCorrectIndex}
                    onChange={(e) => setQCorrectIndex(parseInt(e.target.value, 10))}
                    className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-4 text-slate-850 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all cursor-pointer shadow-xs"
                  >
                    <option value="0">A</option>
                    <option value="1">B</option>
                    <option value="2">C</option>
                    <option value="3">D</option>
                    <option value="4">E</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Pertanyaan (Teks Soal)
                </label>
                <textarea
                  required
                  rows="3"
                  placeholder="Ketik soal di sini..."
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-slate-850 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all resize-none shadow-xs"
                />
              </div>

              {/* Options inputs */}
              <div className="space-y-3.5">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Pilihan Jawaban (A sampai E)
                </label>
                {qOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="font-black text-indigo-600 font-mono w-4 text-center">{choiceLetters[idx]}</span>
                    <input
                      type="text"
                      required
                      placeholder={`Pilihan ${choiceLetters[idx]}`}
                      value={opt}
                      onChange={(e) => handleOptionChange(idx, e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-4 text-slate-850 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all shadow-xs"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Penjelasan / Pembahasan
                </label>
                <textarea
                  rows="2"
                  placeholder="Tulis penjelasan singkat mengenai jawaban benar..."
                  value={qExplanation}
                  onChange={(e) => setQExplanation(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-slate-850 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all resize-none shadow-xs"
                />
              </div>

              <div className="flex gap-3 justify-end border-t border-slate-100 pt-4 mt-6">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs py-2.5 px-4 rounded-xl transition-all shadow-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2.5 px-5 rounded-xl transition-all disabled:opacity-50 shadow-md shadow-indigo-600/10 active:scale-[0.98]"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Upload/Import Massal Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-center items-center p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200/80 rounded-2xl w-full max-w-lg shadow-2xl p-6 relative animate-in scale-in duration-200">
            <button 
              onClick={() => setShowImportModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-650 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-slate-805 mb-2 flex items-center gap-2 border-b border-slate-100 pb-3">
              <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
              Unggah Bank Soal Massal
            </h3>
            <p className="text-xs text-slate-450 mb-5">Unggah bank soal baru sekaligus dari file Excel (.xlsx) atau CSV sesuai dengan templat kolom.</p>

            {importErrors.length > 0 && (
              <div className="bg-rose-50 border border-rose-100 text-rose-700 p-3.5 rounded-xl text-xs mb-4 max-h-40 overflow-y-auto space-y-1">
                <div className="font-bold flex items-center gap-1.5 mb-1 text-rose-800">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  Kesalahan Validasi Data:
                </div>
                {importErrors.map((err, i) => (
                  <p key={i}>{err}</p>
                ))}
              </div>
            )}

            {importSuccess && (
              <div className="bg-emerald-50 border border-emerald-100 text-emerald-700 p-3.5 rounded-xl text-xs mb-4 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span className="font-semibold">{importSuccess}</span>
              </div>
            )}

            <form onSubmit={handleImportSubmit} className="space-y-5 text-sm text-slate-700">
              <div className="border-2 border-dashed border-slate-250 hover:border-indigo-500/40 p-6 rounded-xl flex flex-col items-center justify-center bg-slate-50/50 transition-all relative">
                <Upload className="w-8 h-8 text-slate-400 mb-3" />
                <span className="text-xs font-bold text-slate-700 mb-1">
                  {importingFile ? importingFile.name : 'Pilih file Excel (.xlsx) atau CSV'}
                </span>
                <span className="text-[10px] text-slate-400">Maksimal ukuran file 5 MB</span>
                <input
                  type="file"
                  required
                  accept=".xlsx, .xls, .csv"
                  onChange={handleFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs text-slate-500 space-y-2 leading-relaxed">
                <span className="font-bold text-slate-750 block mb-1">Panduan Pengisian Kolom Excel:</span>
                <ul className="list-disc pl-4 space-y-1">
                  <li>Kolom wajib: <code className="text-indigo-650 font-bold">soal</code>, <code className="text-indigo-650 font-bold">A</code>, <code className="text-indigo-650 font-bold">B</code>, <code className="text-indigo-650 font-bold">C</code>, <code className="text-indigo-650 font-bold">D</code>, <code className="text-indigo-650 font-bold">E</code>, <code className="text-indigo-650 font-bold">kunci</code>.</li>
                  <li>Kolom opsional: <code className="text-indigo-650 font-bold">pembahasan</code>, <code className="text-indigo-650 font-bold">kategori</code>, <code className="text-indigo-650 font-bold">examType</code>.</li>
                  <li>Isi kolom <code className="text-indigo-650 font-bold">kunci</code> dengan huruf: <code className="text-emerald-700 font-bold font-mono">A, B, C, D, atau E</code>.</li>
                  <li>Kategori Subtes: Sesuai kategori subtes pada masing-masing ujian (e.g. <code className="text-slate-600">Numerik, Penalaran, Spasial, Verbal, Office</code> untuk PHR atau <code className="text-slate-600">TWK, TIU, TKP</code> untuk CPNS).</li>
                  <li>Tipe Ujian: Sesuai dengan jenis ujian yang terdaftar (e.g. <code className="text-slate-600">PHR</code>, <code className="text-slate-600">CPNS</code>, atau kode ujian baru yang telah Anda tambahkan).</li>
                </ul>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-between border-t border-slate-100 pt-4 mt-6">
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="text-indigo-650 hover:text-indigo-700 font-bold text-xs py-2.5 flex items-center gap-1 justify-center sm:justify-start transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Unduh File Template (.xlsx)
                </button>

                <div className="flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => { setShowImportModal(false); setImportingFile(null); }}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-750 font-bold text-xs py-2.5 px-4 rounded-xl transition-all shadow-xs"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !importingFile}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2.5 px-5 rounded-xl transition-all disabled:opacity-50 shadow-md shadow-indigo-600/10 active:scale-[0.98]"
                  >
                    {submitting ? 'Mengunggah...' : 'Unggah & Import'}
                  </button>
                </div>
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
                  <CheckCircle className="w-6 h-6" />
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
    </div>
  );
}
