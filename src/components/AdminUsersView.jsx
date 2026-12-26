import { useEffect, useState, useMemo, useCallback } from 'react'
import {
  ShieldCheck,
  Users,
  UserCheck,
  UserX,
  Search,
  Trash2,
  Loader2,
  RefreshCw,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function AdminUsersView({ currentUserId, showToast }) {
  const [profiles, setProfiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState(null)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('ALL')

  const loadProfiles = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, full_name, role, is_active, created_at')
      .order('created_at', { ascending: true })

    if (error) {
      showToast('Gagal memuatkan senarai pengguna: ' + error.message, 'error')
    } else if (data) {
      setProfiles(data)
    }
    setLoading(false)
  }, [showToast])

  useEffect(() => {
    loadProfiles()
  }, [loadProfiles])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return profiles.filter((p) => {
      const matchesSearch =
        !q ||
        (p.full_name || '').toLowerCase().includes(q) ||
        (p.email || '').toLowerCase().includes(q)
      const matchesRole = roleFilter === 'ALL' || p.role === roleFilter
      return matchesSearch && matchesRole
    })
  }, [profiles, search, roleFilter])

  const stats = useMemo(() => {
    const total = profiles.length
    const admins = profiles.filter((p) => p.role === 'admin').length
    const active = profiles.filter((p) => p.is_active).length
    const inactive = total - active
    return { total, admins, teachers: total - admins, active, inactive }
  }, [profiles])

  const handleRoleChange = async (profile, newRole) => {
    if (profile.id === currentUserId) {
      showToast('Anda tidak boleh menurunkan peranan akaun sendiri.', 'error')
      return
    }
    setUpdatingId(profile.id)
    const { error } = await supabase
      .from('profiles')
      .update({ role: newRole })
      .eq('id', profile.id)

    if (error) {
      showToast('Gagal menukar peranan: ' + error.message, 'error')
    } else {
      setProfiles((prev) =>
        prev.map((p) => (p.id === profile.id ? { ...p, role: newRole } : p))
      )
      showToast(`Peranan "${profile.full_name || profile.email}" ditukar ke ${newRole}`)
    }
    setUpdatingId(null)
  }

  const handleToggleActive = async (profile) => {
    if (profile.id === currentUserId) {
      showToast('Anda tidak boleh menyahaktifkan akaun sendiri.', 'error')
      return
    }
    const nextActive = !profile.is_active
    setUpdatingId(profile.id)
    const { error } = await supabase
      .from('profiles')
      .update({ is_active: nextActive })
      .eq('id', profile.id)

    if (error) {
      showToast('Gagal menukar status akaun: ' + error.message, 'error')
    } else {
      setProfiles((prev) =>
        prev.map((p) => (p.id === profile.id ? { ...p, is_active: nextActive } : p))
      )
      showToast(
        nextActive
          ? `Akaun "${profile.full_name || profile.email}" diaktifkan`
          : `Akaun "${profile.full_name || profile.email}" dinyahaktifkan`
      )
    }
    setUpdatingId(null)
  }

  const handleDeleteProfile = async (profile) => {
    if (profile.id === currentUserId) {
      showToast('Anda tidak boleh memadam akaun sendiri.', 'error')
      return
    }
    if (
      !window.confirm(
        `Padam profil "${profile.full_name || profile.email}" daripada sistem?`
      )
    )
      return
    setUpdatingId(profile.id)
    const { error } = await supabase.from('profiles').delete().eq('id', profile.id)
    if (error) {
      showToast('Gagal memadam profil: ' + error.message, 'error')
    } else {
      setProfiles((prev) => prev.filter((p) => p.id !== profile.id))
      showToast(`Profil "${profile.full_name || profile.email}" dipadam`)
    }
    setUpdatingId(null)
  }

  const summaryCards = [
    {
      label: 'Jumlah Pengguna',
      value: stats.total,
      icon: Users,
      accent: 'text-slate-700 bg-slate-100',
    },
    {
      label: 'Admin',
      value: stats.admins,
      icon: ShieldCheck,
      accent: 'text-emerald-700 bg-emerald-100',
      valueColor: 'text-emerald-700',
    },
    {
      label: 'Guru',
      value: stats.teachers,
      icon: UserCheck,
      accent: 'text-indigo-700 bg-indigo-100',
      valueColor: 'text-indigo-700',
    },
    {
      label: 'Akaun Nyahaktif',
      value: stats.inactive,
      icon: UserX,
      accent: 'text-rose-700 bg-rose-100',
      valueColor: stats.inactive > 0 ? 'text-rose-700' : 'text-slate-900',
    },
  ]

  return (
    <div className="space-y-5">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {summaryCards.map((c) => {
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
            </div>
          )
        })}
      </div>

      {/* Info Banner */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start gap-3 text-sm text-emerald-900">
        <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold">Panel Admin Dilindungi RLS:</span> Hanya
          pengguna dengan peranan <code className="font-mono text-xs bg-emerald-100 px-1.5 py-0.5 rounded">admin</code>{' '}
          boleh melihat dan mengurus semua akaun. Pengguna yang dinyahaktifkan akan
          disekat serta-merta daripada membaca atau mengubah data kehadiran.
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="flex flex-col sm:flex-row gap-2 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama atau emel pengguna..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            >
              <option value="ALL">Semua Peranan</option>
              <option value="admin">Admin</option>
              <option value="guru">Guru</option>
            </select>
          </div>
          <button
            type="button"
            onClick={loadProfiles}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Muat Semula
          </button>
        </div>

        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
            Memuatkan senarai pengguna...
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Tiada pengguna dijumpai.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  <th className="py-3 px-4">Pengguna</th>
                  <th className="py-3 px-4">Peranan</th>
                  <th className="py-3 px-4">Status Akaun</th>
                  <th className="py-3 px-4">Tarikh Daftar</th>
                  <th className="py-3 px-4 text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((p) => {
                  const isSelf = p.id === currentUserId
                  const isBusy = updatingId === p.id
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-900">
                            {p.full_name || '-'}
                          </span>
                          {isSelf && (
                            <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">
                              Anda
                            </span>
                          )}
                          {isBusy && (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                          )}
                        </div>
                        <div className="text-xs text-slate-500">{p.email}</div>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={p.role}
                          disabled={isSelf || isBusy}
                          onChange={(e) => handleRoleChange(p, e.target.value)}
                          className="px-2.5 py-1.5 text-xs font-medium border border-slate-200 rounded-lg bg-white disabled:bg-slate-50 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                        >
                          <option value="admin">Admin</option>
                          <option value="guru">Guru</option>
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          disabled={isSelf || isBusy}
                          onClick={() => handleToggleActive(p)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition disabled:opacity-60 ${
                            p.is_active
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              p.is_active ? 'bg-emerald-600' : 'bg-rose-600'
                            }`}
                          />
                          {p.is_active ? 'Aktif' : 'Nyahaktif'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500">
                        {p.created_at
                          ? new Date(p.created_at).toLocaleDateString('ms-MY', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })
                          : '-'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          disabled={isSelf || isBusy}
                          onClick={() => handleDeleteProfile(p)}
                          title={
                            isSelf
                              ? 'Tidak boleh memadam akaun sendiri'
                              : 'Padam profil pengguna'
                          }
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
