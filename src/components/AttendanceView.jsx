import { useState, useMemo } from 'react'
import { Search, CheckCheck, Download, Loader2 } from 'lucide-react'

const STATUS_OPTIONS = [
  {
    value: 'Hadir',
    short: 'Hadir',
    active: 'bg-emerald-600 text-white border-emerald-600 shadow-sm',
    idle: 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300 hover:text-emerald-700',
  },
  {
    value: 'Tidak Hadir',
    short: 'Tidak Hadir',
    active: 'bg-rose-600 text-white border-rose-600 shadow-sm',
    idle: 'bg-white text-slate-600 border-slate-200 hover:border-rose-300 hover:text-rose-700',
  },
  {
    value: 'Lewat',
    short: 'Lewat',
    active: 'bg-amber-500 text-white border-amber-500 shadow-sm',
    idle: 'bg-white text-slate-600 border-slate-200 hover:border-amber-300 hover:text-amber-700',
  },
  {
    value: 'Bersebab',
    short: 'Bersebab',
    active: 'bg-indigo-600 text-white border-indigo-600 shadow-sm',
    idle: 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300 hover:text-indigo-700',
  },
]

export default function AttendanceView({
  students,
  classesMap,
  attendanceMap,
  savingIds,
  onSetStatus,
  onSaveNote,
  onMarkAllPresent,
  onExportCsv,
  bulkSaving,
}) {
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('ALL')
  const [draftNotes, setDraftNotes] = useState({})

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return students.filter((s) => {
      const matchesSearch =
        !q ||
        s.full_name.toLowerCase().includes(q) ||
        (s.student_code || '').toLowerCase().includes(q)
      if (!matchesSearch) return false
      if (filterStatus === 'ALL') return true
      const status = attendanceMap[s.id]?.status || 'BELUM'
      return status === filterStatus
    })
  }, [students, search, filterStatus, attendanceMap])

  const getNoteValue = (studentId) => {
    if (draftNotes[studentId] !== undefined) return draftNotes[studentId]
    return attendanceMap[studentId]?.note || ''
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
        <div className="flex flex-col sm:flex-row gap-2 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau kod murid..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
          >
            <option value="ALL">Semua Status</option>
            <option value="Hadir">Hadir</option>
            <option value="Tidak Hadir">Tidak Hadir</option>
            <option value="Lewat">Lewat</option>
            <option value="Bersebab">Bersebab</option>
            <option value="BELUM">Belum Direkod</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onMarkAllPresent}
            disabled={bulkSaving || students.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition"
          >
            {bulkSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCheck className="w-4 h-4" />
            )}
            Tandakan Semua Hadir
          </button>
          <button
            type="button"
            onClick={onExportCsv}
            disabled={students.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 disabled:opacity-50 transition"
          >
            <Download className="w-4 h-4" />
            Eksport CSV
          </button>
        </div>
      </div>

      {/* Table / List */}
      {filtered.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-500">
          Tiada murid dijumpai untuk tapisan semasa.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                <th className="py-3 px-4 w-10">#</th>
                <th className="py-3 px-4 min-w-[210px]">Nama Murid</th>
                <th className="py-3 px-4 min-w-[330px]">Status Kehadiran</th>
                <th className="py-3 px-4 min-w-[200px]">Catatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((student, idx) => {
                const record = attendanceMap[student.id]
                const currentStatus = record?.status || ''
                const isSaving = savingIds.has(student.id)
                const className = classesMap[student.class_id]?.name || '-'

                return (
                  <tr key={student.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-4 text-sm text-slate-400 font-medium">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm text-slate-900">
                          {student.full_name}
                        </span>
                        {isSaving && (
                          <Loader2 className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
                        )}
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                        {student.student_code && (
                          <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-600">
                            {student.student_code}
                          </span>
                        )}
                        <span>{className}</span>
                        <span>• {student.gender === 'P' ? 'Perempuan' : 'Lelaki'}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1.5">
                        {STATUS_OPTIONS.map((opt) => {
                          const isActive = currentStatus === opt.value
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => onSetStatus(student.id, opt.value)}
                              className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition ${
                                isActive ? opt.active : opt.idle
                              }`}
                            >
                              {opt.short}
                            </button>
                          )
                        })}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="text"
                        value={getNoteValue(student.id)}
                        onChange={(e) =>
                          setDraftNotes((prev) => ({
                            ...prev,
                            [student.id]: e.target.value,
                          }))
                        }
                        onBlur={(e) => {
                          const val = e.target.value.trim()
                          const prevSaved = attendanceMap[student.id]?.note || ''
                          if (val !== prevSaved && currentStatus) {
                            onSaveNote(student.id, currentStatus, val)
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.currentTarget.blur()
                        }}
                        placeholder={
                          currentStatus
                            ? 'Tambah catatan (Enter/keluar simpan)...'
                            : 'Pilih status dahulu'
                        }
                        disabled={!currentStatus}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 disabled:bg-slate-50 disabled:text-slate-400"
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
