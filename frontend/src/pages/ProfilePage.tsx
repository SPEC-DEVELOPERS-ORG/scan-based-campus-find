import { useAuth } from '../auth/auth-context'

export function ProfilePage() {
  const { user } = useAuth()
  if (!user) return null

  return (
    <div className="space-y-1">
      <h1 className="text-2xl font-bold">{user.name}</h1>
      <p className="text-slate-600">{user.email}</p>
      <p className="text-sm">
        Role: <span className="font-medium">{user.role}</span>
      </p>
    </div>
  )
}
