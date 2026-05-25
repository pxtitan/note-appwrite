import './style.css'
import { configReady } from './appwrite.js'
import { getCurrentUser, signIn, signInWithGoogle, signOut, signUp } from './auth.js'
import { createNote, deleteNote, getNotes } from './notes.js'

const app = document.querySelector('#app')

const state = {
  user: null,
  notes: [],
  view: 'login',
  loadingAuth: false,
  loadingNotes: false,
  loadingNoteId: null,
  query: '',
  authDraft: {
    name: '',
    email: '',
    password: '',
  },
  noteDraft: {
    title: '',
    description: '',
    priority: 'medium',
    isPinned: false,
    colorCode: '#1f6feb',
  },
  theme: localStorage.getItem('notes-theme') || 'light',
  configReady,
}

app.innerHTML = renderShell()
applyTheme(state.theme)
bindEvents()
await bootstrap()

function renderShell() {
  return `
    <div class="app-shell animate-in">
      <header class="topbar">
        <div class="brand">
          <div class="brand-mark" aria-hidden="true"></div>
          <div class="brand-copy">
            <p class="eyebrow">Appwrite Notes</p>
            <h1>Minimal notes, synced per user.</h1>
          </div>
        </div>
        <div class="topbar-actions">
          <button class="btn btn-secondary icon-btn" id="themeToggle" type="button" aria-label="Toggle dark mode">${themeIcon()}</button>
          <button class="btn btn-secondary hidden" id="signOutTop" type="button">Log out</button>
        </div>
      </header>

      <main class="grid">
        <section class="panel hero-card panel-body">
          <div class="stack">
            <p class="eyebrow">Focus first</p>
            <h2 class="hero-title">Capture ideas in a calm, fast workspace.</h2>
            <p class="hero-copy">
              Sign in with email or Google, save notes to Appwrite, search them instantly, and keep the interface light or dark depending on your mood.
            </p>
          </div>

          <div class="chips">
            <span class="chip"><span class="chip-dot"></span> Email auth</span>
            <span class="chip"><span class="chip-dot"></span> Google OAuth</span>
            <span class="chip"><span class="chip-dot"></span> Notes sync</span>
            <span class="chip"><span class="chip-dot"></span> Search + dark mode</span>
          </div>

          <div class="status-card" id="appStatus"></div>
          <div class="panel panel-body auth-note" id="authPanel"></div>
        </section>

        <section class="panel panel-body dashboard" id="dashboardPanel"></section>
      </main>

      <div class="toast-region" id="toastRegion" aria-live="polite" aria-atomic="true"></div>
    </div>
  `
}

function bindEvents() {
  app.addEventListener('click', handleClick)
  app.addEventListener('submit', handleSubmit)
  app.addEventListener('input', handleInput)
}

async function bootstrap() {
  if (!state.configReady) {
    toast('Add your Appwrite environment variables to enable auth and notes.', 'error')
    render()
    return
  }

  const currentUrl = new URL(window.location.href)
  if (currentUrl.searchParams.get('auth') === 'failed') {
    toast('Google sign-in was cancelled or failed.', 'error')
    currentUrl.searchParams.delete('auth')
    window.history.replaceState({}, '', currentUrl)
  }

  state.user = await getCurrentUser()
  if (state.user) {
    await loadNotes()
  }

  render()
}

function render() {
  const appStatus = document.querySelector('#appStatus')
  const authPanel = document.querySelector('#authPanel')
  const dashboardPanel = document.querySelector('#dashboardPanel')
  const signOutTop = document.querySelector('#signOutTop')
  const themeToggle = document.querySelector('#themeToggle')

  if (themeToggle) {
    themeToggle.innerHTML = themeIcon()
  }

  if (signOutTop) {
    signOutTop.classList.toggle('hidden', !state.user)
  }

  if (appStatus) {
    appStatus.innerHTML = state.configReady
      ? `
        <strong>${state.user ? `Signed in as ${escapeHtml(state.user.name || state.user.email)}` : 'Ready to connect'}</strong>
        <span>${state.user ? 'Your notes are loaded from Appwrite.' : 'Log in to start saving notes.'}</span>
      `
      : `
        <strong>Appwrite is not configured yet</strong>
        <span>Add the required <code>.env</code> values before login and note storage will work.</span>
      `
  }

  if (authPanel) {
    authPanel.innerHTML = state.user ? renderSessionCard() : renderAuthForm()
  }

  if (dashboardPanel) {
    dashboardPanel.innerHTML = state.user ? renderDashboard() : renderGuestDashboard()
  }

  applyTheme(state.theme)
}

function renderGuestDashboard() {
  return `
    <div class="stack">
      <div class="panel-header">
        <div>
          <p class="eyebrow">Dashboard</p>
          <h2 class="field-title">Your notes will appear here after sign-in.</h2>
        </div>
      </div>
      <div class="empty-state">
        <div class="stack">
          <strong>No session yet</strong>
          <span class="empty-copy">Use email/password or Google OAuth to unlock your private notes dashboard.</span>
        </div>
      </div>
    </div>
  `
}

function renderSessionCard() {
  return `
    <div class="stacked-actions">
      <div class="app-status">
        <strong>${escapeHtml(state.user.name || 'Signed in')}</strong>
        <span>${escapeHtml(state.user.email)}</span>
      </div>
      <button class="btn btn-secondary" id="refreshNotes" type="button" ${state.loadingNotes ? 'disabled' : ''}>
        ${state.loadingNotes ? loadingInline() : 'Refresh notes'}
      </button>
      <button class="btn btn-ghost" id="signOutInline" type="button">Log out</button>
    </div>
  `
}

function renderAuthForm() {
  const isSignup = state.view === 'signup'

  return `
    <div class="stack">
      <div class="auth-tabs" role="tablist" aria-label="Authentication mode">
        <button class="tab" type="button" data-view="login" aria-selected="${!isSignup}">Login</button>
        <button class="tab" type="button" data-view="signup" aria-selected="${isSignup}">Signup</button>
      </div>

      <form class="form-grid" id="authForm">
        <div class="field">
          <label for="name">Display name</label>
          <input class="input" id="name" name="name" type="text" placeholder="Your name" autocomplete="name" value="${escapeAttribute(state.authDraft.name)}" ${isSignup ? '' : 'disabled'} />
        </div>
        <div class="field">
          <label for="email">Email</label>
          <input class="input" id="email" name="email" type="email" placeholder="you@example.com" autocomplete="email" value="${escapeAttribute(state.authDraft.email)}" required />
        </div>
        <div class="field">
          <label for="password">Password</label>
          <input class="input" id="password" name="password" type="password" placeholder="••••••••" autocomplete="current-password" value="${escapeAttribute(state.authDraft.password)}" minlength="8" required />
          <small>Use at least 8 characters.</small>
        </div>
        <div class="btn-row">
          <button class="btn btn-primary" type="submit" id="authSubmit" ${state.loadingAuth ? 'disabled' : ''}>
            ${state.loadingAuth ? loadingInline() : isSignup ? 'Create account' : 'Login'}
          </button>
          <button class="btn btn-secondary" type="button" id="googleLogin" ${state.loadingAuth ? 'disabled' : ''}>
            Continue with Google
          </button>
        </div>
        <p class="helper">Google OAuth uses your Appwrite project provider and redirect URLs.</p>
      </form>
    </div>
  `
}

function renderDashboard() {
  const visibleNotes = filterNotes(state.notes, state.query)

  return `
    <div class="dashboard-shell">
      <div class="panel-header">
        <div>
          <p class="eyebrow">Dashboard</p>
          <h2 class="field-title">Your notes</h2>
        </div>
        <div class="notes-meta">
          <span class="chip">${visibleNotes.length} visible</span>
          <span class="chip">${state.notes.length} total</span>
        </div>
      </div>

      <div class="dashboard-toolbar">
        <div class="search-wrap">
          <input class="search-input" id="searchNotes" type="search" placeholder="Search notes by title, description, or priority" value="${escapeAttribute(state.query)}" />
        </div>
        <button class="btn btn-primary" id="newNoteFocus" type="button">New note</button>
      </div>

      <form class="form-grid" id="noteForm">
        <div class="field">
          <label for="noteTitle">Title</label>
          <input class="input" id="noteTitle" name="title" type="text" placeholder="Quick idea" maxlength="120" value="${escapeAttribute(state.noteDraft.title)}" required />
        </div>
        <div class="field">
          <label for="noteDescription">Description</label>
          <textarea class="textarea" id="noteDescription" name="description" placeholder="Write your note here..." maxlength="1000" required>${escapeHtml(state.noteDraft.description)}</textarea>
          <div class="counter-row">
            <span class="countdown" id="charCount">${state.noteDraft.description.length} / 1000</span>
            <span class="subtle">Auto-focus enabled</span>
          </div>
        </div>
        <div class="note-meta-grid">
          <div class="field">
            <label for="notePriority">Priority</label>
            <select class="input" id="notePriority" name="priority">
              <option value="low" ${state.noteDraft.priority === 'low' ? 'selected' : ''}>Low</option>
              <option value="medium" ${state.noteDraft.priority === 'medium' ? 'selected' : ''}>Medium</option>
              <option value="high" ${state.noteDraft.priority === 'high' ? 'selected' : ''}>High</option>
            </select>
          </div>
          <div class="field color-field">
            <label for="noteColor">Color</label>
            <input class="input color-input" id="noteColor" name="colorCode" type="color" value="${escapeAttribute(state.noteDraft.colorCode)}" />
          </div>
          <label class="checkbox-row" for="notePinned">
            <input id="notePinned" name="isPinned" type="checkbox" ${state.noteDraft.isPinned ? 'checked' : ''} />
            <span>Pinned note</span>
          </label>
        </div>
        <div class="btn-row">
          <button class="btn btn-primary" type="submit" id="saveNoteBtn" ${state.loadingNotes ? 'disabled' : ''}>
            ${state.loadingNotes ? loadingInline() : 'Save note'}
          </button>
          <button class="btn btn-secondary" type="reset">Clear</button>
        </div>
      </form>

      <div class="notes-list-wrap">
        ${renderNotesList(visibleNotes)}
      </div>
    </div>
  `
}

function renderNotesList(notes) {
  if (state.loadingNotes) {
    return `
      <div class="empty-state">
        <div class="stack">
          <div class="spinner" aria-hidden="true"></div>
          <strong>Loading rows</strong>
          <span class="empty-copy">Syncing your latest notes from Appwrite.</span>
        </div>
      </div>
    `
  }

  if (!notes.length) {
    return `
      <div class="empty-state">
        <div class="stack">
          <strong>${state.query ? 'No matching notes' : 'No notes yet'}</strong>
          <span class="empty-copy">${state.query ? 'Try a different search term.' : 'Create your first row to start building your dashboard.'}</span>
        </div>
      </div>
    `
  }

  return `
    <div class="notes-list">
      ${notes.map((note) => `
        <article class="note-card" data-note-id="${note.$id}" style="--note-color: ${escapeAttribute(note.colorCode || state.noteDraft.colorCode)};">
          <div class="stack">
            <div class="note-topline">
              <h3>${escapeHtml(note.title)}</h3>
              ${note.isPinned ? '<span class="badge badge-pinned">Pinned</span>' : ''}
            </div>
            <p>${escapeHtml(note.description)}</p>
          </div>
          <div class="note-footer">
            <div class="note-tags">
              <span class="badge badge-priority">${escapeHtml(formatPriority(note.priority))}</span>
              <span class="color-chip" aria-hidden="true"></span>
            </div>
            <span class="note-date">${formatDate(note.$createdAt)}</span>
            <button class="btn btn-danger" type="button" data-action="delete-note" data-note-id="${note.$id}" ${state.loadingNoteId === note.$id ? 'disabled' : ''}>
              ${state.loadingNoteId === note.$id ? loadingInline() : 'Delete'}
            </button>
          </div>
        </article>
      `).join('')}
    </div>
  `
}

function filterNotes(notes, query) {
  const search = query.trim().toLowerCase()

  if (!search) {
    return notes
  }

  return notes.filter((note) => `${note.title} ${note.description} ${note.priority}`.toLowerCase().includes(search))
}

function handleClick(event) {
  const target = event.target.closest('#themeToggle, #signOutTop, #signOutInline, #googleLogin, #refreshNotes, #newNoteFocus, [data-view], [data-action="delete-note"]')

  if (!target) {
    return
  }

  if (target.id === 'themeToggle') {
    toggleTheme()
    return
  }

  if (target.id === 'signOutTop' || target.id === 'signOutInline') {
    event.preventDefault()
    void handleLogout()
    return
  }

  if (target.id === 'googleLogin') {
    event.preventDefault()
    void handleGoogleLogin()
    return
  }

  if (target.id === 'refreshNotes') {
    event.preventDefault()
    void loadNotes()
    return
  }

  if (target.id === 'newNoteFocus') {
    event.preventDefault()
    app.querySelector('#noteTitle')?.focus()
    return
  }

  if (target.dataset.view) {
    state.view = target.dataset.view
    render()
    requestAnimationFrame(() => {
      app.querySelector(state.view === 'signup' ? '#name' : '#email')?.focus()
    })
    return
  }

  if (target.dataset.action === 'delete-note') {
    event.preventDefault()
    void handleDeleteNote(target.dataset.noteId)
  }
}

function handleSubmit(event) {
  if (event.target.id === 'authForm') {
    event.preventDefault()
    void handleAuthSubmit(new FormData(event.target))
    return
  }

  if (event.target.id === 'noteForm') {
    event.preventDefault()
    void handleCreateNote(new FormData(event.target))
  }
}

function handleInput(event) {
  if (event.target.id === 'name') {
    state.authDraft.name = event.target.value
    return
  }

  if (event.target.id === 'email') {
    state.authDraft.email = event.target.value
    return
  }

  if (event.target.id === 'password') {
    state.authDraft.password = event.target.value
    return
  }

  if (event.target.id === 'searchNotes') {
    state.query = event.target.value
    render()
    return
  }

  if (event.target.id === 'noteTitle') {
    state.noteDraft.title = event.target.value
    return
  }

  if (event.target.id === 'noteDescription') {
    state.noteDraft.description = event.target.value
    const charCount = app.querySelector('#charCount')
    if (charCount) {
      charCount.textContent = `${event.target.value.length} / 1000`
    }
    return
  }

  if (event.target.id === 'notePriority') {
    state.noteDraft.priority = event.target.value
    return
  }

  if (event.target.id === 'noteColor') {
    state.noteDraft.colorCode = event.target.value
    return
  }

  if (event.target.id === 'notePinned') {
    state.noteDraft.isPinned = event.target.checked
  }
}

async function handleAuthSubmit(formData) {
  const email = String(formData.get('email') || '').trim()
  const password = String(formData.get('password') || '')
  const name = String(formData.get('name') || '').trim()

  state.loadingAuth = true
  render()

  try {
    if (state.view === 'signup') {
      await signUp(email, password, name || 'Notes user')
      toast('Account created. Please log in.', 'success')
      state.view = 'login'
      state.authDraft.password = ''
      render()
      return
    }

    await signIn(email, password)
    state.user = await getCurrentUser()
    toast('Logged in successfully.', 'success')
    await loadNotes()
  } catch (error) {
    toast(getErrorMessage(error, 'Authentication failed.'), 'error')
  } finally {
    state.loadingAuth = false
    render()
  }
}

async function handleGoogleLogin() {
  state.loadingAuth = true
  render()

  const successUrl = `${window.location.origin}${window.location.pathname}`
  const failureUrl = `${window.location.origin}${window.location.pathname}?auth=failed`

  try {
    await signInWithGoogle(successUrl, failureUrl)
  } catch (error) {
    state.loadingAuth = false
    render()
    toast(getErrorMessage(error, 'Google sign-in failed.'), 'error')
  }
}

async function handleLogout() {
  await signOut()
  state.user = null
  state.notes = []
  state.query = ''
  state.noteDraft.title = ''
  state.noteDraft.description = ''
  state.noteDraft.priority = 'medium'
  state.noteDraft.isPinned = false
  state.noteDraft.colorCode = '#1f6feb'
  toast('Logged out.', 'success')
  render()
}

async function handleCreateNote(formData) {
  if (!state.user) {
    toast('Please sign in first.', 'error')
    return
  }

  const title = String(formData.get('title') || '').trim()
  const description = String(formData.get('description') || '').trim()
  const priority = String(formData.get('priority') || 'medium')
  const isPinned = formData.get('isPinned') === 'on'
  const colorCode = String(formData.get('colorCode') || '#1f6feb')

  state.noteDraft.title = title
  state.noteDraft.description = description
  state.noteDraft.priority = priority
  state.noteDraft.isPinned = isPinned
  state.noteDraft.colorCode = colorCode
  state.loadingNotes = true
  render()

  try {
    await createNote(state.user.$id, title, description, priority, isPinned, colorCode)
    toast('Row saved.', 'success')
    state.noteDraft.title = ''
    state.noteDraft.description = ''
    state.noteDraft.priority = 'medium'
    state.noteDraft.isPinned = false
    state.noteDraft.colorCode = '#1f6feb'
    await loadNotes()
    requestAnimationFrame(() => {
      app.querySelector('#noteTitle')?.focus()
    })
  } catch (error) {
    toast(getErrorMessage(error, 'Unable to save row.'), 'error')
    state.loadingNotes = false
    render()
  }
}

async function handleDeleteNote(noteId) {
  if (!noteId) {
    return
  }

  state.loadingNoteId = noteId
  render()

  try {
    await deleteNote(noteId)
    state.notes = state.notes.filter((note) => note.$id !== noteId)
    toast('Note deleted.', 'success')
  } catch (error) {
    toast(getErrorMessage(error, 'Unable to delete note.'), 'error')
  } finally {
    state.loadingNoteId = null
    render()
  }
}

async function loadNotes() {
  if (!state.user) {
    state.notes = []
    render()
    return
  }

  state.loadingNotes = true
  render()

  try {
    state.notes = await getNotes(state.user.$id)
  } catch (error) {
    state.notes = []
    toast(getErrorMessage(error, 'Unable to load notes.'), 'error')
  } finally {
    state.loadingNotes = false
    render()
  }
}

function toggleTheme() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark'
  applyTheme(state.theme)
  render()
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme
  localStorage.setItem('notes-theme', theme)
}

function themeIcon() {
  return state.theme === 'dark'
    ? '<span aria-hidden="true">☀</span>'
    : '<span aria-hidden="true">☾</span>'
}

function loadingInline() {
  return '<span class="spinner" aria-hidden="true"></span>'
}

function toast(message, tone = 'success') {
  const region = document.querySelector('#toastRegion')
  if (!region) {
    return
  }

  const element = document.createElement('div')
  element.className = 'toast'
  element.dataset.tone = tone
  element.textContent = message
  region.appendChild(element)

  window.setTimeout(() => {
    element.remove()
  }, 3200)
}

function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function escapeAttribute(value = '') {
  return escapeHtml(value).replaceAll('`', '&#96;')
}

function formatDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return 'Just now'
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function formatPriority(priority) {
  const normalizedPriority = String(priority || 'medium').toLowerCase()

  if (normalizedPriority === 'high') {
    return 'High'
  }

  if (normalizedPriority === 'low') {
    return 'Low'
  }

  return 'Medium'
}

function getErrorMessage(error, fallback) {
  if (error instanceof Error && error.message) {
    return error.message
  }

  if (typeof error === 'string') {
    return error
  }

  return fallback
}