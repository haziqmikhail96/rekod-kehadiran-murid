import { Users, CheckCircle2, XCircle, Clock, FileText } from 'lucide-react'

export default function SummaryCards({ students, attendanceMap }) {
  const total = students.length
  let hadir = 0
  let tidakHadir = 0
  let lewat = 0
  let bersebab = 0

  for (const s of students) {
    const rec = attendanceMap[s.id]
    if (!rec) continue
    if (rec.status === 'Hadir') hadir++
    else if (rec.status === 'Tidak Hadir') tidakHadir++
    else if (rec.status === 'Lewat') lewat++
    else if (rec.status === 'Bersebab') bersebab++
  }

  const belum = total - (hadir + tidakHadir + lewat + bersebab)
  const pctHadir = total > 0 ? Math.round(((hadir + lewat) / total) * 100) : 0

  const cards = [
    {
      label: 'Jumlah Murid',
      value: total,
      sub: belum > 0 ? `${belum} belum direkod` : 'Semua telah direkod',
      icon: Users,
      accent: 'text-slate-700 bg-slate-100',
    },
    {
      label: 'Hadir',
      value: hadir,
      sub: `${pctHadir}% kehadiran`,
      icon: CheckCircle2,
      accent: 'text-emerald-700 bg-emerald-100',
      valueColor: 'text-emerald-700',
    },
    {
      label: 'Tidak Hadir',
      value: tidakHadir,
      sub: total > 0 ? `${Math.round((tidakHadir / total) * 100)}%` : '0%',
      icon: XCircle,
      accent: 'text-rose-700 bg-rose-100',
      valueColor: 'text-rose-700',
    },
    {
      label: 'Lewat',
      value: lewat,
      sub: 'Dikira hadir',
      icon: Clock,
      accent: 'text-amber-700 bg-amber-100',
      valueColor: 'text-amber-700',
    },
    {
      label: 'Bersebab',
      value: bersebab,
      sub: 'Sakit / urusan rasmi',
      icon: FileText,
      accent: 'text-indigo-700 bg-indigo-100',
      valueColor: 'text-indigo-700',
    },
  ]

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {cards.map((c) => {
        const Icon = c.icon
        return (
          <div
            key={c.label}
            className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                {c.label}
              </span>
              <span className={`p-1.5 rounded-lg ${c.accent}`}>
                <Icon className="w-4 h-4" />
              </span>
            </div>
            <div className={`text-2xl font-bold ${c.valueColor || 'text-slate-900'}`}>
              {c.value}
            </div>
            <div className="text-xs text-slate-500 mt-1">{c.sub}</div>
          </div>
        )
      })}
    </div>
  )
}
