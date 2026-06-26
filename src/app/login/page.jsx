'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Mail, ChevronRight, AlertCircle, ShieldAlert } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Gagal masuk. Silakan coba lagi.');
      }

      // Success - Redirect based on role
      if (data.user.role === 'ADMIN') {
        router.push('/admin');
      } else {
        router.push('/exam');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 min-h-screen flex flex-col justify-center items-center bg-radial from-slate-900 via-slate-950 to-black p-4 relative overflow-hidden">
      {/* Pertamina color accent glow circles */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-blue-600/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-emerald-600/10 blur-[120px] pointer-events-none" />
      <div className="absolute top-[40%] right-[20%] w-[300px] h-[300px] rounded-full bg-red-600/5 blur-[100px] pointer-events-none" />

      {/* Main card */}
      <div className="w-full max-w-md bg-white/5 backdrop-blur-md border border-white/10 p-8 rounded-2xl shadow-2xl relative z-10">
        
        {/* Pertamina Logo Styled Header */}
        <div className="flex flex-col items-center mb-8">
          <div className="flex items-center gap-2 mb-2">
            {/* Custom Pertamina-colored geometric logo mark */}
            <div className="flex items-end h-8 w-8 overflow-hidden relative">
              <div className="absolute top-0 left-0 w-3 h-3 bg-red-500 rounded-sm transform rotate-45" />
              <div className="absolute bottom-0 right-0 w-4 h-4 bg-emerald-500 rounded-sm" />
              <div className="absolute bottom-0 left-1 w-3 h-5 bg-blue-500 rounded-sm" />
            </div>
            <span className="text-xl font-bold tracking-wider text-white">PERTAMINA</span>
          </div>
          <p className="text-xs text-slate-400 uppercase tracking-widest text-center">Hulu Rokan - Magang TPA Try Out</p>
        </div>

        <h2 className="text-2xl font-bold text-white text-center mb-6">Portal CBT Online</h2>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 p-3 rounded-lg flex items-start gap-2.5 mb-6 text-red-400 text-sm">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label htmlFor="email" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Alamat Email Terdaftar
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                <Mail className="w-5 h-5" />
              </span>
              <input
                id="email"
                type="email"
                required
                disabled={loading}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-11 pr-4 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all text-sm disabled:opacity-50"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !email}
            className="w-full bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl py-3 px-4 font-semibold text-sm flex items-center justify-center gap-1.5 shadow-lg shadow-blue-500/20 hover:shadow-blue-500/30 transition-all disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98]"
          >
            {loading ? 'Memvalidasi...' : 'Masuk ke Ujian'}
            {!loading && <ChevronRight className="w-4 h-4" />}
          </button>
        </form>

        {/* Security Warning Notice */}
        <div className="mt-8 pt-6 border-t border-white/5 text-xs text-slate-400 space-y-3">
          <div className="flex gap-2 items-start bg-slate-900/40 p-3 rounded-lg border border-slate-800">
            <ShieldAlert className="w-4 h-4 text-yellow-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-300 mb-0.5">Keamanan Sistem Aktif:</p>
              <ul className="list-disc pl-3.5 space-y-1">
                <li>Satu akun hanya dapat aktif di satu perangkat.</li>
                <li>Ujian membutuhkan izin akses kamera web.</li>
                <li>Dilarang berpindah tab browser selama ujian.</li>
              </ul>
            </div>
          </div>
          <p className="text-center text-[10px] text-slate-500">
            CBT TPA PHR v1.0 © 2026 PT Pertamina Hulu Rokan.
          </p>
        </div>

      </div>
    </div>
  );
}
