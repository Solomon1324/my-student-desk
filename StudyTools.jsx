import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'

const emptyNote = { course: '', title: '', content: '' }
const emptyAssignment = { course: '', title: '', due_date: '' }
const emptyPlan = { course: '', title: '', study_date: '' }

function localDate(offset = 0) {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function formatDate(value) {
  if (!value) return 'No date'
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(`${value}T12:00:00`))
}

function StudyTools({ user }) {
  const [tab, setTab] = useState('notes')
  const [notes, setNotes] = useState([])
  const [assignments, setAssignments] = useState([])
  const [planItems, setPlanItems] = useState([])
  const [note, setNote] = useState(emptyNote)
  const [assignment, setAssignment] = useState({ ...emptyAssignment, due_date: localDate(7) })
  const [plan, setPlan] = useState({ ...emptyPlan, study_date: localDate() })
  const [editingNote, setEditingNote] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    async function loadTools() {
      setLoading(true)
      const [notesResult, assignmentsResult, planResult] = await Promise.all([
        supabase.from('student_notes').select('id, course, title, content, created_at, updated_at').eq('user_id', user.id).order('updated_at', { ascending: false }),
        supabase.from('student_assignments').select('id, course, title, due_date, is_done, created_at').eq('user_id', user.id).order('due_date', { ascending: true }),
        supabase.from('study_plan_items').select('id, course, title, study_date, is_done, created_at').eq('user_id', user.id).order('study_date', { ascending: true }),
      ])
      if (!active) return
      const failure = notesResult.error || assignmentsResult.error || planResult.error
      if (failure) setError(failure.message || 'We could not load your study tools.')
      else {
        setNotes(notesResult.data || [])
        setAssignments(assignmentsResult.data || [])
        setPlanItems(planResult.data || [])
      }
      setLoading(false)
    }
    loadTools()
    return () => { active = false }
  }, [user.id])

  function showError(message) {
    setError(message || 'We could not save that item. Please try again.')
    setNotice('')
  }

  async function saveNote(event) {
    event.preventDefault()
    if (!note.course.trim() || !note.title.trim() || !note.content.trim()) {
      showError('Add a course, a title, and some note text before saving.')
      return
    }
    setBusy(true); setError(''); setNotice('')
    const values = { course: note.course.trim(), title: note.title.trim(), content: note.content.trim(), updated_at: new Date().toISOString() }
    const request = editingNote
      ? supabase.from('student_notes').update(values).eq('id', editingNote).eq('user_id', user.id)
      : supabase.from('student_notes').insert({ ...values, user_id: user.id })
    const { data, error: saveError } = await request.select('id, course, title, content, created_at, updated_at').single()
    if (saveError) showError(saveError.message)
    else {
      setNotes(current => (editingNote ? current.map(item => item.id === data.id ? data : item) : [data, ...current]).sort((a, b) => b.updated_at.localeCompare(a.updated_at)))
      setNote(emptyNote); setEditingNote(null); setNotice(editingNote ? 'Note updated.' : 'Note saved privately.')
    }
    setBusy(false)
  }

  async function saveAssignment(event) {
    event.preventDefault()
    if (!assignment.title.trim()) { showError('Add an assignment name before saving.'); return }
    setBusy(true); setError(''); setNotice('')
    const { data, error: saveError } = await supabase.from('student_assignments').insert({
      user_id: user.id, title: assignment.title.trim(), course: assignment.course.trim(), due_date: assignment.due_date,
    }).select('id, course, title, due_date, is_done, created_at').single()
    if (saveError) showError(saveError.message)
    else { setAssignments(current => [...current, data].sort((a, b) => a.due_date.localeCompare(b.due_date))); setAssignment({ ...emptyAssignment, due_date: localDate(7) }); setNotice('Deadline saved.') }
    setBusy(false)
  }

  async function savePlanItem(event) {
    event.preventDefault()
    if (!plan.title.trim()) { showError('Add a study goal before saving.'); return }
    setBusy(true); setError(''); setNotice('')
    const { data, error: saveError } = await supabase.from('study_plan_items').insert({
      user_id: user.id, title: plan.title.trim(), course: plan.course.trim(), study_date: plan.study_date,
    }).select('id, course, title, study_date, is_done, created_at').single()
    if (saveError) showError(saveError.message)
    else { setPlanItems(current => [...current, data].sort((a, b) => a.study_date.localeCompare(b.study_date))); setPlan({ ...emptyPlan, study_date: localDate() }); setNotice('Planner item saved.') }
    setBusy(false)
  }

  async function toggleDone(table, id, currentValue, setter) {
    setError(''); setNotice('')
    const { data, error: updateError } = await supabase.from(table).update({ is_done: !currentValue }).eq('id', id).eq('user_id', user.id).select('id, is_done').single()
    if (updateError) showError(updateError.message)
    else setter(current => current.map(item => item.id === id ? { ...item, is_done: data.is_done } : item))
  }

  async function removeItem(table, id, setter, label) {
    if (!window.confirm(`Delete this ${label}? This cannot be undone.`)) return
    setError(''); setNotice('')
    const { error: deleteError } = await supabase.from(table).delete().eq('id', id).eq('user_id', user.id)
    if (deleteError) showError(deleteError.message)
    else setter(current => current.filter(item => item.id !== id))
  }

  function beginEdit(item) {
    setNote({ course: item.course, title: item.title, content: item.content })
    setEditingNote(item.id); setError(''); setNotice('')
    document.getElementById('note-editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const dueCount = assignments.filter(item => !item.is_done).length

  return <div className="study-tools">
    <div className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-dot" /> YOUR PRIVATE STUDY SPACE</div><h1>Study, at your pace.</h1><p>Keep your notes, deadlines and study plans together.</p></div><div className="welcome-mark">✦</div></div>
    <div className="study-private"><span aria-hidden="true">🔒</span><p><b>Private to your account.</b> Only you can read or change your study records while signed in.</p></div>
    <div className="study-tabs" role="group" aria-label="Study tools">
      <button type="button" aria-pressed={tab === 'notes'} className={tab === 'notes' ? 'active' : ''} onClick={() => { setTab('notes'); setError(''); setNotice('') }}>Course notes <span>{notes.length}</span></button>
      <button type="button" aria-pressed={tab === 'assignments'} className={tab === 'assignments' ? 'active' : ''} onClick={() => { setTab('assignments'); setError(''); setNotice('') }}>Deadlines <span>{dueCount}</span></button>
      <button type="button" aria-pressed={tab === 'planner'} className={tab === 'planner' ? 'active' : ''} onClick={() => { setTab('planner'); setError(''); setNotice('') }}>Study planner <span>{planItems.filter(item => !item.is_done).length}</span></button>
    </div>
    {error && <p className="form-message error" role="alert">{error}</p>}
    {notice && <p className="form-message success" role="status">{notice}</p>}
    {loading ? <div className="study-loading">Loading your private study tools…</div> : <>
      {tab === 'notes' && <div className="study-columns">
        <form id="note-editor" className="study-form" onSubmit={saveNote}>
          <div className="card-heading"><div><h2>{editingNote ? 'Edit course note' : 'New course note'}</h2><p>Save key ideas for yourself.</p></div></div>
          <label className="field"><span>Course or programme</span><input className="plain-input" required maxLength={120} value={note.course} onChange={event => setNote(current => ({ ...current, course: event.target.value }))} placeholder="e.g. Data structures" /></label>
          <label className="field"><span>Note title</span><input className="plain-input" required maxLength={160} value={note.title} onChange={event => setNote(current => ({ ...current, title: event.target.value }))} placeholder="e.g. Binary trees revision" /></label>
          <label className="field"><span>Your notes</span><textarea className="plain-input study-textarea" required maxLength={12000} value={note.content} onChange={event => setNote(current => ({ ...current, content: event.target.value }))} placeholder="Write a summary, key concepts or reminders…" /></label>
          <div className="study-form-actions"><button className="primary-button" disabled={busy}>{busy ? 'Saving…' : editingNote ? 'Update note' : 'Save note'}</button>{editingNote && <button type="button" className="secondary-button" onClick={() => { setNote(emptyNote); setEditingNote(null) }}>Cancel edit</button>}</div>
        </form>
        <div className="study-list"><div className="study-list-heading"><div><h2>Your course notes</h2><p>{notes.length ? `${notes.length} saved ${notes.length === 1 ? 'note' : 'notes'}` : 'Your saved notes will appear here.'}</p></div></div>
          {notes.length === 0 ? <div className="study-empty">No notes yet. Add your first note in the form.</div> : notes.map(item => <article className="study-item note-item" key={item.id}><div className="study-item-top"><span className="study-course">{item.course}</span><div className="study-item-actions"><button type="button" className="text-button" onClick={() => beginEdit(item)}>Edit</button><button type="button" className="text-button danger-text" onClick={() => removeItem('student_notes', item.id, setNotes, 'note')}>Delete</button></div></div><h3>{item.title}</h3><p className="note-content">{item.content}</p><small>Updated {formatDate(item.updated_at.slice(0, 10))}</small></article>)}
        </div>
      </div>}
      {tab === 'assignments' && <div className="study-columns">
        <form className="study-form" onSubmit={saveAssignment}>
          <div className="card-heading"><div><h2>Add a deadline</h2><p>Track assignments and due dates.</p></div></div>
          <label className="field"><span>Assignment name</span><input className="plain-input" required maxLength={160} value={assignment.title} onChange={event => setAssignment(current => ({ ...current, title: event.target.value }))} placeholder="e.g. Research paper" /></label>
          <label className="field"><span>Course or programme</span><input className="plain-input" maxLength={120} value={assignment.course} onChange={event => setAssignment(current => ({ ...current, course: event.target.value }))} placeholder="Optional" /></label>
          <label className="field"><span>Due date</span><input className="plain-input" type="date" required value={assignment.due_date} onChange={event => setAssignment(current => ({ ...current, due_date: event.target.value }))} /></label>
          <button className="primary-button" disabled={busy}>{busy ? 'Saving…' : 'Save deadline'}</button>
        </form>
        <div className="study-list"><div className="study-list-heading"><div><h2>Assignment deadlines</h2><p>Sorted by due date</p></div></div>
          {assignments.length === 0 ? <div className="study-empty">No deadlines yet. Add one to keep it in view.</div> : assignments.map(item => <article className={`study-item deadline-item ${item.is_done ? 'is-done' : ''}`} key={item.id}><button type="button" className="done-toggle" aria-label={item.is_done ? `Mark ${item.title} incomplete` : `Mark ${item.title} complete`} aria-pressed={item.is_done} onClick={() => toggleDone('student_assignments', item.id, item.is_done, setAssignments)}>{item.is_done ? '✓' : ''}</button><div className="study-item-body"><span className="study-course">{item.course || 'General'}</span><h3>{item.title}</h3><p className={item.due_date < localDate() && !item.is_done ? 'overdue' : ''}>{item.is_done ? 'Completed' : item.due_date < localDate() ? 'Overdue' : 'Due'} · {formatDate(item.due_date)}</p></div><button type="button" className="text-button danger-text" onClick={() => removeItem('student_assignments', item.id, setAssignments, 'deadline')}>Delete</button></article>)}
        </div>
      </div>}
      {tab === 'planner' && <div className="study-columns">
        <form className="study-form" onSubmit={savePlanItem}>
          <div className="card-heading"><div><h2>Plan a study session</h2><p>Choose a date and a goal.</p></div></div>
          <label className="field"><span>What will you study?</span><input className="plain-input" required maxLength={160} value={plan.title} onChange={event => setPlan(current => ({ ...current, title: event.target.value }))} placeholder="e.g. Review lecture notes" /></label>
          <label className="field"><span>Course or programme</span><input className="plain-input" maxLength={120} value={plan.course} onChange={event => setPlan(current => ({ ...current, course: event.target.value }))} placeholder="Optional" /></label>
          <label className="field"><span>Study date</span><input className="plain-input" type="date" required value={plan.study_date} onChange={event => setPlan(current => ({ ...current, study_date: event.target.value }))} /></label>
          <button className="primary-button" disabled={busy}>{busy ? 'Saving…' : 'Add to planner'}</button>
        </form>
        <div className="study-list"><div className="study-list-heading"><div><h2>Your study planner</h2><p>Small, clear steps you set for yourself.</p></div></div>
          {planItems.length === 0 ? <div className="study-empty">Your plan is open. Add a session when you’re ready.</div> : planItems.map(item => <article className={`study-item deadline-item ${item.is_done ? 'is-done' : ''}`} key={item.id}><button type="button" className="done-toggle" aria-label={item.is_done ? `Mark ${item.title} incomplete` : `Mark ${item.title} complete`} aria-pressed={item.is_done} onClick={() => toggleDone('study_plan_items', item.id, item.is_done, setPlanItems)}>{item.is_done ? '✓' : ''}</button><div className="study-item-body"><span className="study-course">{item.course || 'Study session'}</span><h3>{item.title}</h3><p>{item.is_done ? 'Completed' : 'Planned'} · {formatDate(item.study_date)}</p></div><button type="button" className="text-button danger-text" onClick={() => removeItem('study_plan_items', item.id, setPlanItems, 'planner item')}>Delete</button></article>)}
        </div>
      </div>}
    </>}
    <p className="study-footnote">Study notes and plans are personal and are not shared with the university.</p>
  </div>
}

export default StudyTools
