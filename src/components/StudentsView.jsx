import { useState } from 'react'
import { Plus, Trash2, GraduationCap, UserPlus } from 'lucide-react'

export default function StudentsView({
  classes,
  students,
  onAddClass,
  onDeleteClass,
  onAddStudent,
  onDeleteStudent,
}) {
  const [className, setClassName] = useState('')
  const [teacherName, setTeacherName] = useState('')
  const [studentName, setStudentName] = useState('')
  const [studentCode, setStudentCode] = useState('')
  const [gender, setGender] = useState('L')
  const [classId, setClassId] = useState(classes[0]?.id ? String(classes[0].id) : '')
  const [submitting, setSubmitting] = useState(false)

  const handleClassSubmit = async (e) => {
    e.preventDefault()
    if (!className.trim()) return
    setSubmitting(true)
    const ok = await onAddClass(className.trim(), teacherName.trim())
    if (ok) {
      setClassName('')
      setTeacherName('')
    }
    setSubmitting(false)
  }

  const handleStudentSubmit = async (e) => {
    e.preventDefault()
    const targetClassId = classId || (classes[0]?.id ? String(classes[0].id) : '')
    if (!studentName.trim() || !targetClassId) return
    setSubmitting(true)
    const ok = await onAddStudent({
      class_id: Number(targetClassId),
      full_name: studentName.trim(),
      student_code: studentCode.trim(),
      gender,
    })
    if (ok) {
      setStudentName('')
      setStudentCode('')
      setGender('L')
    }
    setSubmitting(false)
  }

  const classesMap = Object.fromEntries(classes.map((c) => [c.id, c]))

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* Forms Column */}
      <div className="space-y-5">
        <form
          onSubmit={handleClassSubmit}
          className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3"
        >
          <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
            <GraduationCap className="w-4 h-4 text-emerald-600" />
            Tambah Kelas Baru
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Nama Kelas
            </label>
            <input
              type="text"
              required
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              placeholder="Contoh: 5 Cemerlang"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Nama Guru Kelas (pilihan)
            </label>
            <input
              type="text"
              value={teacherName}
              onChange={(e) => setTeacherName(e.target.value)}
              placeholder="Contoh: Cikgu Aisyah"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 transition"
          >
            <Plus className="w-4 h-4" />
            Simpan Kelas
          </button>
        </form>

        <form
          onSubmit={handleStudentSubmit}
          className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3"
        >
          <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
            <UserPlus className="w-4 h-4 text-emerald-600" />
            Tambah Murid Baru
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Kelas
            </label>
            <select
              required
              value={classId || (classes[0]?.id ? String(classes[0].id) : '')}
              onChange={(e) => setClassId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            >
              {classes.length === 0 && <option value="">Tiada kelas</option>}
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Nama Penuh Murid
            </label>
            <input
              type="text"
              required
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Contoh: Muhammad Adam bin Ali"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Kod Murid
              </label>
              <input
                type="text"
                value={studentCode}
                onChange={(e) => setStudentCode(e.target.value)}
                placeholder="C001"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Jantina
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
              >
                <option value="L">Lelaki</option>
                <option value="P">Perempuan</option>
              </select>
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting || classes.length === 0}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition"
          >
            <Plus className="w-4 h-4" />
            Simpan Murid
          </button>
        </form>
      </div>

      {/* Lists Column */}
      <div className="lg:col-span-2 space-y-5">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Senarai Kelas ({classes.length})
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            {classes.length === 0 ? (
              <p className="p-6 text-sm text-slate-500 text-center">
                Belum ada kelas. Sila tambah kelas baru.
              </p>
            ) : (
              classes.map((c) => {
                const count = students.filter((s) => s.class_id === c.id).length
                return (
                  <div
                    key={c.id}
                    className="px-4 py-3 flex items-center justify-between hover:bg-slate-50"
                  >
                    <div>
                      <div className="text-sm font-medium text-slate-900">
                        {c.name}{' '}
                        <span className="text-xs font-normal text-slate-500">
                          • {count} murid
                        </span>
                      </div>
                      {c.teacher_name && (
                        <div className="text-xs text-slate-500">{c.teacher_name}</div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteClass(c)}
                      title="Padam kelas"
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )
              })
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Senarai Murid ({students.length})
            </h3>
          </div>
          <div className="overflow-x-auto max-h-[420px]">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="py-2.5 px-4">Kod</th>
                  <th className="py-2.5 px-4">Nama Murid</th>
                  <th className="py-2.5 px-4">Kelas</th>
                  <th className="py-2.5 px-4 text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {students.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-500">
                      {s.student_code || '-'}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-900">
                      {s.full_name}
                      <span className="ml-2 text-xs font-normal text-slate-400">
                        ({s.gender})
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">
                      {classesMap[s.class_id]?.name || '-'}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteStudent(s)}
                        title="Padam murid"
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
