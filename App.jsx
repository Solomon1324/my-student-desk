import { useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from './supabase.js'
import StudyTools from './StudyTools.jsx'

const emptyProfile = { full_name: '', program: '', year_of_study: '', phone: '' }

function Icon({ name, size = 20 }) {
  const paths = {
    leaf: <><path d="M20 4c-7 0-13 2-15 8-1 4 2 7 6 6 6-2 8-8 9-14Z" /><path d="M4 21c3-5 7-8 12-11" /></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
    arrow: <><path d="M7 17 17 7M7 7h10v10" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z" /><path d="M4 5.5v16M8 7h8M8 11h8" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
  }
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}

function Brand() {
  return <a className="brand" href="#home" aria-label="My Student Desk home"><span className="brand-mark"><Icon name="leaf" size={22} /></span><span>my student desk<small>YOUR SPACE, YOUR PACE</small></span></a>
}

function AuthPanel({ onSignedIn }) {
  const [mode, setMode] = useState('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [agree, setAgree] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    setBusy(true)
    try {
      if (mode === 'signup') {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        })
        if (authError) throw authError
        if (data.session) onSignedIn(data.session.user)
        else setNotice('Account created. Check your email for the confirmation link, then sign in here.')
      } else {
        const { data, error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (authError) throw authError
        onSignedIn(data.user)
      }
    } catch (authError) {
      setError(authError.message || 'We could not complete that request. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return <section className="auth-card" aria-labelledby="auth-heading">
    <div className="auth-tabs" role="tablist" aria-label="Account action">
      <button className={mode === 'signup' ? 'active' : ''} onClick={() => { setMode('signup'); setError(''); setNotice('') }} type="button" role="tab" aria-selected={mode === 'signup'}>Create account</button>
      <button className={mode === 'signin' ? 'active' : ''} onClick={() => { setMode('signin'); setError(''); setNotice('') }} type="button" role="tab" aria-selected={mode === 'signin'}>Sign in</button>
    </div>
    <div className="auth-content">
      <div className="eyebrow"><span className="eyebrow-dot" /> PRIVATE STUDENT SPACE</div>
      <h2 id="auth-heading">{mode === 'signup' ? 'A fresh start, organized.' : 'Welcome back.'}</h2>
      <p className="auth-intro">{mode === 'signup' ? 'Create your account and keep your student details together in one calm, private place.' : 'Sign in to open your personal student profile.'}</p>
      <form onSubmit={submit}>
        <label className="field"><span>Email address</span><span className="input-wrap"><Icon name="mail" size={18} /><input type="email" autoComplete="email" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></span></label>
        <label className="field"><span>Password</span><span className="input-wrap"><Icon name="lock" size={18} /><input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required minLength={8} value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" /></span></label>
        {mode === 'signup' && <label className="consent"><input type="checkbox" required checked={agree} onChange={e => setAgree(e.target.checked)} /><span>I agree to create an account and save the profile details I choose to add. I can edit them later.</span></label>}
        {error && <p className="form-message error" role="alert">{error}</p>}
        {notice && <p className="form-message success" role="status">{notice}</p>}
        <button className="primary-button full" disabled={busy || !isSupabaseConfigured || (mode === 'signup' && !agree)} type="submit">{busy ? 'Please wait…' : mode === 'signup' ? 'Create my account' : 'Sign in'} <Icon name="arrow" size={18} /></button>
      </form>
      <p className="auth-foot"><Icon name="lock" size={15} /> Your profile is private to your account.</p>
    </div>
  </section>
}

function ProfilePortal({ user, onSignOut }) {
  const [profile, setProfile] = useState({ ...emptyProfile })
  const [section, setSection] = useState('profile')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function loadProfile() {
      setLoading(true)
      const { data, error: loadError } = await supabase.from('student_profiles').select('full_name, program, year_of_study, phone').eq('user_id', user.id).maybeSingle()
      if (!active) return
      if (loadError) setError(loadError.message)
      if (data) setProfile({ ...emptyProfile, ...data, year_of_study: data.year_of_study?.toString() || '' })
      setLoading(false)
    }
    loadProfile()
    return () => { active = false }
  }, [user.id])

  async function saveProfile(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    const record = {
      user_id: user.id,
      full_name: profile.full_name.trim(),
      program: profile.program.trim(),
      year_of_study: profile.year_of_study ? Number(profile.year_of_study) : null,
      phone: profile.phone.trim() || null,
      updated_at: new Date().toISOString(),
    }
    const { error: saveError } = await supabase.from('student_profiles').upsert(record, { onConflict: 'user_id' })
    if (saveError) setError(saveError.message)
    else setNotice('Your profile has been saved.')
    setSaving(false)
  }

  function change(field, value) { setProfile(current => ({ ...current, [field]: value })) }

  if (loading) return <main className="loading-state"><span className="spinner" /> Loading your private profile…</main>

  return <main className="portal-shell">
    <header className="portal-top"><Brand /><div className="account-chip"><span className="avatar">{(profile.full_name || user.email || 'S').slice(0, 1).toUpperCase()}</span><span className="account-email">{user.email}</span><button className="quiet-button" onClick={onSignOut}>Sign out</button></div></header>
    <div className="portal-grid">
      <aside className="side-panel"><div className="profile-badge"><span className="avatar large">{(profile.full_name || user.email || 'S').slice(0, 1).toUpperCase()}</span><div><b>{profile.full_name || 'Your profile'}</b><span>Personal student space</span></div></div><nav className="side-nav" aria-label="Portal navigation"><a className={section === 'profile' ? 'selected' : ''} href="#profile" onClick={() => setSection('profile')}><Icon name="user" /> My profile</a><a className={section === 'study' ? 'selected' : ''} href="#study-tools" onClick={() => setSection('study')}><Icon name="book" /> Study tools</a></nav><div className="privacy-card"><Icon name="lock" size={18} /><b>Your information stays yours</b><p>Your profile is saved to your account and is visible only when you sign in.</p></div><p className="independent-note">An independent student project · Not an official university service</p></aside>
      <section className="profile-main" id={section === 'profile' ? 'profile' : 'study-tools'}>{section === 'profile' ? <><div className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-dot" /> YOUR PERSONAL PORTAL</div><h1>Make this space yours.</h1><p>Add the details you want to keep together. You can change them whenever you like.</p></div><div className="welcome-mark"><Icon name="leaf" size={29} /></div></div>
        <form className="profile-card" onSubmit={saveProfile}><div className="card-heading"><div><h2>Student profile</h2><p>Only the details you enter here are saved.</p></div><span className="private-pill"><Icon name="lock" size={14} /> PRIVATE</span></div><div className="form-grid">
          <label className="field"><span>Full name</span><input className="plain-input" required maxLength={100} value={profile.full_name} onChange={e => change('full_name', e.target.value)} placeholder="Your name" /></label>
          <label className="field"><span>Email address</span><input className="plain-input readonly" readOnly value={user.email || ''} /><small>Connected to your sign-in account</small></label>
          <label className="field"><span>Course or programme</span><input className="plain-input" maxLength={120} value={profile.program} onChange={e => change('program', e.target.value)} placeholder="e.g. Bachelor of Science in…" /></label>
          <label className="field"><span>Year of study</span><select className="plain-input" value={profile.year_of_study} onChange={e => change('year_of_study', e.target.value)}><option value="">Choose year (optional)</option>{[1,2,3,4,5,6,7,8].map(year => <option key={year} value={year}>Year {year}</option>)}</select></label>
          <label className="field"><span>Phone number <em>optional</em></span><input className="plain-input" type="tel" autoComplete="tel" maxLength={32} value={profile.phone} onChange={e => change('phone', e.target.value)} placeholder="Add only if useful to you" /></label>
        </div>{error && <p className="form-message error" role="alert">{error}</p>}{notice && <p className="form-message success" role="status"><Icon name="check" size={16} /> {notice}</p>}<div className="form-actions"><p>You control which optional details you add.</p><button className="primary-button" disabled={saving}>{saving ? 'Saving…' : 'Save profile'} <Icon name="arrow" size={18} /></button></div></form>
      </> : <StudyTools user={user} />}
      </section>
    </div>
  </main>
}

export default function App() {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    if (!supabase) { setChecking(false); return undefined }
    supabase.auth.getUser().then(({ data }) => { setUser(data.user); setChecking(false) })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user || null))
    return () => subscription.unsubscribe()
  }, [])

  async function signOut() { await supabase.auth.signOut(); setUser(null) }

  if (!isSupabaseConfigured) return <div className="app-background"><header className="site-header"><Brand /><span className="header-note"><Icon name="lock" size={16} /> PRIVATE BY DESIGN</span></header><main className="landing-layout"><section className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot" /> A SPACE THAT’S JUST YOURS</div><h1>Your student life,<br /><span>in your hands.</span></h1><p className="hero-lede">A personal portal to keep your student details together. Sign up, add only what you choose, and find everything in one calm place.</p><div className="promise-list"><div><span><Icon name="check" size={16} /></span><p><b>Made for one person at a time</b><small>Your profile is private to your account.</small></p></div><div><span><Icon name="check" size={16} /></span><p><b>Start with the essentials</b><small>Add a name, programme, and year when you’re ready.</small></p></div><div><span><Icon name="check" size={16} /></span><p><b>More student tools, at your pace</b><small>Study records and a planner can come later.</small></p></div></div><div className="hero-foot"><span className="seal"><Icon name="lock" size={18} /></span><span>YOUR DATA IS PERSONAL<small>Only the profile details you choose are stored.</small></span></div></section>
      <div className="auth-area">{checking ? <div className="auth-card loading-card"><span className="spinner" /> Preparing your portal…</div> : <AuthPanel onSignedIn={setUser} />}{!checking && !supabase && <div className="setup-hint"><b>One setup step remains</b><span>Connect this site to its private database before creating an account.</span></div>}</div>
    </main><footer className="site-footer"><span>MY STUDENT DESK</span><span>Independent student project · Not an official university service</span></footer></div>

  if (checking) return <div className="loading-state"><span className="spinner" /> Preparing your portal…</div>
  if (user) return <ProfilePortal user={user} onSignOut={signOut} />
  return <div className="app-background"><header className="site-header"><Brand /><span className="header-note"><Icon name="lock" size={16} /> PRIVATE BY DESIGN</span></header><main className="landing-layout"><section className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot" /> A SPACE THAT’S JUST YOURS</div><h1>Your student life,<br /><span>in your hands.</span></h1><p className="hero-lede">A personal portal to keep your student details together. Sign up, add only what you choose, and find everything in one calm place.</p><div className="promise-list"><div><span><Icon name="check" size={16} /></span><p><b>Made for one person at a time</b><small>Your profile is private to your account.</small></p></div><div><span><Icon name="check" size={16} /></span><p><b>Start with the essentials</b><small>Add a name, programme, and year when you’re ready.</small></p></div><div><span><Icon name="check" size={16} /></span><p><b>More student tools, at your pace</b><small>Study records and a planner can come later.</small></p></div></div><div className="hero-foot"><span className="seal"><Icon name="lock" size={18} /></span><span>YOUR DATA IS PERSONAL<small>Only the profile details you choose are stored.</small></span></div></section><div className="auth-area"><AuthPanel onSignedIn={setUser} /></div></main><footer className="site-footer"><span>MY STUDENT DESK</span><span>Independent student project · Not an official university service</span></footer></div>
}
