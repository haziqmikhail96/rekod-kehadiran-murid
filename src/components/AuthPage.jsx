import { useState } from 'react'
import {
  ClipboardCheck,
  Mail,
  Lock,
  User,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function AuthPage() {
  const [mode, setMode] = useState('login')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const switchMode = (next) => {
    setMode(next)
    setError('')
    setSuccess('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      if (mode === 'login') {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
        if (signInError) {
          if (signInError.message.toLowerCase().includes('invalid login credentials')) {
            setError('Emel atau kata laluan tidak sah.')
          } else if (signInError.message.toLowerCase().includes('email not confirmed')) {
            setError('Sila sahkan emel anda terlebih dahulu sebelum log masuk.')
          } else {
            setError(signInError.message)
          }
        }
      } else {
        if (password.length < 6) {
          setError('Kata laluan mesti sekurang-kurangnya 6 aksara.')
          setLoading(false)
          return
        }
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              full_name: fullName.trim(),
            },
          },
        })
        if (signUpError) {
          setError(signUpError.message)
        } else if (!data.session) {
          setSuccess(
            'Akaun berjaya didaftarkan! Sila semak peti masuk emel anda untuk pengesahan sebelum log masuk.'
          )
          setMode('login')
          setPassword('')
        } else {
          setSuccess('Akaun berjaya didaftarkan dan anda sedang dilog masuk...')
        }
      }
    } catch (err) {
      setError(err.message || 'Ralat tidak dijangka berlaku.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f5f8f6] flex items-center justify-center p-4">
      <div className="w-full max-w-5xl grid md:grid-cols-2 rounded-3xl overflow-hidden shadow-xl shadow-emerald-950/10 bg-white">
        <section className="bg-[#d6f3e9] flex flex-col justify-between">
          <div className="p-6 md:p-12 text-emerald-950">
            <ClipboardCheck className="w-10 h-10 mb-5 text-emerald-700"/>
            <h1 className="text-3xl md:text-5xl font-bold tracking-tight leading-tight">Rekod Kehadiran Murid</h1>
            <p className="mt-4 text-emerald-900">Urus kelas, tandakan kehadiran dan semak laporan harian.</p>
          </div>
          <img src="/sekolah.svg" className="hidden md:block w-full" alt=""/>
        </section>
        <section className="p-6 sm:p-12 self-center">
          <h2 className="font-bold text-2xl mb-6">{mode === 'login' ? 'Selamat kembali' : 'Daftar sebagai guru'}</h2>
          <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50/70">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`py-3 text-sm font-semibold border-b-2 transition ${
                mode === 'login'
                  ? 'border-emerald-600 text-emerald-700 bg-white'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Log Masuk
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`py-3 text-sm font-semibold border-b-2 transition ${
                mode === 'register'
                  ? 'border-emerald-600 text-emerald-700 bg-white'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Daftar Akaun
            </button>
          </div>

          <form onSubmit={handleSubmit} className="pt-6 space-y-5">
            {error && (
              <div className="flex items-start gap-2.5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
            {success && (
              <div className="flex items-start gap-2.5 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{success}</span>
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label htmlFor="text" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Nama Penuh
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input id="text"
                  type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Contoh: Cikgu Nurul Aina"
                    className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-xs font-medium text-slate-700 mb-1.5">
                Alamat Emel
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@sekolah.edu.my"
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-medium text-slate-700 mb-1.5">
                Kata Laluan
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input id="password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 aksara"
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 transition shadow-sm"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === 'login' ? 'Log Masuk' : 'Daftar Sekarang'}
            </button>

            <div className="pt-2 border-t border-slate-100 flex items-start gap-2 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Akses kepada rekod murid memerlukan kelulusan pentadbir sekolah.
              </span>
            </div>
          </form>
        </section>
      </div>
    </div>
  )
}
