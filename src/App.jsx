import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  ClipboardCheck,
  Users,
  BarChart3,
  ShieldCheck,
  Calendar,
  Loader2,
  CheckCircle2,
  AlertCircle,
  LogOut,
  UserX,
} from 'lucide-react'
import { supabase } from './lib/supabase'
import AuthPage from './components/AuthPage'
import SummaryCards from './components/SummaryCards'
import AttendanceView from './components/AttendanceView'
import StudentsView from './components/StudentsView'
import HistoryView from './components/HistoryView'
import AdminUsersView from './components/AdminUsersView'

function todayIso() {
  return new Date().toISOString().slice(0, 10)
}

export default function App() {
  const [authLoading, setAuthLoading] = useState(true)
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)

  const [tab, setTab] = useState('attendance')
  const [selectedDate, setSelectedDate] = useState(todayIso)
  const [selectedClassId, setSelectedClassId] = useState('ALL')
  const [classes, setClasses] = useState([])
  const [students, setStudents] = useState([])
  const [attendanceMap, setAttendanceMap] = useState({})
  const [loading, setLoading] = useState(false)
  const [savingIds, setSavingIds] = useState(new Set())
  const [bulkSaving, setBulkSaving] = useState(false)
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type })
    window.clearTimeout(window.__toastTimer)
    window.__toastTimer = window.setTimeout(() => setToast(null), 3000)
  }, [])

  const loadProfile = useCallback(async (userId) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, full_name, role, is_active')
      .eq('id', userId)
      .maybeSingle()

    if (error) {
      setProfile(null)
      return null
    }
    setProfile(data)
    return data
  }, [])

  useEffect(() => {
    let mounted = true

    supabase.auth.getSession().then(async ({ data: { session: initial } }) => {
      if (!mounted) return
      setSession(initial)
      if (initial?.user) {
        await loadProfile(initial.user.id)
      }
      setAuthLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      if (nextSession?.user) {
        // Defer profile query to avoid deadlocking auth state listener
        setTimeout(() => {
          loadProfile(nextSession.user.id)
        }, 0)
      } else {
        setProfile(null)
        setClasses([])
        setStudents([])
        setAttendanceMap({})
        setTab('attendance')
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [loadProfile])

  const classesMap = useMemo(
    () => Object.fromEntries(classes.map((c) => [c.id, c])),
    [classes]
  )

  const visibleStudents = useMemo(() => {
    if (selectedClassId === 'ALL') return students
    return students.filter((s) => String(s.class_id) === String(selectedClassId))
  }, [students, selectedClassId])

  const loadBaseData = useCallback(async () => {
    const [clsRes, stuRes] = await Promise.all([
      supabase.from('classes').select('*').order('name'),
      supabase.from('students').select('*').order('full_name'),
    ])
    if (clsRes.error) showToast('Gagal memuatkan kelas: ' + clsRes.error.message, 'error')
    if (stuRes.error) showToast('Gagal memuatkan murid: ' + stuRes.error.message, 'error')
    if (clsRes.data) setClasses(clsRes.data)
    if (stuRes.data) setStudents(stuRes.data)
  }, [showToast])

  const loadAttendance = useCallback(
    async (dateStr) => {
      const { data, error } = await supabase
        .from('attendance')
        .select('student_id, status, note')
        .eq('attendance_date', dateStr)

      if (error) {
        showToast('Gagal memuatkan kehadiran: ' + error.message, 'error')
        return
      }
      const map = {}
      for (const row of data || []) {
        map[row.student_id] = { status: row.status, note: row.note || '' }
      }
      setAttendanceMap(map)
    },
    [showToast]
  )

  useEffect(() => {
    if (!session?.user || !profile?.is_active) return
    const init = async () => {
      setLoading(true)
      await Promise.all([loadBaseData(), loadAttendance(selectedDate)])
      setLoading(false)
    }
    init()
  }, [session?.user?.id, profile?.is_active, loadBaseData])

  useEffect(() => {
    if (!session?.user || !profile?.is_active) return
    loadAttendance(selectedDate)
  }, [selectedDate, session?.user?.id, profile?.is_active, loadAttendance])

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  const upsertAttendance = async (studentId, status, note) => {
    setSavingIds((prev) => new Set(prev).add(studentId))
    setAttendanceMap((prev) => ({
      ...prev,
      [studentId]: { status, note },
    }))

    const { error } = await supabase.from('attendance').upsert(
      {
        student_id: studentId,
        attendance_date: selectedDate,
        status,
        note,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'student_id,attendance_date' }
    )

    setSavingIds((prev) => {
      const next = new Set(prev)
      next.delete(studentId)
      return next
    })

    if (error) {
      showToast('Gagal menyimpan rekod: ' + error.message, 'error')
      await loadAttendance(selectedDate)
    }
  }

  const handleSetStatus = async (studentId, status) => {
    const existingNote = attendanceMap[studentId]?.note || ''
    await upsertAttendance(studentId, status, existingNote)
  }

  const handleSaveNote = async (studentId, status, note) => {
    await upsertAttendance(studentId, status, note)
    showToast('Catatan disimpan')
  }

  const handleMarkAllPresent = async () => {
    if (visibleStudents.length === 0) return
    setBulkSaving(true)
    const now = new Date().toISOString()
    const payload = visibleStudents.map((s) => ({
      student_id: s.id,
      attendance_date: selectedDate,
      status: 'Hadir',
      note: attendanceMap[s.id]?.note || '',
      updated_at: now,
    }))

    const { error } = await supabase
      .from('attendance')
      .upsert(payload, { onConflict: 'student_id,attendance_date' })

    if (error) {
      showToast('Gagal mengemas kini semua murid: ' + error.message, 'error')
    } else {
      setAttendanceMap((prev) => {
        const next = { ...prev }
        for (const s of visibleStudents) {
          next[s.id] = { status: 'Hadir', note: prev[s.id]?.note || '' }
        }
        return next
      })
      showToast(`${visibleStudents.length} murid ditandakan Hadir`)
    }
    setBulkSaving(false)
  }

  const handleExportCsv = () => {
    const headers = ['Tarikh', 'Kod Murid', 'Nama Murid', 'Kelas', 'Jantina', 'Status', 'Catatan']
    const rows = visibleStudents.map((s) => {
      const rec = attendanceMap[s.id]
      return [
        selectedDate,
        s.student_code || '',
        `"${s.full_name.replace(/"/g, '""')}"`,
        `"${(classesMap[s.class_id]?.name || '').replace(/"/g, '""')}"`,
        s.gender,
        rec?.status || 'Belum Direkod',
        `"${(rec?.note || '').replace(/"/g, '""')}"`,
      ]
    })
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `kehadiran-${selectedDate}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleAddClass = async (name, teacher_name) => {
    const { data, error } = await supabase
      .from('classes')
      .insert({ name, teacher_name })
      .select()
      .single()
    if (error) {
      showToast('Gagal menambah kelas: ' + error.message, 'error')
      return false
    }
    setClasses((prev) => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)))
    showToast(`Kelas "${name}" ditambah`)
    return true
  }

  const handleDeleteClass = async (cls) => {
    if (!window.confirm(`Padam kelas "${cls.name}" beserta semua murid di dalamnya?`)) return
    const { error } = await supabase.from('classes').delete().eq('id', cls.id)
    if (error) {
      showToast('Gagal memadam kelas: ' + error.message, 'error')
      return
    }
    setClasses((prev) => prev.filter((c) => c.id !== cls.id))
    setStudents((prev) => prev.filter((s) => s.class_id !== cls.id))
    if (String(selectedClassId) === String(cls.id)) setSelectedClassId('ALL')
    showToast(`Kelas "${cls.name}" dipadam`)
  }

  const handleAddStudent = async (payload) => {
    const { data, error } = await supabase
      .from('students')
      .insert(payload)
      .select()
      .single()
    if (error) {
      showToast('Gagal menambah murid: ' + error.message, 'error')
      return false
    }
    setStudents((prev) =>
      [...prev, data].sort((a, b) => a.full_name.localeCompare(b.full_name))
    )
    showToast(`Murid "${data.full_name}" ditambah`)
    return true
  }

  const handleDeleteStudent = async (stu) => {
    if (!window.confirm(`Padam murid "${stu.full_name}"?`)) return
    const { error } = await supabase.from('students').delete().eq('id', stu.id)
    if (error) {
      showToast('Gagal memadam murid: ' + error.message, 'error')
      return
    }
    setStudents((prev) => prev.filter((s) => s.id !== stu.id))
    showToast(`Murid "${stu.full_name}" dipadam`)
  }

  // Auth loading state
  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-2 text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
        <span className="text-sm">Menyemak sesi log masuk...</span>
      </div>
    )
  }

  // Not logged in -> Auth Page
  if (!session) {
    return <AuthPage />
  }

  // Loading profile after sign-in
  if (!profile) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 px-4 text-center">
        <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
        <p className="text-sm text-slate-600">Memuatkan profil pengguna...</p>
        <button
          type="button"
          onClick={handleLogout}
          className="text-xs text-slate-500 underline hover:text-slate-800"
        >
          Log keluar
        </button>
      </div>
    )
  }

  // Deactivated account screen
  if (!profile.is_active) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-rose-200 p-8 text-center shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
            <UserX className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Akaun Dinyahaktifkan</h2>
          <p className="text-sm text-slate-600">
            Akaun <strong>{profile.email}</strong> buat masa ini dinyahaktifkan oleh
            pentadbir. Sila hubungi admin sekolah untuk mengaktifkan semula akses anda.
          </p>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800"
          >
            <LogOut className="w-4 h-4" />
            Log Keluar
          </button>
        </div>
      </div>
    )
  }

  const isAdmin = profile.role === 'admin'
  const navItems = [
    { id: 'attendance', label: 'Kehadiran Harian', icon: ClipboardCheck },
    { id: 'students', label: 'Urus Murid & Kelas', icon: Users },
    { id: 'history', label: 'Ringkasan', icon: BarChart3 },
    ...(isAdmin
      ? [{ id: 'admin', label: 'Urus Pengguna', icon: ShieldCheck }]
      : []),
  ]

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 leading-tight">
                Rekod Kehadiran Murid
              </h1>
              <p className="text-xs text-slate-500">
                Sistem kehadiran ringkas berasaskan Supabase & RLS
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {tab !== 'admin' && (
              <>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="pl-8 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                </div>

                <select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                >
                  <option value="ALL">Semua Kelas</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </>
            )}

            {/* User Pill + Logout */}
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="hidden sm:block text-right leading-tight">
                <div className="text-xs font-semibold text-slate-900">
                  {profile.full_name || profile.email}
                </div>
                <span
                  className={`inline-block text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded ${
                    isAdmin
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-indigo-100 text-indigo-700'
                  }`}
                >
                  {profile.role}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Log keluar"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-600 hover:text-rose-700 hover:border-rose-200 hover:bg-rose-50 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition whitespace-nowrap ${
                  active
                    ? 'border-emerald-600 text-emerald-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            )
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {loading && tab !== 'admin' ? (
          <div className="py-20 flex flex-col items-center justify-center text-slate-500 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
            <span className="text-sm">Memuatkan data kehadiran...</span>
          </div>
        ) : (
          <>
            {tab === 'attendance' && (
              <>
                <SummaryCards
                  students={visibleStudents}
                  attendanceMap={attendanceMap}
                />
                <AttendanceView
                  students={visibleStudents}
                  classesMap={classesMap}
                  attendanceMap={attendanceMap}
                  savingIds={savingIds}
                  onSetStatus={handleSetStatus}
                  onSaveNote={handleSaveNote}
                  onMarkAllPresent={handleMarkAllPresent}
                  onExportCsv={handleExportCsv}
                  bulkSaving={bulkSaving}
                />
              </>
            )}

            {tab === 'students' && (
              <StudentsView
                classes={classes}
                students={students}
                onAddClass={handleAddClass}
                onDeleteClass={handleDeleteClass}
                onAddStudent={handleAddStudent}
                onDeleteStudent={handleDeleteStudent}
              />
            )}

            {tab === 'history' && (
              <HistoryView
                students={students}
                classesMap={classesMap}
                selectedClassId={selectedClassId}
              />
            )}

            {tab === 'admin' && isAdmin && (
              <AdminUsersView
                currentUserId={profile.id}
                showToast={showToast}
              />
            )}
          </>
        )}
      </main>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50">
          <div
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-lg text-sm font-medium border ${
              toast.type === 'error'
                ? 'bg-rose-50 text-rose-800 border-rose-200'
                : 'bg-slate-900 text-white border-slate-800'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-600" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            )}
            {toast.message}
          </div>
        </div>
      )}
    </div>
  )
}
