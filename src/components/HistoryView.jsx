import { schoolDate, csvRow } from '../lib/records'
import { useEffect, useState, useMemo } from 'react'
import { Download, Loader2, BarChart3 } from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function HistoryView({ students, classesMap, selectedClassId }) {
  const [startDate, setStartDate] = useState(() => schoolDate(30))
  const [endDate, setEndDate] = useState(() => schoolDate())
  const [failed, setFailed] = useState(false)
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let active = true
    const load = async () => {
      setLoading(true)
      setFailed(false)
      const rows = []
      while (active) {
        const { data, error } = await supabase
          .from('attendance')
          .select('student_id, attendance_date, status, note')
          .gte('attendance_date', startDate)
          .lte('attendance_date', endDate)
          .order('attendance_date', { ascending: false })
          .order('student_id')
          .range(rows.length, rows.length + 499)
        if (!active) return
        if (error) {
          setFailed(true)
          setRecords([])
          break
        }
        rows.push(...data)
        if (data.length < 500) {
          setRecords(rows)
          break
        }
      }
      setLoading(false)
    }
    load()
    return () => {
      active = false
    }
  }, [startDate, endDate])

  const filteredStudents = useMemo(() => {
    if (selectedClassId === 'ALL') return students
    return students.filter((s) => String(s.class_id) === String(selectedClassId))
  }, [students, selectedClassId])

  const stats = useMemo(() => {
    const byStudent = {}
    for (const r of records) {
      if (!byStudent[r.student_id]) {
        byStudent[r.student_id] = {
          Hadir: 0,
          'Tidak Hadir': 0,
          Lewat: 0,
          Bersebab: 0,
          total: 0,
        }
      }
      if (byStudent[r.student_id][r.status] !== undefined) {
        byStudent[r.student_id][r.status]++
        byStudent[r.student_id].total++
      }
    }
    return filteredStudents.map((s) => {
      const st = byStudent[s.id] || {
        Hadir: 0,
        'Tidak Hadir': 0,
        Lewat: 0,
        Bersebab: 0,
        total: 0,
      }
      const pct =
        st.total > 0 ? Math.round(((st.Hadir + st.Lewat) / st.total) * 100) : null
      return { student: s, ...st, pct }
    })
  }, [filteredStudents, records])

  const exportSummaryCsv = () => {
    const headers = [
      'Kod Murid',
      'Nama Murid',
      'Kelas',
      'Hadir',
      'Lewat',
      'Bersebab',
      'Tidak Hadir',
      'Jumlah Rekod',
      'Peratus Kehadiran (%)',
    ]
    const rows = stats.map((item) => [
      item.student.student_code || '',
      item.student.full_name,
      (classesMap[item.student.class_id]?.name || ''),
      item.Hadir,
      item.Lewat,
      item.Bersebab,
      item['Tidak Hadir'],
      item.total,
      item.pct ?? '-',
    ])
    const csv = [headers.join(','), ...rows.map(csvRow)].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ringkasan-kehadiran-${startDate}-hingga-${endDate}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <BarChart3 className="w-4 h-4 text-emerald-600" />
          Ringkasan Kehadiran Mengikut Tempoh
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
          />
          <span className="text-xs text-slate-400">hingga</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
          />
          <button
            type="button"
            onClick={exportSummaryCsv}
            disabled={failed || loading || stats.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            CSV
          </button>
        </div>
      </div>

      {failed ? <p className="p-4 text-rose-700">Gagal memuatkan laporan. Semak tarikh dan sambungan.</p> : loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
          Memuatkan ringkasan...
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                <th className="py-3 px-4">Nama Murid</th>
                <th className="py-3 px-4">Kelas</th>
                <th className="py-3 px-4 text-center">Hadir</th>
                <th className="py-3 px-4 text-center">Lewat</th>
                <th className="py-3 px-4 text-center">Bersebab</th>
                <th className="py-3 px-4 text-center">Tidak Hadir</th>
                <th className="py-3 px-4 min-w-[160px]">Peratus Hadir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {stats.map((row) => {
                const barColor =
                  row.pct === null
                    ? 'bg-slate-200'
                    : row.pct >= 90
                    ? 'bg-emerald-500'
                    : row.pct >= 75
                    ? 'bg-amber-500'
                    : 'bg-rose-500'
                return (
                  <tr key={row.student.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {row.student.full_name}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {classesMap[row.student.class_id]?.name || '-'}
                    </td>
                    <td className="py-3 px-4 text-center font-medium text-emerald-700">
                      {row.Hadir}
                    </td>
                    <td className="py-3 px-4 text-center font-medium text-amber-700">
                      {row.Lewat}
                    </td>
                    <td className="py-3 px-4 text-center font-medium text-indigo-700">
                      {row.Bersebab}
                    </td>
                    <td className="py-3 px-4 text-center font-medium text-rose-700">
                      {row['Tidak Hadir']}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${barColor}`}
                            style={{ width: `${row.pct ?? 0}%` }}
                          />
                        </div>
                        <span className="text-xs font-semibold text-slate-700 w-10 text-right">
                          {row.pct === null ? '-' : `${row.pct}%`}
                        </span>
                      </div>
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
