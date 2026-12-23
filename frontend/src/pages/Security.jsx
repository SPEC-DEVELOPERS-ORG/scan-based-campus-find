import { useState } from 'react'
import QRCode from 'qrcode'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import TextInput from '../components/TextInput.jsx'
import { authApi } from '../api'
import { useAuth } from '../context/useAuth.js'

export default function Security() {
  const { user, refresh, updateUser } = useAuth()
  const [setup, setSetup] = useState(null)
  const [qr, setQr] = useState('')
  const [code, setCode] = useState('')
  const [recoveryCode, setRecoveryCode] = useState('')
  const [password, setPassword] = useState('')
  const [recoveryCodes, setRecoveryCodes] = useState([])
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const run = async (action) => { setError(''); setMessage(''); try { await action() } catch (e) { setError(e.message || 'Request failed') } }
  const begin = () => run(async () => { const info = await authApi.startMfa(); setSetup(info); setQr(await QRCode.toDataURL(info.otpauthUrl)) })
  const enable = () => run(async () => { const result = await authApi.enableMfa(code); setRecoveryCodes(result.recoveryCodes); setSetup(null); updateUser({ mfaEnabled: true }); setMessage('MFA enabled. Save these recovery codes somewhere private; they are shown only once.'); })
  const factor = () => recoveryCode ? { recoveryCode } : { code }
  const disable = () => run(async () => { await authApi.disableMfa(password, factor()); setPassword(''); setCode(''); setRecoveryCode(''); updateUser({ mfaEnabled: false }); setMessage('MFA disabled.'); await refresh() })
  const renew = () => run(async () => { const result = await authApi.regenerateRecoveryCodes(password, factor()); setRecoveryCodes(result.recoveryCodes); setCode(''); setRecoveryCode(''); setMessage('New recovery codes generated. Previous codes no longer work.') })

  return <section className="auth-page"><h1 className="page-title">Account security</h1>
    <p>Authenticator MFA: <strong>{user?.mfaEnabled ? 'Enabled' : 'Not enabled'}</strong></p>
    {error && <Alert type="error">{error}</Alert>}{message && <Alert type="success">{message}</Alert>}
    {recoveryCodes.length > 0 && <pre aria-label="Recovery codes">{recoveryCodes.join('\n')}</pre>}
    {!user?.mfaEnabled && !setup && <Button onClick={begin}>Set up authenticator MFA</Button>}
    {setup && <div><p>Scan this QR code in an authenticator app, then enter its current six digit code. Setup expires in 10 minutes.</p>
      {qr && <img src={qr} alt="Authenticator setup QR code" />}<p>Manual setup key: <code>{setup.secret}</code></p>
      <TextInput label="Authenticator code" name="code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} />
      <Button onClick={enable}>Confirm and enable MFA</Button>
    </div>}
    {user?.mfaEnabled && <div><TextInput label="Password" name="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      <TextInput label="Authenticator code" name="code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} />
      <TextInput label="Or recovery code" name="recoveryCode" autoComplete="off" value={recoveryCode} onChange={(e) => setRecoveryCode(e.target.value)} />
      <Button onClick={renew}>Generate new recovery codes</Button>{' '}<Button variant="danger" onClick={disable}>Disable MFA</Button>
    </div>}
  </section>
}
