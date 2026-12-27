import { useState } from 'react'
import { ClipboardCheck } from 'lucide-react'
import AttendanceView from './AttendanceView'
import SummaryCards from './SummaryCards'
import { schoolDate, csvRow } from '../lib/records'

const students = ['Aina Sofea', 'Amir Hakim', 'Daniel Lim', 'Kavitha Devi', 'Nur Hana', 'Syafiq Ali'].map((full_name, id) =>
  ({ id: id + 1, full_name, class_id: 1, student_code: 'M00' + (id + 1), gender: 'PLLPPL'[id] }))

export default function Demo() {
  const [date, setDate] = useState(() => schoolDate())
  const [days, setDays] = useState({})
  const records = days[date] || {}
  const save = (changes) => setDays(prev => ({...prev, [date]: {...prev[date], ...changes}}))
  function exportCsv() {
    const rows = students.map(({id, full_name}) =>
      csvRow([date, full_name, records[id]?.status || 'Belum Direkod', records[id]?.note]))
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([['Tarikh,Nama,Status,Catatan', ...rows].join('\n')], {type:'text/csv'}))
    a.download = 'demo-' + date + '.csv'
    a.click()
    URL.revokeObjectURL(a.href)
  }
  return <main className="max-w-6xl mx-auto p-4 sm:p-8 space-y-5">
    <header className="rounded-2xl bg-[#d6f3e9] bg-right-bottom bg-no-repeat bg-contain p-6 sm:py-10 sm:bg-[url('/sekolah.svg')]">
      <div className="flex items-center gap-2 font-bold text-emerald-800"><ClipboardCheck/> 4 Amanah · Demo</div>
      <h1 className="text-2xl sm:text-3xl font-bold my-3">Rekod Kehadiran Murid</h1>
      <input type="date" className="rounded-lg px-3 py-2" aria-label="Tarikh" value={date} onChange={e => e.target.value && setDate(e.target.value)}/>
    </header>
    <p className="text-sm text-slate-600">Data contoh sahaja. Perubahan hilang apabila halaman dimuat semula. Jangan masukkan maklumat sebenar.</p>
    <SummaryCards students={students} attendanceMap={records}/>
    <AttendanceView key={date} students={students} classesMap={{1:{name:'4 Amanah'}}} attendanceMap={records}
      savingIds={new Set()} onSetStatus={(id,status) => save({[id]:{...records[id],status}})}
      onSaveNote={(id,status,note) => save({[id]:{status,note}})}
      onMarkAllPresent={() => save(Object.fromEntries(students.map(({id}) => [id,{...records[id],status:'Hadir'}])))}
      onExportCsv={exportCsv}/>
  </main>
}
