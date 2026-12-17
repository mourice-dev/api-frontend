import { useEffect, useMemo, useState } from 'react';

const API = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace(/\/$/, '');
const starterTasks = [
  { id: 'demo-1', title: 'Read chapter 4: REST fundamentals', course_name: 'Web Development', course_color: '#8b86e8', due_date: todayOffset(0), priority: 'high', completed: false },
  { id: 'demo-2', title: 'Finish database ER diagram', course_name: 'Database Systems', course_color: '#e2a86b', due_date: todayOffset(1), priority: 'medium', completed: false },
  { id: 'demo-3', title: 'Review lecture notes', course_name: 'Software Design', course_color: '#61a994', due_date: todayOffset(2), priority: 'low', completed: false },
  { id: 'demo-4', title: 'Submit research proposal', course_name: 'Web Development', course_color: '#8b86e8', due_date: todayOffset(-1), priority: 'high', completed: false },
];
function todayOffset(amount) { const date = new Date(); date.setDate(date.getDate() + amount); return date.toISOString().slice(0, 10); }
function dateLabel(date) {
  if (!date) return 'No due date';
  const d = new Date(`${date.slice(0, 10)}T00:00:00`);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const diff = Math.round((d - today) / 86400000);
  if (diff === 0) return 'Today'; if (diff === 1) return 'Tomorrow'; if (diff === -1) return 'Yesterday';
  return d.toLocaleDateString('en', { month: 'short', day: 'numeric' });
}
function Icon({ name, size = 20 }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z"/><path d="M4 5.5v14A2.5 2.5 0 0 1 6.5 17H20"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
    more: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h6a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-6"/></>,
    spark: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/><path d="m19 14 1 2.5 2 1-2 1-1 2.5-1-2.5-2-1 2-1z"/></>,
    close: <><path d="m18 6-12 12M6 6l12 12"/></>,
  };
  return <svg {...common}>{paths[name]}</svg>;
}

async function request(path, token, options = {}) {
  const response = await fetch(`${API}${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers } });
  const data = response.status === 204 ? null : await response.json();
  if (!response.ok) throw new Error(data?.message || 'Something went wrong.');
  return data;
}

export default function App() {
  const [session, setSession] = useState(() => { try { return JSON.parse(localStorage.getItem('studyflow-session')); } catch { return null; } });
  const [authMode, setAuthMode] = useState('login');
  const [authError, setAuthError] = useState('');
  const [tasks, setTasks] = useState([]);
  const [courses, setCourses] = useState([]);
  const [filter, setFilter] = useState('All tasks');
  const [modal, setModal] = useState(null);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [demo, setDemo] = useState(false);

  async function loadData(token) {
    try {
      const [taskData, courseData] = await Promise.all([request('/tasks', token), request('/courses', token)]);
      setTasks(taskData); setCourses(courseData); setDemo(false);
    } catch (error) { setNotice(error.message); }
  }
  useEffect(() => { if (session?.token && session.token !== 'demo') loadData(session.token); }, [session?.token]);
  useEffect(() => { if (!notice) return; const id = setTimeout(() => setNotice(''), 3500); return () => clearTimeout(id); }, [notice]);

  async function authenticate(event) {
    event.preventDefault(); setAuthError(''); setLoading(true);
    const form = new FormData(event.currentTarget);
    const body = Object.fromEntries(form.entries());
    try {
      const data = await request(`/auth/${authMode === 'login' ? 'login' : 'register'}`, null, { method: 'POST', body: JSON.stringify(body) });
      localStorage.setItem('studyflow-session', JSON.stringify(data)); setSession(data);
    } catch (error) { setAuthError(error.message === 'Failed to fetch' ? 'The API is not running yet. Start the project with npm run dev.' : error.message); }
    finally { setLoading(false); }
  }
  function logout() { localStorage.removeItem('studyflow-session'); setSession(null); setTasks([]); setCourses([]); setDemo(false); }
  async function addTask(values) {
    if (demo) { setTasks((current) => [{ ...values, id: `demo-${Date.now()}`, course_name: courses.find((c) => String(c.id) === String(values.courseId))?.name || '', course_color: courses.find((c) => String(c.id) === String(values.courseId))?.color, due_date: values.dueDate }, ...current]); setNotice('Task added'); return; }
    try { const task = await request('/tasks', session.token, { method: 'POST', body: JSON.stringify(values) }); const course = courses.find((item) => String(item.id) === String(values.courseId)); setTasks((current) => [{ ...task, course_name: course?.name, course_color: course?.color }, ...current]); setNotice('Task added'); }
    catch (error) { setNotice(error.message); }
  }
  async function toggleTask(task) {
    if (demo) { setTasks((current) => current.map((t) => t.id === task.id ? { ...t, completed: !t.completed } : t)); return; }
    try { const updated = await request(`/tasks/${task.id}`, session.token, { method: 'PATCH', body: JSON.stringify({ completed: !task.completed }) }); setTasks((current) => current.map((t) => t.id === task.id ? { ...t, ...updated } : t)); }
    catch (error) { setNotice(error.message); }
  }
  async function addCourse(values) {
    if (demo) { setCourses((current) => [...current, { ...values, id: `demo-${Date.now()}`, task_count: 0 }]); setNotice('Course added'); return; }
    try { const course = await request('/courses', session.token, { method: 'POST', body: JSON.stringify(values) }); setCourses((current) => [...current, course]); setNotice('Course added'); }
    catch (error) { setNotice(error.message); }
  }

  if (!session) return <AuthScreen mode={authMode} setMode={setAuthMode} onSubmit={authenticate} error={authError} loading={loading} onDemo={() => { setDemo(true); setSession({ token: 'demo', user: { name: 'Alex Morgan', email: 'alex@example.com' } }); setTasks(starterTasks); setCourses([{ id: 1, name: 'Web Development', code: 'CS 204', color: '#8b86e8', task_count: 2 }, { id: 2, name: 'Database Systems', code: 'CS 215', color: '#e2a86b', task_count: 1 }, { id: 3, name: 'Software Design', code: 'CS 201', color: '#61a994', task_count: 1 }]); }} />;
  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#home" aria-label="Studyflow home"><span className="brand-mark"><Icon name="spark" size={19}/></span><span>studyflow<span className="brand-dot">.</span></span></a>
      <div className="workspace-label">WORKSPACE</div>
      <nav className="main-nav" aria-label="Main navigation">
        <button className={`nav-item ${filter === 'All tasks' ? 'active' : ''}`} onClick={() => setFilter('All tasks')}><Icon name="grid"/><span>Overview</span></button>
        <button className={`nav-item ${filter === 'Today' ? 'active' : ''}`} onClick={() => setFilter('Today')}><Icon name="calendar"/><span>My tasks</span><span className="nav-count">{tasks.filter((t) => !t.completed).length}</span></button>
        <button className="nav-item" onClick={() => setModal({ type: 'course' })}><Icon name="book"/><span>My courses</span></button>
      </nav>
      <div className="course-heading"><span>YOUR COURSES</span><button title="Add course" onClick={() => setModal({ type: 'course' })}><Icon name="plus" size={17}/></button></div>
      <div className="course-nav">{courses.map((course) => <button key={course.id} className="course-link" onClick={() => { setFilter(course.name); }}><span className="course-dot" style={{ background: course.color || '#8b86e8' }}/><span>{course.name}</span></button>)}{courses.length === 0 && <p className="course-hint">Your courses will appear here.</p>}</div>
      <div className="sidebar-bottom"><div className="focus-card"><span className="focus-icon"><Icon name="spark" size={17}/></span><strong>Small steps add up.</strong><p>One task at a time. You’ve got this.</p><div className="focus-deco">✳</div></div><div className="user-card"><div className="avatar">{session.user.name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</div><div className="user-info"><strong>{session.user.name}</strong><span>{session.user.email}</span></div><button className="icon-button logout" title="Sign out" onClick={logout}><Icon name="logout" size={18}/></button></div></div>
    </aside>
    <main className="main-content">
      <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <b>{filter === 'All tasks' ? 'Overview' : filter}</b></div><div className="topbar-actions"><label className="searchbox"><Icon name="search" size={18}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tasks..."/><kbd>⌘ K</kbd></label><button className="icon-button notification" aria-label="Notifications"><Icon name="bell" size={19}/><i/></button><div className="top-avatar">{session.user.name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</div></div></header>
      <div className="content-wrap">
        <div className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line"/> YOUR STUDY SPACE</div><h1>{greeting()}, {session.user.name.split(' ')[0]}<span className="wave">✳</span></h1><p className="subheading">A little progress each day adds up to big results.</p></div><button className="primary-button" onClick={() => setModal({ type: 'task' })}><Icon name="plus" size={18}/> Add a task</button></div>
        {demo && <div className="demo-banner"><span>✨</span><span>You’re exploring a sample workspace. Create an account to save your work.</span><button onClick={() => { setDemo(false); setSession(null); setAuthMode('register'); }}>Create account <Icon name="arrow" size={15}/></button><button aria-label="Dismiss" className="banner-close" onClick={() => setDemo(false)}><Icon name="close" size={16}/></button></div>}
        <section className="stats-grid" aria-label="Study overview"><div className="stat-card stat-purple"><div className="stat-top"><span>Tasks to do</span><span className="stat-icon"><Icon name="check" size={17}/></span></div><strong>{tasks.filter((t) => !t.completed).length.toString().padStart(2, '0')}</strong><div className="stat-foot"><span className="stat-dot"/> Keep your momentum going</div><span className="stat-watermark">✳</span></div><div className="stat-card"><div className="stat-top"><span>Due today</span><span className="stat-icon orange"><Icon name="calendar" size={17}/></span></div><strong>{tasks.filter((t) => !t.completed && isToday(t.due_date)).length.toString().padStart(2, '0')}</strong><div className="stat-foot"><span className="soft-dot orange-dot"/> One step at a time</div></div><div className="stat-card"><div className="stat-top"><span>Completed</span><span className="stat-icon green"><Icon name="spark" size={17}/></span></div><strong>{tasks.filter((t) => t.completed).length.toString().padStart(2, '0')}</strong><div className="stat-foot"><span className="soft-dot green-dot"/> Look at you go!</div></div><div className="stat-card"><div className="stat-top"><span>Courses</span><span className="stat-icon blue"><Icon name="book" size={17}/></span></div><strong>{courses.length.toString().padStart(2, '0')}</strong><div className="stat-foot"><span className="soft-dot blue-dot"/> Your semester, organized</div></div></section>
        <div className="dashboard-grid"><section className="task-panel panel"><div className="panel-header"><div><h2>{filter === 'Today' ? 'Today’s tasks' : filter === 'All tasks' ? 'Your tasks' : filter}</h2><p>You’re making great progress. Keep it up!</p></div><button className="text-button" onClick={() => setFilter(filter === 'Today' ? 'All tasks' : 'Today')}>{filter === 'Today' ? 'View all' : 'View today'} <Icon name="arrow" size={16}/></button></div><div className="task-tabs"><button className={filter !== 'Completed' ? 'selected' : ''} onClick={() => setFilter('All tasks')}>All tasks</button><button className={filter === 'Today' ? 'selected' : ''} onClick={() => setFilter('Today')}>Today</button><button className={filter === 'Completed' ? 'selected' : ''} onClick={() => setFilter('Completed')}>Completed</button></div><TaskList tasks={visibleTasks(tasks, filter, search)} onToggle={toggleTask} onAdd={() => setModal({ type: 'task' })}/><button className="add-task-row" onClick={() => setModal({ type: 'task' })}><span className="add-circle"><Icon name="plus" size={17}/></span><span>Add another task</span></button></section>
        <aside className="right-column"><section className="week-card panel"><div className="week-heading"><div><h2>This week</h2><p>Your week at a glance</p></div><span className="week-calendar"><Icon name="calendar" size={18}/></span></div><WeekStrip tasks={tasks}/><div className="week-summary"><div><span className="summary-icon purple"><Icon name="check" size={15}/></span><span>Tasks this week</span></div><b>{tasks.filter((t) => withinWeek(t.due_date)).length}</b></div><div className="week-summary"><div><span className="summary-icon peach"><Icon name="spark" size={14}/></span><span>Completed</span></div><b>{tasks.filter((t) => t.completed).length}</b></div></section><section className="courses-card panel"><div className="courses-card-head"><div><h2>Your courses</h2><p>Keep everything in one place</p></div><button className="small-add" onClick={() => setModal({ type: 'course' })}><Icon name="plus" size={17}/></button></div>{courses.length ? courses.slice(0, 4).map((course) => <div className="course-row" key={course.id}><span className="course-mark" style={{ background: course.color || '#8b86e8' }}><Icon name="book" size={16}/></span><span className="course-name"><strong>{course.name}</strong><small>{course.code || 'Course'}</small></span><span className="course-tasks">{course.task_count ?? tasks.filter((t) => t.course_id === course.id && !t.completed).length} tasks</span></div>) : <div className="empty-course"><span className="empty-course-icon"><Icon name="book" size={19}/></span><strong>Your courses start here</strong><span>Add a course to keep assignments organized.</span></div>}<button className="manage-courses" onClick={() => setModal({ type: 'course' })}>Add a course <Icon name="arrow" size={15}/></button></section></aside></div>
        <footer className="footer-note"><span>Made for your next big thing.</span><span>Take a breath. You’re right where you need to be <span className="heart">♥</span></span></footer>
      </div>
    </main>
    {modal && <Modal type={modal.type} courses={courses} onClose={() => setModal(null)} onSubmit={modal.type === 'task' ? async (values) => { await addTask(values); setModal(null); } : async (values) => { await addCourse(values); setModal(null); }}/ >}
    {notice && <div className="toast">{notice}</div>}
  </div>;
}

function greeting() { const hour = new Date().getHours(); return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'; }
function isToday(date) { return date && date.slice(0, 10) === todayOffset(0); }
function withinWeek(date) { if (!date) return false; const d = new Date(`${date.slice(0, 10)}T00:00:00`); return d >= new Date(new Date().setHours(0, 0, 0, 0)) && d <= new Date(Date.now() + 7 * 86400000); }
function visibleTasks(tasks, filter, search) {
  let list = tasks;
  if (filter === 'Today') list = list.filter((task) => isToday(task.due_date));
  else if (filter === 'Completed') list = list.filter((task) => task.completed);
  else if (filter !== 'All tasks') list = list.filter((task) => task.course_name === filter);
  if (filter !== 'Completed') list = list.filter((task) => !task.completed);
  if (search) list = list.filter((task) => `${task.title} ${task.course_name}`.toLowerCase().includes(search.toLowerCase()));
  return list.slice(0, 6);
}
function TaskList({ tasks, onToggle, onAdd }) {
  if (!tasks.length) return <div className="empty-state"><div className="empty-art"><span className="empty-sun">✳</span><span className="empty-check"><Icon name="check" size={24}/></span></div><strong>Nothing on your plate</strong><p>Enjoy the breathing room, or add a task to plan ahead.</p><button className="empty-cta" onClick={onAdd}><Icon name="plus" size={16}/> Add your first task</button></div>;
  return <div className="task-list">{tasks.map((task) => <article className={`task-row ${task.completed ? 'is-done' : ''}`} key={task.id}><button className={`task-check ${task.completed ? 'checked' : ''}`} onClick={() => onToggle(task)} aria-label={task.completed ? 'Mark task incomplete' : 'Mark task complete'}>{task.completed && <Icon name="check" size={15}/>}</button><div className="task-main"><strong>{task.title}</strong><span className="task-meta"><i style={{ background: task.course_color || '#b6b0ee' }}/>{task.course_name || 'Personal'} <span className="meta-divider">·</span> <span className={isToday(task.due_date) ? 'due-today' : ''}>{dateLabel(task.due_date)}</span></span></div><span className={`priority ${task.priority || 'medium'}`}><i/>{task.priority || 'medium'}</span><button className="row-more" title="More options"><Icon name="more" size={18}/></button></article>)}</div>;
}
function WeekStrip({ tasks }) {
  const today = new Date(); const start = new Date(today); start.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); const key = d.toISOString().slice(0, 10); return { d, key, count: tasks.filter((t) => t.due_date?.slice(0, 10) === key && !t.completed).length }; });
  return <div className="week-strip">{days.map(({ d, key, count }) => <div className={`week-day ${key === todayOffset(0) ? 'current' : ''}`} key={key}><span>{d.toLocaleDateString('en', { weekday: 'short' }).slice(0, 1)}</span><b>{d.getDate()}</b><i className={count ? 'has-task' : ''}/></div>)}</div>;
}
function AuthScreen({ mode, setMode, onSubmit, error, loading, onDemo }) {
  return <div className="auth-page"><div className="auth-left"><a className="brand auth-brand" href="#home"><span className="brand-mark"><Icon name="spark" size={19}/></span><span>studyflow<span className="brand-dot">.</span></span></a><div className="auth-content"><div className="auth-kicker"><span/> A LITTLE MORE IN CONTROL</div><h1>Make room for<br/>what <em>matters.</em></h1><p className="auth-description">Your studies, in a calmer place. Keep track of every class, deadline, and little win along the way.</p><div className="auth-preview"><div className="preview-head"><span className="preview-greeting">YOUR WEEK, LOOKING GOOD</span><span className="preview-pill">✦ On track</span></div><div className="preview-title">A lighter kind of productive<span>✳</span></div><div className="preview-progress"><span/><span/><span/><span/><span/><span/><span/></div><div className="preview-days"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span></div><div className="preview-task"><span className="preview-check"><Icon name="check" size={12}/></span><div><b>Read chapter 4</b><small>Web Development · Today</small></div><span className="preview-priority">●</span></div><div className="preview-task muted-task"><span className="preview-empty-check"/><div><b>Sketch database diagram</b><small>Database Systems · Tomorrow</small></div></div><span className="preview-deco deco-one">✳</span><span className="preview-deco deco-two">✦</span></div><div className="auth-quote"><span>“</span><div><p>You don't have to do it all today.<br/>Just the next right thing.</p><small>A NOTE TO YOUR FUTURE SELF</small></div></div></div><div className="auth-left-footer"><span>© 2026 Studyflow</span><span>Built for the way you learn.</span></div><span className="auth-orbit orbit-one"/><span className="auth-orbit orbit-two"/></div><div className="auth-right"><div className="auth-mobile-brand"><a className="brand" href="#home"><span className="brand-mark"><Icon name="spark" size={19}/></span><span>studyflow<span className="brand-dot">.</span></span></a></div><div className="auth-form-wrap"><div className="form-icon"><Icon name={mode === 'login' ? 'spark' : 'plus'} size={21}/></div><div className="form-heading"><h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2><p>{mode === 'login' ? 'Your study space is right where you left it.' : 'A fresh start for your semester.'}</p></div><form onSubmit={onSubmit} className="auth-form">{mode === 'register' && <label>Your name<div className="input-wrap"><input name="name" placeholder="e.g. Alex Morgan" autoComplete="name" required/></div></label>}<label>Email address<div className="input-wrap"><span className="field-symbol">✉</span><input type="email" name="email" placeholder="you@university.edu" autoComplete="email" required/></div></label><label>Password<div className="input-wrap"><span className="field-symbol lock-symbol">⌑</span><input type="password" name="password" placeholder="At least 8 characters" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={8} required/></div></label>{error && <div className="form-error">{error}</div>}<button className="auth-submit" disabled={loading}>{loading ? 'One moment…' : mode === 'login' ? 'Sign in' : 'Create account'} <Icon name="arrow" size={17}/></button></form><div className="auth-switch">{mode === 'login' ? 'New to Studyflow?' : 'Already have an account?'} <button onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button></div><div className="auth-divider"><span/> or <span/></div><button className="demo-button" onClick={onDemo}><span className="demo-spark">✦</span> Explore with a sample workspace <Icon name="arrow" size={15}/></button><p className="privacy-note">By continuing, you agree to keep showing up for yourself. <span>♡</span></p></div><div className="auth-right-footer"><span>Thoughtfully made for students</span><span>Help &nbsp;·&nbsp; Privacy</span></div></div></div>;
}
function Modal({ type, courses, onClose, onSubmit }) {
  const isTask = type === 'task';
  async function submit(event) {
    event.preventDefault(); const form = new FormData(event.currentTarget); const values = Object.fromEntries(form.entries());
    if (isTask) { values.courseId = values.courseId || null; values.dueDate = values.dueDate || null; }
    else values.color = form.get('color');
    await onSubmit(values);
  }
  return <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button className="modal-close" onClick={onClose} aria-label="Close"><Icon name="close"/></button><div className="modal-eyebrow">{isTask ? 'MAKE A LITTLE PROGRESS' : 'YOUR STUDY SPACE'}</div><h2 id="modal-title">{isTask ? 'Add a task' : 'Add a course'}</h2><p>{isTask ? 'Write it down. You’ll figure out the rest.' : 'Give your class a home in Studyflow.'}</p><form className="modal-form" onSubmit={submit}><label>{isTask ? 'Task name' : 'Course name'}<input name={isTask ? 'title' : 'name'} placeholder={isTask ? 'e.g. Read chapter 4' : 'e.g. Web Development'} required maxLength="120" autoFocus/></label>{isTask ? <><label>Course<select name="courseId" defaultValue=""><option value="">Personal / no course</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}</select></label><div className="form-two"><label>Due date<input name="dueDate" type="date"/></label><label>Priority<select name="priority" defaultValue="medium"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label></div><label>Notes <span className="optional">(optional)</span><textarea name="description" rows="3" placeholder="Any details to remember?"/></label></> : <><label>Course code <span className="optional">(optional)</span><input name="code" placeholder="e.g. CS 204" maxLength="30"/></label><label>Course color<div className="color-choice"><input name="color" type="color" defaultValue="#8b86e8"/><span>A little color makes it easy to spot.</span></div></label></>}<button className="primary-button modal-submit"><Icon name="plus" size={17}/>{isTask ? 'Add task' : 'Add course'}</button></form></section></div>;
}
