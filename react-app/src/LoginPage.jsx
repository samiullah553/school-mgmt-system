import { useState } from 'react'
import { login } from './authApi.js'

function LoginPage({ onLogin }) {
  const [schoolIdentifier, setSchoolIdentifier] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const session = await login({ schoolIdentifier, email, password })
      onLogin(session, remember)
    } catch (loginError) {
      setError(loginError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="main react-auth-main">
      <section className="login-layout" aria-labelledby="login-title">
        <aside className="login-brand-panel">
          <div className="login-brand-mark"><i className="ti ti-school" aria-hidden="true" /></div>
          <div className="login-brand-name">EduMgmt</div>
          <div className="login-brand-rule" />
          <p>School management, connected.</p>
          <span className="login-brand-caption">EDUMGMT PORTAL</span>
        </aside>

        <div className="login-form-panel">
          <div className="login-heading">
            <span>WELCOME BACK</span>
            <h1 id="login-title">Sign in</h1>
            <p>Use your school account to continue.</p>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            <label>
              <span>School code or ID</span>
              <input
                autoComplete="organization"
                value={schoolIdentifier}
                onChange={(event) => setSchoolIdentifier(event.target.value)}
                placeholder="Enter your school code or ID"
                required
              />
            </label>
            <label>
              <span>Email address</span>
              <input
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@school.edu"
                required
              />
            </label>
            <label>
              <span>Password</span>
              <span className="login-password-control">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  required
                />
                <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  <i className={`ti ${showPassword ? 'ti-eye-off' : 'ti-eye'}`} aria-hidden="true" />
                </button>
              </span>
            </label>

            <label className="login-remember">
              <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
              <span>Remember me on this device</span>
            </label>

            {error && <p className="login-error" role="alert">{error}</p>}

            <button className="login-submit" type="submit" disabled={loading}>
              {loading ? <><i className="ti ti-loader-2 login-spinner" aria-hidden="true" /> Signing in...</> : <>Sign in <i className="ti ti-arrow-right" aria-hidden="true" /></>}
            </button>
          </form>
          <div className="login-footer">Secure access for your school community</div>
        </div>
      </section>
    </main>
  )
}

export default LoginPage