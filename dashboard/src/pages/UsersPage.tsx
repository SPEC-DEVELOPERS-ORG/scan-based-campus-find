import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../auth/auth-context'
import { api, type Role, type User } from '../lib/api'

const ROLES: Role[] = ['STUDENT', 'STAFF', 'ADMIN']

export function UsersPage() {
  const { user: me } = useAuth()
  const [users, setUsers] = useState<User[]>([])
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(() => {
    api<{ users: User[] }>('/users')
      .then(({ users }) => setUsers(users))
      .catch((err: Error) => setError(err.message))
  }, [])

  useEffect(load, [load])

  async function changeRole(id: string, role: Role) {
    try {
      await api(`/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) })
      load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Users</h1>
      {error && <p className="text-red-600">{error}</p>}
      <table className="w-full overflow-hidden rounded-xl bg-white text-left text-sm shadow-sm">
        <thead className="bg-slate-100 text-slate-600">
          <tr>
            <th className="px-4 py-2">Name</th>
            <th className="px-4 py-2">Email</th>
            <th className="px-4 py-2">Role</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="border-t border-slate-100">
              <td className="px-4 py-2">{u.name}</td>
              <td className="px-4 py-2">{u.email}</td>
              <td className="px-4 py-2">
                <select
                  value={u.role}
                  disabled={u.id === me?.id}
                  onChange={(e) => changeRole(u.id, e.target.value as Role)}
                  className="rounded border border-slate-300 px-2 py-1"
                >
                  {ROLES.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
