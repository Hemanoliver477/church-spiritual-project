import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  ArrowDownRight,
  ArrowRight,
  BookOpen,
  BookText,
  Check,
  CheckCircle2,
  Clock3,
  Compass,
  Flame,
  Heart,
  HeartHandshake,
  Leaf,
  Library,
  LogOut,
  Menu,
  MessageCircle,
  Pause,
  Pencil,
  Play,
  Plus,
  Quote,
  Save,
  ShieldCheck,
  Sparkles,
  Timer,
  Trash2,
  X,
  UsersRound,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { User } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import './App.css'

type Page = 'home' | 'practice' | 'journal' | 'community' | 'accountability' | 'challenge'
type PracticeKind = 'prayer' | 'bible' | 'sermon'
type MemberProfile = { id: string; display_name: string; username: string }
type Session = {
  id: string
  user_id: string
  kind: PracticeKind
  title: string
  duration_seconds: number
  started_at: string
  ended_at: string
}
type Reflection = {
  id: string
  user_id: string
  title: string
  content: string
  is_public: boolean
  created_at: string
}
type Sermon = { id: string; user_id: string; preacher: string; title: string; url: string }
type DailyLog = {
  log_date: string
  mood: number
  spiritual_actions: string[]
  distractions: string[]
  note: string
}
type BookShare = {
  id: string
  user_id: string
  title: string
  author: string
  url: string
  note: string
  created_at: string
}
type ChallengeCompletion = { challenge_key: string; week_start: string; day_number: number }
type ActiveTimer = { kind: PracticeKind; startedAt: string }

const pageItems: { id: Page; label: string; icon: LucideIcon }[] = [
  { id: 'home', label: 'My quiet place', icon: Compass },
  { id: 'practice', label: 'Daily practice', icon: Timer },
  { id: 'journal', label: 'Reflections', icon: BookText },
  { id: 'challenge', label: 'Scripture challenge', icon: Flame },
  { id: 'community', label: 'Community', icon: HeartHandshake },
  { id: 'accountability', label: 'Community rhythms', icon: UsersRound },
]

const spiritualOptions = ['Prayer', 'Bible reading', 'Sermon', 'Worship', 'Serving someone', 'Gratitude', 'Rest']
const distractionOptions = ['Doomscrolling', 'Too much screen time', 'Watched a movie', 'Avoided quiet time', 'Unkind words', 'Other']
const challenges = [
  {
    key: 'spirit',
    title: 'Walking in the Spirit',
    description: 'Choose what nourishes the spirit over the flesh.',
    icon: Leaf,
    color: 'sage',
    verses: [
      ['Galatians 5:16', 'Walk in the Spirit, and ye shall not fulfil the lust of the flesh.'],
      ['Galatians 5:22', 'But the fruit of the Spirit is love, joy, peace, longsuffering, gentleness, goodness, faith.'],
      ['Romans 8:6', 'For to be carnally minded is death; but to be spiritually minded is life and peace.'],
      ['Galatians 5:25', 'If we live in the Spirit, let us also walk in the Spirit.'],
      ['Romans 12:2', 'Be not conformed to this world: but be ye transformed by the renewing of your mind.'],
      ['Ephesians 5:9', 'For the fruit of the Spirit is in all goodness and righteousness and truth.'],
      ['2 Timothy 1:7', 'For God hath not given us the spirit of fear; but of power, and of love, and of a sound mind.'],
    ],
  },
  {
    key: 'kindness',
    title: 'Rooted in kindness',
    description: 'Make gentleness a daily practice.',
    icon: Heart,
    color: 'rose',
    verses: [
      ['Ephesians 4:32', 'And be ye kind one to another, tenderhearted, forgiving one another.'],
      ['Proverbs 15:1', 'A soft answer turneth away wrath: but grievous words stir up anger.'],
      ['Colossians 3:12', 'Put on therefore, as the elect of God, holy and beloved, bowels of mercies, kindness.'],
      ['Proverbs 11:17', 'The merciful man doeth good to his own soul.'],
      ['Luke 6:31', 'And as ye would that men should do to you, do ye also to them likewise.'],
      ['Micah 6:8', '...to love mercy, and to walk humbly with thy God?'],
      ['Romans 12:10', 'Be kindly affectioned one to another with brotherly love.'],
    ],
  },
  {
    key: 'love',
    title: 'A week of love',
    description: 'Practice patient, generous love.',
    icon: Heart,
    color: 'peach',
    verses: [
      ['1 Corinthians 13:4', 'Charity suffereth long, and is kind; charity envieth not.'],
      ['1 John 4:19', 'We love him, because he first loved us.'],
      ['John 15:12', 'This is my commandment, That ye love one another, as I have loved you.'],
      ['Romans 12:9', 'Let love be without dissimulation. Abhor that which is evil; cleave to that which is good.'],
      ['1 Corinthians 13:7', 'Beareth all things, believeth all things, hopeth all things, endureth all things.'],
      ['Colossians 3:14', 'And above all these things put on charity, which is the bond of perfectness.'],
      ['1 John 4:12', 'If we love one another, God dwelleth in us, and his love is perfected in us.'],
    ],
  },
  {
    key: 'compassion',
    title: 'A heart of compassion',
    description: 'See others with the tenderness of Christ.',
    icon: HeartHandshake,
    color: 'lavender',
    verses: [
      ['Colossians 3:12', 'Put on therefore... bowels of mercies, kindness, humbleness of mind, meekness, longsuffering.'],
      ['Matthew 5:7', 'Blessed are the merciful: for they shall obtain mercy.'],
      ['Ephesians 4:32', 'And be ye kind one to another, tenderhearted, forgiving one another.'],
      ['Luke 10:33', 'But a certain Samaritan... had compassion on him.'],
      ['1 Peter 3:8', 'Be ye all of one mind, having compassion one of another.'],
      ['Psalm 145:9', 'The LORD is good to all: and his tender mercies are over all his works.'],
      ['Zechariah 7:9', 'Execute true judgment, and shew mercy and compassions every man to his brother.'],
    ],
  },
]

function dateKey(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function todayKey() {
  return dateKey(new Date())
}

function localDateKey(value: string) {
  return dateKey(new Date(value))
}

function weekStartKey(date = new Date()) {
  date = new Date(date)
  const day = (date.getDay() + 6) % 7
  date.setDate(date.getDate() - day)
  return dateKey(date)
}

function weekDateKeys(startKey = weekStartKey()) {
  const start = new Date(`${startKey}T00:00:00`)
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    return dateKey(date)
  })
}

function challengeForThisWeek() {
  const start = new Date(`${weekStartKey()}T00:00:00`)
  const week = Math.floor(start.getTime() / (7 * 24 * 60 * 60 * 1000))
  return challenges[((week % challenges.length) + challenges.length) % challenges.length]
}

function localLoad<T>(key: string, fallback: T): T {
  try {
    const stored = localStorage.getItem(`abide:${key}`)
    return stored ? (JSON.parse(stored) as T) : fallback
  } catch {
    return fallback
  }
}

function localSave(key: string, value: unknown) {
  localStorage.setItem(`abide:${key}`, JSON.stringify(value))
}

function newId() {
  return crypto.randomUUID()
}

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  const remaining = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(remaining).padStart(2, '0')}`
}

function formatHoursMinutes(seconds: number) {
  if (seconds <= 0) return '0 min'
  const totalMinutes = Math.max(1, Math.round(seconds / 60))
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (!hours) return `${minutes} min`
  return minutes ? `${hours} hr ${minutes} min` : `${hours} hr`
}

function localDateTimeValue(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function App() {
  const [user, setUser] = useState<User | null>(null)
  const [authLoading, setAuthLoading] = useState(Boolean(supabase))
  const [page, setPage] = useState<Page>('home')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [sessions, setSessions] = useState<Session[]>(() => localLoad('sessions', []))
  const [communitySessions, setCommunitySessions] = useState<Session[]>([])
  const [profiles, setProfiles] = useState<MemberProfile[]>([])
  const [reflections, setReflections] = useState<Reflection[]>(() => localLoad('reflections', []))
  const [sermons, setSermons] = useState<Sermon[]>(() => localLoad('sermons', []))
  const [dailyLogs, setDailyLogs] = useState<DailyLog[]>(() => localLoad('dailyLogs', []))
  const [books, setBooks] = useState<BookShare[]>(() => localLoad('books', []))
  const [completions, setCompletions] = useState<ChallengeCompletion[]>(() => localLoad('completions', []))
  const [activeTimer, setActiveTimer] = useState<ActiveTimer | null>(null)
  const [currentTime, setCurrentTime] = useState(() => Date.now())
  const [profileName, setProfileName] = useState(() => localLoad('profileName', 'Friend'))
  const [notice, setNotice] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [authMessage, setAuthMessage] = useState('')
  const isDemo = !supabase
  const currentWeekStart = weekStartKey(new Date(currentTime))

  useEffect(() => {
    if (!supabase) return

    let active = true
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setAuthMessage(error.message)
      if (active) {
        setUser(data.session?.user ?? null)
        setAuthLoading(false)
      }
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  const loadCloudData = useCallback(async () => {
    if (!supabase || !user) return
    try {
      const previousWeekStartDate = new Date(`${currentWeekStart}T00:00:00`)
      previousWeekStartDate.setDate(previousWeekStartDate.getDate() - 7)
      const nextWeekStartDate = new Date(`${currentWeekStart}T00:00:00`)
      nextWeekStartDate.setDate(nextWeekStartDate.getDate() + 7)
      const communityStart = previousWeekStartDate.toISOString()
      const communityEnd = nextWeekStartDate.toISOString()
      const [sessionRows, communitySessionRows, reflectionRows, sermonRows, logRows, bookRows, challengeRows, profileRows] =
        await Promise.all([
          supabase.from('practice_sessions').select('*').eq('user_id', user.id).order('started_at', { ascending: false }).limit(50),
          supabase.from('practice_sessions').select('*').gte('started_at', communityStart).lt('started_at', communityEnd).order('started_at', { ascending: false }).limit(1000),
          supabase.from('reflections').select('*').order('created_at', { ascending: false }).limit(100),
          supabase.from('sermons').select('*').order('created_at', { ascending: false }),
          supabase.from('daily_logs').select('*').order('log_date', { ascending: false }).limit(60),
          supabase.from('book_recommendations').select('*').order('created_at', { ascending: false }).limit(100),
          supabase.from('challenge_completions').select('challenge_key,week_start,day_number'),
          supabase.from('profiles').select('id,display_name,username').order('display_name'),
        ])
      const result = [sessionRows, communitySessionRows, reflectionRows, sermonRows, logRows, bookRows, challengeRows, profileRows]
      const failed = result.find((item) => item.error)
      if (failed?.error) throw failed.error
      setSessions((sessionRows.data ?? []) as Session[])
      setCommunitySessions((communitySessionRows.data ?? []) as Session[])
      const memberRows = (profileRows.data ?? []) as MemberProfile[]
      setProfiles(memberRows)
      setReflections((reflectionRows.data ?? []) as Reflection[])
      setSermons((sermonRows.data ?? []) as Sermon[])
      setDailyLogs((logRows.data ?? []) as DailyLog[])
      setBooks((bookRows.data ?? []) as BookShare[])
      setCompletions((challengeRows.data ?? []) as ChallengeCompletion[])
      setProfileName(memberRows.find((member) => member.id === user.id)?.display_name || 'Friend')
    } catch (error) {
      setNotice(`Couldn't sync your data: ${error instanceof Error ? error.message : 'Please try again.'}`)
    }
  }, [user, currentWeekStart])

  useEffect(() => {
    if (user) void Promise.resolve().then(loadCloudData)
  }, [user, loadCloudData])

  useEffect(() => {
    const interval = window.setInterval(() => setCurrentTime(Date.now()), activeTimer ? 1000 : 60_000)
    return () => window.clearInterval(interval)
  }, [activeTimer])

  useEffect(() => {
    if (!notice) return
    const timeout = window.setTimeout(() => setNotice(''), 5000)
    return () => window.clearTimeout(timeout)
  }, [notice])

  const todayLog = dailyLogs.find((log) => log.log_date === todayKey())
  const todaySessions = sessions.filter((session) => localDateKey(session.started_at) === todayKey())
  const todayMinutes = Math.round(todaySessions.reduce((sum, item) => sum + item.duration_seconds, 0) / 60)
  const challenge = challengeForThisWeek()
  const thisWeekCompletions = completions.filter(
    (item) => item.challenge_key === challenge.key && item.week_start === weekStartKey(),
  )

  async function signIn(username: string, password: string) {
    if (!supabase) return
    setAuthMessage('')
    const { data, error } = await supabase.functions.invoke<{ access_token: string; refresh_token: string }>(
      'username-login',
      { body: { username: username.trim().toLowerCase(), password } },
    )
    if (error || !data) {
      setAuthMessage('Invalid username or password. If you still need access, contact your community admin.')
      return
    }
    const { error: sessionError } = await supabase.auth.setSession(data)
    if (sessionError) setAuthMessage(`Sign-in could not be completed: ${sessionError.message}`)
  }

  async function signOut() {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) setNotice(`Couldn't sign out: ${error.message}`)
  }

  async function saveSession(kind: PracticeKind, startedAt: string) {
    const endedAt = new Date().toISOString()
    const session: Session = {
      id: newId(),
      user_id: user?.id ?? 'demo',
      kind,
      title: kind === 'prayer' ? 'Prayer time' : kind === 'bible' ? 'Bible reading' : 'Sermon time',
      duration_seconds: Math.max(1, Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000)),
      started_at: startedAt,
      ended_at: endedAt,
    }
    if (supabase && user) {
      const { error } = await supabase.from('practice_sessions').insert(session)
      if (error) {
        setNotice(`Couldn't save your session: ${error.message}`)
        return
      }
    } else {
      const updated = [session, ...sessions]
      setSessions(updated)
      localSave('sessions', updated)
    }
    if (supabase) {
      setSessions((items) => [session, ...items])
      setCommunitySessions((items) => [session, ...items])
    }
    setNotice(`${kind === 'prayer' ? 'Prayer' : kind === 'bible' ? 'Bible reading' : 'Sermon'} session saved. Well done.`)
  }

  async function addPracticeSession(kind: PracticeKind, hours: number, minutes: number, startedAt: string): Promise<boolean> {
    const durationSeconds = (hours * 60 + minutes) * 60
    const startTime = new Date(startedAt)
    if (!Number.isFinite(durationSeconds) || durationSeconds <= 0 || !Number.isFinite(startTime.getTime()) || startTime.getTime() > Date.now()) {
      setNotice('Enter a past start time and a duration greater than zero.')
      return false
    }

    const session: Session = {
      id: newId(),
      user_id: user?.id ?? 'demo',
      kind,
      title: kind === 'prayer' ? 'Prayer time' : kind === 'bible' ? 'Bible reading' : 'Sermon time',
      duration_seconds: durationSeconds,
      started_at: startTime.toISOString(),
      ended_at: new Date(startTime.getTime() + durationSeconds * 1000).toISOString(),
    }
    if (supabase && user) {
      const { error } = await supabase.from('practice_sessions').insert(session)
      if (error) {
        setNotice(`Couldn't save your ${kind} session: ${error.message}`)
        return false
      }
    } else {
      localSave('sessions', [...sessions, session].sort((a, b) => b.started_at.localeCompare(a.started_at)))
    }
    setSessions((items) => [session, ...items].sort((a, b) => b.started_at.localeCompare(a.started_at)))
    if (supabase) {
      setCommunitySessions((items) => [session, ...items].sort((a, b) => b.started_at.localeCompare(a.started_at)))
    }
    setNotice(`${kind === 'prayer' ? 'Prayer' : kind === 'bible' ? 'Bible reading' : 'Sermon'} session added.`)
    return true
  }

  async function removePracticeSession(sessionId: string): Promise<boolean> {
    const session = sessions.find((item) => item.id === sessionId)
    if (!session) {
      setNotice('That session could not be found.')
      return false
    }
    if (supabase && user) {
      const { error } = await supabase.from('practice_sessions').delete().eq('id', sessionId).eq('user_id', user.id).eq('kind', session.kind)
      if (error) {
        setNotice(`Couldn't remove your session: ${error.message}`)
        return false
      }
    } else {
      localSave('sessions', sessions.filter((session) => session.id !== sessionId))
    }
    setSessions((items) => items.filter((session) => session.id !== sessionId))
    setCommunitySessions((items) => items.filter((session) => session.id !== sessionId))
    setNotice('Session removed.')
    return true
  }

  function startTimer(kind: PracticeKind) {
    setActiveTimer({ kind, startedAt: new Date().toISOString() })
    setCurrentTime(Date.now())
  }

  async function stopTimer() {
    if (!activeTimer) return
    const timer = activeTimer
    setActiveTimer(null)
    await saveSession(timer.kind, timer.startedAt)
  }

  async function saveReflection(title: string, content: string, isPublic: boolean): Promise<boolean> {
    const reflection: Reflection = {
      id: newId(),
      user_id: user?.id ?? 'demo',
      title: title.trim() || 'A quiet reflection',
      content: content.trim(),
      is_public: isPublic,
      created_at: new Date().toISOString(),
    }
    if (supabase && user) {
      const { error } = await supabase.from('reflections').insert(reflection)
      if (error) {
        setNotice(`Couldn't save your reflection: ${error.message}`)
        return false
      }
    } else {
      const updated = [reflection, ...reflections]
      setReflections(updated)
      localSave('reflections', updated)
    }
    if (supabase) setReflections((items) => [reflection, ...items])
    setNotice(isPublic ? 'Reflection shared with your community.' : 'Reflection saved privately.')
    return true
  }

  async function saveSermon(preacher: string, title: string, url: string): Promise<boolean> {
    const sermon: Sermon = { id: newId(), user_id: user?.id ?? 'demo', preacher, title, url }
    if (supabase && user) {
      const { error } = await supabase.from('sermons').insert(sermon)
      if (error) {
        setNotice(`Couldn't save this sermon: ${error.message}`)
        return false
      }
    } else {
      const updated = [sermon, ...sermons]
      setSermons(updated)
      localSave('sermons', updated)
    }
    if (supabase) setSermons((items) => [sermon, ...items])
    setNotice('Sermon added to your listening list.')
    return true
  }

  async function saveDailyLog(log: DailyLog): Promise<boolean> {
    if (supabase && user) {
      const { error } = await supabase.from('daily_logs').upsert(
        { ...log, user_id: user.id },
        { onConflict: 'user_id,log_date' },
      )
      if (error) {
        setNotice(`Couldn't save today's tracker: ${error.message}`)
        return false
      }
    }
    const updated = [log, ...dailyLogs.filter((item) => item.log_date !== log.log_date)]
    setDailyLogs(updated)
    if (!supabase) localSave('dailyLogs', updated)
    setNotice('Today’s discipline tracker is saved.')
    return true
  }

  async function saveBook(title: string, author: string, url: string, note: string): Promise<boolean> {
    const book: BookShare = {
      id: newId(),
      user_id: user?.id ?? 'demo',
      title: title.trim(),
      author: author.trim(),
      url: url.trim(),
      note: note.trim(),
      created_at: new Date().toISOString(),
    }
    if (supabase && user) {
      const { error } = await supabase.from('book_recommendations').insert(book)
      if (error) {
        setNotice(`Couldn't share this book: ${error.message}`)
        return false
      }
    } else {
      const updated = [book, ...books]
      setBooks(updated)
      localSave('books', updated)
    }
    if (supabase) setBooks((items) => [book, ...items])
    setNotice('Book recommendation shared with the community.')
    return true
  }

  async function toggleChallengeDay(day: number) {
    const existing = completions.find(
      (item) => item.challenge_key === challenge.key && item.week_start === weekStartKey() && item.day_number === day,
    )
    if (existing) {
      if (supabase && user) {
        const { error } = await supabase
          .from('challenge_completions')
          .delete()
          .match({ user_id: user.id, challenge_key: challenge.key, week_start: weekStartKey(), day_number: day })
        if (error) {
          setNotice(`Couldn't update your challenge: ${error.message}`)
          return
        }
      }
      const updated = completions.filter((item) => item !== existing)
      setCompletions(updated)
      if (!supabase) localSave('completions', updated)
      return
    }
    const completion: ChallengeCompletion = {
      challenge_key: challenge.key,
      week_start: weekStartKey(),
      day_number: day,
    }
    if (supabase && user) {
      const { error } = await supabase.from('challenge_completions').insert({ ...completion, user_id: user.id })
      if (error) {
        setNotice(`Couldn't update your challenge: ${error.message}`)
        return
      }
    }
    const updated = [...completions, completion]
    setCompletions(updated)
    if (!supabase) localSave('completions', updated)
  }

  async function saveDisplayName(name: string) {
    const trimmed = name.trim()
    if (!trimmed) return
    if (supabase && user) {
      const { error } = await supabase.from('profiles').upsert({ id: user.id, display_name: trimmed })
      if (error) {
        setNotice(`Couldn't update your profile: ${error.message}`)
        return
      }
    }
    setProfileName(trimmed)
    if (!supabase) localSave('profileName', trimmed)
    setNotice('Profile updated.')
  }

  if (authLoading) {
    return <div className="loading-screen"><div className="brand-mark"><Leaf size={22} /></div><p>Preparing your quiet place…</p></div>
  }

  if (supabase && !user) {
    return <SignInScreen onSignIn={signIn} message={authMessage} />
  }

  const timerElapsed = activeTimer
    ? formatDuration(Math.floor((currentTime - new Date(activeTimer.startedAt).getTime()) / 1000))
    : '00:00'

  return (
    <div className="app-shell">
      {mobileNavOpen && <button className="mobile-backdrop" aria-label="Close menu" onClick={() => setMobileNavOpen(false)} />}
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <div className="brand"><div className="brand-mark"><Leaf size={20} /></div><span>abide<span className="brand-period">.</span></span></div>
        <div className="sidebar-label">YOUR SPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          {pageItems.map(({ id, label, icon: Icon }) => (
            <button key={id} className={`nav-item ${page === id ? 'nav-active' : ''}`} onClick={() => { setPage(id); setMobileNavOpen(false) }}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>{id === 'challenge' && <span className="nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-verse">
            <Quote size={15} />
            <p>Be still, and know that I am God.</p>
            <span>PSALM 46:10</span>
          </div>
          <div className="profile-button">
            <div className="avatar">{(profileName || 'F').slice(0, 1).toUpperCase()}</div>
            <span className="profile-text"><strong>{profileName || 'Friend'}</strong><small>{isDemo ? 'Local preview' : `@${profiles.find((item) => item.id === user?.id)?.username ?? 'member'}`}</small></span>
            <button className="icon-button" aria-label="Edit profile name" title="Edit profile name" onClick={() => { const name = window.prompt('What name should your community see?', profileName); if (name) void saveDisplayName(name) }}><Pencil size={14} /></button>
            {supabase && <button className="icon-button signout-button" aria-label="Sign out" onClick={(event) => { event.stopPropagation(); void signOut() }}><LogOut size={15} /></button>}
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu icon-button" aria-label="Open menu" onClick={() => setMobileNavOpen(true)}><Menu size={20} /></button>
          <div className="breadcrumb">Your space <span>/</span> <strong>{pageItems.find((item) => item.id === page)?.label}</strong></div>
          <div className="topbar-right">
            {isDemo
              ? <span className="sync-status preview-status"><span /> Preview · saved on this device</span>
              : <button className="sync-status sync-button" onClick={() => { setIsLoading(true); void loadCloudData().finally(() => setIsLoading(false)) }}><span className={isLoading ? 'syncing' : ''} />{isLoading ? 'Syncing…' : 'Synced to your account'}</button>}
            <div className="top-avatar">{(profileName || 'F').slice(0, 1).toUpperCase()}</div>
          </div>
        </header>
        {isDemo && <div className="preview-notice"><ShieldCheck size={15} /><span>Preview mode — your entries stay in this browser. Connect Supabase to enable private accounts and sync across devices.</span></div>}
        {notice && <div className="toast" role="status">{notice}<button className="icon-button" aria-label="Dismiss" onClick={() => setNotice('')}><X size={15} /></button></div>}

        <div className="page-content">
          {page === 'home' && <HomePage
            name={profileName} sessions={sessions} todayMinutes={todayMinutes} todayLog={todayLog}
            challenge={challenge} weekCount={thisWeekCompletions.length} reflections={reflections} timestamp={currentTime} weekStart={weekStartKey()}
            onNavigate={setPage} activeTimer={activeTimer} timerElapsed={timerElapsed}
            onStart={startTimer} onStop={() => void stopTimer()} isDemo={isDemo}
          />}
          {page === 'practice' && <PracticePage sessions={sessions} sermons={sermons} activeTimer={activeTimer} timerElapsed={timerElapsed} now={currentTime} onStart={startTimer} onStop={() => void stopTimer()} onSaveSermon={saveSermon} onAddPracticeSession={addPracticeSession} onRemovePracticeSession={removePracticeSession} />}
          {page === 'journal' && <JournalPage reflections={reflections} userId={user?.id ?? 'demo'} onSave={saveReflection} />}
          {page === 'challenge' && <ChallengePage challenge={challenge} completions={thisWeekCompletions} onToggle={toggleChallengeDay} initialSelectedDay={Math.min(7, Math.max(1, (new Date(currentTime).getDay() + 6) % 7 + 1))} />}
          {page === 'community' && <CommunityPage reflections={reflections} books={books} userId={user?.id ?? 'demo'} onSaveBook={saveBook} onNavigate={setPage} />}
          {page === 'accountability' && <AccountabilityPage profiles={profiles} sessions={communitySessions} userId={user?.id ?? 'demo'} currentWeekStart={currentWeekStart} />}
          {page === 'home' && <DisciplineCard key={todayLog ? JSON.stringify(todayLog) : 'empty'} existing={todayLog} onSave={saveDailyLog} />}
          {page === 'home' && <FooterNote />}
        </div>
      </main>
    </div>
  )
}

function SignInScreen({ onSignIn, message }: { onSignIn: (username: string, password: string) => Promise<void>; message: string }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  async function submit(event: FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    await onSignIn(username, password)
    setSubmitting(false)
  }
  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="brand auth-brand"><div className="brand-mark"><Leaf size={20} /></div><span>abide<span className="brand-period">.</span></span></div>
        <div className="auth-symbol"><Leaf size={25} /></div>
        <p className="eyebrow">A GENTLER RHYTHM</p>
        <h1>Your quiet place<br />to grow in faith.</h1>
        <p className="auth-intro">Sign in to pick up where you left off. Your reflections and rhythms are yours to keep.</p>
        <form className="auth-form" onSubmit={(event) => void submit(event)}>
          <label>Username<input type="text" autoComplete="username" placeholder="your.username" value={username} onChange={(event) => setUsername(event.target.value)} required /></label>
          <label>Password<input type="password" autoComplete="current-password" placeholder="Your password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
          {message && <p className="form-error" role="alert">{message}</p>}
          <button className="button button-primary auth-submit" disabled={submitting}>{submitting ? 'Signing in…' : 'Sign in'}<ArrowRight size={17} /></button>
        </form>
        <p className="auth-help">Community access is invite-only. Ask your church admin for an account.</p>
      </div>
      <div className="auth-side"><div className="auth-side-inner"><span className="auth-side-kicker">GROW AT YOUR OWN PACE</span><h2>Small moments.<br />Deep roots.</h2><p>A personal rhythm of prayer, Scripture, reflection, and life together.</p><div className="auth-side-verse">“Draw near to God, and he will draw near to you.”<span>JAMES 4:8</span></div></div></div>
    </div>
  )
}

function HomePage({
  name, sessions, todayMinutes, todayLog, challenge, weekCount, reflections, onNavigate, activeTimer, timerElapsed, onStart, onStop, isDemo, timestamp, weekStart,
}: {
  name: string; sessions: Session[]; todayMinutes: number; todayLog?: DailyLog
  challenge: typeof challenges[number]; weekCount: number; reflections: Reflection[]; onNavigate: (page: Page) => void
  activeTimer: ActiveTimer | null; timerElapsed: string; onStart: (kind: PracticeKind) => void; onStop: () => void; isDemo: boolean
  timestamp: number; weekStart: string
}) {
  const publicReflections = reflections.filter((item) => item.is_public).slice(0, 2)
  const countThisWeek = sessions.filter((item) => new Date(item.started_at).getTime() >= new Date(`${weekStart}T00:00:00`).getTime()).length
  return (
    <>
      <section className="welcome-row">
        <div><p className="eyebrow">{new Date(timestamp).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).toUpperCase()}</p><h1>{greeting()}, {name || 'friend'}<span className="title-dot">.</span></h1><p className="welcome-copy">Take a breath. There’s no rush to become — just space to begin again.</p></div>
        <div className="welcome-mark"><span>✳</span><small>one day<br />at a time</small></div>
      </section>

      <section className="hero-card">
        <div className="hero-copy"><span className="hero-kicker"><Sparkles size={14} /> YOUR DAILY RHYTHM</span><h2>A little time with God<br />changes everything.</h2><p>Show up as you are. Begin with what feels right today.</p><button className="button button-light" onClick={() => onNavigate('practice')}>Begin your practice <ArrowRight size={16} /></button></div>
        <div className="hero-illustration" aria-hidden="true"><div className="sun-disc" /><div className="hill hill-back" /><div className="hill hill-front" /><div className="hero-cross"><span /><i /></div><div className="hero-star star-one">✦</div><div className="hero-star star-two">✦</div></div>
        <span className="hero-caption">PSALM 119:105</span>
      </section>

      <div className="section-heading"><div><p className="eyebrow">A MOMENT FOR YOU</p><h2>Your rhythms</h2></div><button className="text-link" onClick={() => onNavigate('practice')}>View all <ArrowRight size={15} /></button></div>
      <section className="rhythm-grid">
        <article className={`rhythm-card prayer-card ${activeTimer?.kind === 'prayer' ? 'card-running' : ''}`}><div className="rhythm-top"><span className="rhythm-icon prayer-icon"><Heart size={18} /></span><span className="rhythm-count">{sessions.filter((item) => item.kind === 'prayer').length} sessions</span></div><h3>Prayer</h3><p>A little stillness, a little honesty.</p>{activeTimer?.kind === 'prayer' ? <button className="timer-running" onClick={() => onStop()}><span className="live-dot" />{timerElapsed}<span className="stop-label">End session</span></button> : <button className="start-link" disabled={!!activeTimer} onClick={() => onStart('prayer')}><Play size={14} fill="currentColor" /> Start a timer <ArrowDownRight size={14} /></button>}</article>
        <article className={`rhythm-card bible-card ${activeTimer?.kind === 'bible' ? 'card-running' : ''}`}><div className="rhythm-top"><span className="rhythm-icon bible-icon"><BookOpen size={18} /></span><span className="rhythm-count">{sessions.filter((item) => item.kind === 'bible').length} sessions</span></div><h3>Bible reading</h3><p>Let the words meet you where you are.</p>{activeTimer?.kind === 'bible' ? <button className="timer-running" onClick={() => onStop()}><span className="live-dot" />{timerElapsed}<span className="stop-label">End session</span></button> : <button className="start-link" disabled={!!activeTimer} onClick={() => onStart('bible')}><Play size={14} fill="currentColor" /> Start a timer <ArrowDownRight size={14} /></button>}</article>
        <article className={`rhythm-card sermon-card ${activeTimer?.kind === 'sermon' ? 'card-running' : ''}`}><div className="rhythm-top"><span className="rhythm-icon sermon-icon"><Library size={18} /></span><span className="rhythm-count">{sessions.filter((item) => item.kind === 'sermon').length} sessions</span></div><h3>Sermon</h3><p>Listen closely and carry the message.</p>{activeTimer?.kind === 'sermon' ? <button className="timer-running" onClick={() => onStop()}><span className="live-dot" />{timerElapsed}<span className="stop-label">End session</span></button> : <button className="start-link" disabled={!!activeTimer} onClick={() => onStart('sermon')}><Play size={14} fill="currentColor" /> Start a timer <ArrowDownRight size={14} /></button>}</article>
        <article className="rhythm-card journal-card" onClick={() => onNavigate('journal')}><div className="rhythm-top"><span className="rhythm-icon journal-icon"><BookText size={18} /></span><span className="rhythm-count">{reflections.length} entries</span></div><h3>Reflection</h3><p>Notice what’s stirring in your heart.</p><button className="start-link">Write a reflection <ArrowDownRight size={14} /></button></article>
      </section>

      <div className="home-bottom-grid">
        <section className="challenge-mini">
          <div className="mini-heading"><div><span className="eyebrow">THIS WEEK’S JOURNEY</span><h3>{challenge.title}</h3></div><span className={`challenge-mini-icon ${challenge.color}`}><challenge.icon size={18} /></span></div>
          <p>{challenge.description} One verse, one day at a time.</p>
          <div className="week-progress">{Array.from({ length: 7 }, (_, index) => <span key={index} className={index < weekCount ? 'week-day week-done' : 'week-day'}>{index < weekCount ? <Check size={12} /> : index + 1}</span>)}</div>
          <button className="text-link" onClick={() => onNavigate('challenge')}>Continue challenge <ArrowRight size={15} /></button>
        </section>
        <section className="daily-summary">
          <div className="summary-title"><div><span className="eyebrow">TODAY, GENTLY</span><h3>Your day in moments</h3></div><span className="summary-date">{new Date(timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span></div>
          <div className="summary-stats"><div><strong>{formatHoursMinutes(todayMinutes * 60)}</strong><span>in practice</span></div><div><strong>{countThisWeek}<small>×</small></strong><span>this week</span></div><div><strong>{todayLog ? todayLog.spiritual_actions.length : '—'}</strong><span>moments noticed</span></div></div>
          <button className="summary-prompt" onClick={() => onNavigate('home')}><span className="summary-check">{todayLog ? <Check size={14} /> : <Plus size={14} />}</span>{todayLog ? 'You checked in with yourself today.' : 'Close your day with a gentle check-in.'}<ArrowRight size={14} /></button>
        </section>
      </div>
      <section className="community-peek">
        <div className="community-peek-head"><div><span className="eyebrow">GROWING TOGETHER</span><h3>A little wisdom from the community</h3></div><button className="text-link" onClick={() => onNavigate('community')}>Visit community <ArrowRight size={15} /></button></div>
        {publicReflections.length > 0 ? <div className="peek-quotes">{publicReflections.map((item) => <article key={item.id} className="peek-quote"><Quote size={15} /><p>{item.content}</p><small>{item.title}</small></article>)}</div> : <p className="empty-community">A quiet corner for shared reflections and book recommendations. <button className="inline-link" onClick={() => onNavigate('community')}>Visit the community</button></p>}
      </section>
      {isDemo && <p className="demo-caption"><ShieldCheck size={14} /> Your sample workspace is local to this browser. Configure Supabase for private cross-device sync.</p>}
    </>
  )
}

function PracticePage({ sessions, sermons, activeTimer, timerElapsed, now, onStart, onStop, onSaveSermon, onAddPracticeSession, onRemovePracticeSession }: {
  sessions: Session[]; sermons: Sermon[]; activeTimer: ActiveTimer | null; timerElapsed: string; now: number
  onStart: (kind: PracticeKind) => void; onStop: () => void
  onSaveSermon: (preacher: string, title: string, url: string) => Promise<boolean>
  onAddPracticeSession: (kind: PracticeKind, hours: number, minutes: number, startedAt: string) => Promise<boolean>
  onRemovePracticeSession: (sessionId: string) => Promise<boolean>
}) {
  const [showForm, setShowForm] = useState(false)
  const [preacher, setPreacher] = useState('')
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [showPrayerForm, setShowPrayerForm] = useState(false)
  const [practiceKind, setPracticeKind] = useState<PracticeKind>('prayer')
  const [prayerHours, setPrayerHours] = useState('0')
  const [prayerMinutes, setPrayerMinutes] = useState('0')
  const [prayerStartedAt, setPrayerStartedAt] = useState(() => localDateTimeValue(new Date()))
  const [savingPrayer, setSavingPrayer] = useState(false)
  async function submit(event: FormEvent) {
    event.preventDefault()
    const saved = await onSaveSermon(preacher, title, url)
    if (!saved) return
    setPreacher(''); setTitle(''); setUrl(''); setShowForm(false)
  }
  async function submitPrayerSession(event: FormEvent) {
    event.preventDefault()
    setSavingPrayer(true)
    const saved = await onAddPracticeSession(practiceKind, Number(prayerHours), Number(prayerMinutes), prayerStartedAt)
    setSavingPrayer(false)
    if (!saved) return
    setPrayerHours('0')
    setPrayerMinutes('0')
    setPrayerStartedAt(localDateTimeValue(new Date()))
    setShowPrayerForm(false)
  }
  return (
    <>
      <PageIntro eyebrow="MAKE ROOM FOR WHAT MATTERS" title="Daily practice" copy="Your time with God is yours. Start where you are, and let the small moments add up." />
      <section className="practice-start-grid">
        {(['prayer', 'bible', 'sermon'] as const).map((kind) => <article key={kind} className={`practice-start-card ${kind}`}>
          <span className={`practice-large-icon ${kind}`} >{kind === 'prayer' ? <Heart size={22} /> : kind === 'bible' ? <BookOpen size={22} /> : <Library size={22} />}</span>
          <div><p className="eyebrow">{kind === 'prayer' ? 'MAKE SPACE TO LISTEN' : kind === 'bible' ? 'LET THE WORDS SETTLE' : 'HEAR THE MESSAGE'}</p><h2>{kind === 'prayer' ? 'Prayer' : kind === 'bible' ? 'Bible reading' : 'Sermon'}</h2><p>{kind === 'prayer' ? 'Begin with a breath. Bring all of yourself.' : kind === 'bible' ? 'Read slowly. There is no need to hurry.' : 'Listen closely and take what stays with you.'}</p></div>
          {activeTimer?.kind === kind ? <button className="button button-primary" onClick={onStop}><Pause size={16} fill="currentColor" /> End · {timerElapsed}</button> : <button className="button button-outline" disabled={!!activeTimer} onClick={() => onStart(kind)}><Play size={15} fill="currentColor" /> Start timer</button>}
        </article>)}
      </section>
      <section className="content-card session-history">
        <div className="section-heading compact"><div><p className="eyebrow">YOUR JOURNEY</p><h2>Recent sessions</h2></div><div className="session-heading-actions"><span className="count-pill">{sessions.length} total</span><button className="button button-outline button-small" onClick={() => setShowPrayerForm(!showPrayerForm)}><Plus size={14} /> Add session time</button></div></div>
        {showPrayerForm && <form className="inline-form prayer-session-form" onSubmit={(event) => void submitPrayerSession(event)}>
          <label>Practice<select value={practiceKind} onChange={(event) => setPracticeKind(event.target.value as PracticeKind)}><option value="prayer">Prayer</option><option value="bible">Bible reading</option><option value="sermon">Sermon</option></select></label>
          <label>Started at<input type="datetime-local" value={prayerStartedAt} max={localDateTimeValue(new Date(now))} onChange={(event) => setPrayerStartedAt(event.target.value)} required /></label>
          <label>Hours<input type="number" min="0" step="1" value={prayerHours} onChange={(event) => setPrayerHours(event.target.value)} required /></label>
          <label>Minutes<input type="number" min="0" max="59" step="1" value={prayerMinutes} onChange={(event) => setPrayerMinutes(event.target.value)} required /></label>
          <button className="button button-primary button-small" disabled={savingPrayer}><Save size={14} /> {savingPrayer ? 'Saving…' : 'Save session'}</button>
        </form>}
        {sessions.length ? <div className="session-list">{sessions.map((item) => <div className="session-row" key={item.id}><span className={`session-kind-icon ${item.kind}`}>{item.kind === 'prayer' ? <Heart size={16} /> : item.kind === 'bible' ? <BookOpen size={16} /> : <Library size={16} />}</span><div className="session-main"><strong>{item.title}</strong><small>{new Date(item.started_at).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} · {new Date(item.started_at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</small></div><span className="session-duration"><Clock3 size={14} /> {formatHoursMinutes(item.duration_seconds)}</span><button className="icon-button session-delete" aria-label="Remove saved session" title="Remove session" onClick={() => { if (window.confirm('Remove this saved session?')) void onRemovePracticeSession(item.id) }}><Trash2 size={15} /></button></div>)}</div> : <EmptyState icon={Clock3} title="Your sessions will find a home here" copy="Start a prayer, Bible reading, or sermon timer whenever you’re ready." />}
      </section>
      <section className="content-card sermon-section">
        <div className="section-heading compact"><div><p className="eyebrow">LISTEN & LEARN</p><h2>Sermons you love</h2></div><button className="button button-outline button-small" onClick={() => setShowForm(!showForm)}><Plus size={15} /> Add a sermon</button></div>
        {showForm && <form className="inline-form sermon-form" onSubmit={(event) => void submit(event)}><label>Preacher<input value={preacher} onChange={(event) => setPreacher(event.target.value)} placeholder="e.g. Pastor Jordan" required /></label><label>Sermon title<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="A message that stayed with you" required /></label><label>Link<input type="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://…" required /></label><button className="button button-primary button-small"><Save size={14} /> Save sermon</button></form>}
        {sermons.length ? <div className="sermon-list">{sermons.map((sermon) => <a className="sermon-row" href={sermon.url} target="_blank" rel="noreferrer" key={sermon.id}><span className="sermon-play"><Play size={13} fill="currentColor" /></span><span><strong>{sermon.title}</strong><small>{sermon.preacher}</small></span><ArrowRight size={15} /></a>)}</div> : <EmptyState icon={Library} title="Keep your favorite messages close" copy="Save links to sermons you want to revisit." />}
      </section>
    </>
  )
}

function JournalPage({ reflections, userId, onSave }: {
  reflections: Reflection[]; userId: string; onSave: (title: string, content: string, isPublic: boolean) => Promise<boolean>
}) {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [isPublic, setIsPublic] = useState(false)
  const [saving, setSaving] = useState(false)
  const mine = reflections.filter((item) => item.user_id === userId)
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!content.trim()) return
    setSaving(true)
    const saved = await onSave(title, content, isPublic)
    if (!saved) {
      setSaving(false)
      return
    }
    setTitle(''); setContent(''); setIsPublic(false); setSaving(false)
  }
  return (
    <>
      <PageIntro eyebrow="NOTICE WHAT STAYS WITH YOU" title="A place to reflect" copy="Write without needing to have it all figured out. Your words are private unless you choose to share them." />
      <section className="journal-composer content-card">
        <div className="composer-heading"><div className="composer-icon"><BookText size={19} /></div><div><h2>What’s on your heart?</h2><p>A verse, a question, a moment from today — begin anywhere.</p></div></div>
        <form onSubmit={(event) => void submit(event)}>
          <input className="journal-title-input" placeholder="Give this reflection a title (optional)" value={title} onChange={(event) => setTitle(event.target.value)} />
          <textarea className="journal-textarea" placeholder="Start writing here…" value={content} onChange={(event) => setContent(event.target.value)} required rows={7} />
          <div className="composer-actions"><label className="share-toggle"><input type="checkbox" checked={isPublic} onChange={(event) => setIsPublic(event.target.checked)} /><span className="toggle-track"><i /></span><span><strong>Share with community</strong><small>{isPublic ? 'Visible to signed-in community members' : 'Only you can see this reflection'}</small></span></label><button className="button button-primary" disabled={saving || !content.trim()}><Save size={15} />{saving ? 'Saving…' : 'Save reflection'}</button></div>
        </form>
      </section>
      <div className="section-heading"><div><p className="eyebrow">YOUR NOTEBOOK</p><h2>Past reflections</h2></div><span className="count-pill">{mine.length} entries</span></div>
      {mine.length ? <div className="reflection-grid">{mine.map((item) => <ReflectionCard key={item.id} item={item} mine />)}</div> : <div className="empty-card"><BookText size={22} /><h3>Your words make this space yours</h3><p>Saved reflections will be here when you’re ready to return to them.</p></div>}
    </>
  )
}

function ChallengePage({ challenge, completions, onToggle, initialSelectedDay }: {
  challenge: typeof challenges[number]; completions: ChallengeCompletion[]; onToggle: (day: number) => Promise<void>; initialSelectedDay: number
}) {
  const [selectedDay, setSelectedDay] = useState(initialSelectedDay)
  const done = completions.some((item) => item.day_number === selectedDay)
  const verse = challenge.verses[selectedDay - 1]
  return (
    <>
      <PageIntro eyebrow="ONE WEEK, ONE WORD AT A TIME" title="Scripture challenge" copy="Choose a theme for the week. Sit with one verse each day, and let memorizing become a kind of meditation." />
      <section className={`challenge-hero ${challenge.color}`}>
        <div className="challenge-hero-symbol"><challenge.icon size={29} /></div><div className="challenge-hero-copy"><p className="eyebrow">THIS WEEK’S THEME</p><h2>{challenge.title}</h2><p>{challenge.description} Take it at your own pace.</p></div><div className="challenge-hero-progress"><strong>{completions.length}<span>/7</span></strong><small>days practiced</small><div className="progress-track"><span style={{ width: `${(completions.length / 7) * 100}%` }} /></div></div>
      </section>
      <section className="challenge-layout">
        <div className="content-card verse-card"><div className="verse-card-top"><span className="eyebrow">DAY {selectedDay} · TAKE A MOMENT</span><span className={`verse-status ${done ? 'verse-done' : ''}`}>{done ? <><CheckCircle2 size={14} /> Memorized</> : 'Ready when you are'}</span></div><div className="verse-body"><Quote size={23} /><blockquote>{verse[1]}</blockquote><p className="verse-reference">{verse[0]} <span>· King James Version</span></p></div><div className="memorize-tip"><Sparkles size={15} /><p>Read it slowly. Say it aloud. Return to it when the day gets noisy.</p></div><button className={`button ${done ? 'button-soft' : 'button-primary'}`} onClick={() => void onToggle(selectedDay)}>{done ? <><Check size={15} /> Mark for another day</> : <><CheckCircle2 size={15} /> I’ve memorized this</>}</button></div>
        <aside className="content-card challenge-week"><div className="section-heading compact"><div><p className="eyebrow">YOUR WEEK</p><h2>Seven small steps</h2></div></div><div className="challenge-day-list">{challenge.verses.map((item, index) => { const day = index + 1; const isDone = completions.some((entry) => entry.day_number === day); return <button key={day} className={`challenge-day ${selectedDay === day ? 'selected-day' : ''} ${isDone ? 'completed-day' : ''}`} onClick={() => setSelectedDay(day)}><span className="day-check">{isDone ? <Check size={13} /> : day}</span><span><strong>Day {day}</strong><small>{item[0]}</small></span>{selectedDay === day && <ArrowRight size={15} />}</button>})}</div><p className="challenge-encouragement"><Heart size={14} /> No streaks. No guilt. Just a little more rooted each day.</p></aside>
      </section>
    </>
  )
}

function CommunityPage({ reflections, books, userId, onSaveBook, onNavigate }: {
  reflections: Reflection[]; books: BookShare[]; userId: string
  onSaveBook: (title: string, author: string, url: string, note: string) => Promise<boolean>
  onNavigate: (page: Page) => void
}) {
  const [showBookForm, setShowBookForm] = useState(false)
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [url, setUrl] = useState('')
  const [note, setNote] = useState('')
  const sharedReflections = reflections.filter((item) => item.is_public)
  async function submit(event: FormEvent) {
    event.preventDefault()
    const saved = await onSaveBook(title, author, url, note)
    if (!saved) return
    setTitle(''); setAuthor(''); setUrl(''); setNote(''); setShowBookForm(false)
  }
  return (
    <>
      <PageIntro eyebrow="A SMALL COMMUNITY, GROWING TOGETHER" title="The common table" copy="A place for encouragement, honest reflection, and books that have helped along the way." />
      <section className="community-welcome"><div className="community-welcome-icon"><HeartHandshake size={23} /></div><div><strong>Share with care.</strong><p>Only reflections you mark as public are shown here. Book sharing is for recommendations and links — not copyrighted book files or full text.</p></div><button className="button button-outline button-small" onClick={() => onNavigate('accountability')}><UsersRound size={14} /> Community rhythms</button><span className="community-lock"><ShieldCheck size={16} /> Members only</span></section>
      <div className="community-columns">
        <section className="content-card community-reflections"><div className="section-heading compact"><div><p className="eyebrow">WORDS FROM OUR COMMUNITY</p><h2>Shared reflections</h2></div><span className="count-pill">{sharedReflections.length}</span></div>
          {sharedReflections.length ? <div className="reflection-grid">{sharedReflections.map((item) => <ReflectionCard key={item.id} item={item} mine={item.user_id === userId} />)}</div> : <div className="community-empty"><MessageCircle size={23} /><h3>A little quiet for now</h3><p>When someone shares a reflection, it will be waiting here.</p></div>}
        </section>
        <section className="content-card book-community"><div className="section-heading compact"><div><p className="eyebrow">BOOKS WORTH PASSING ON</p><h2>Reading shelf</h2></div><button className="icon-button add-book-button" aria-label="Recommend a book" onClick={() => setShowBookForm(!showBookForm)}><Plus size={18} /></button></div>
          <p className="books-intro">Thoughtful recommendations from the community.</p>
          {showBookForm && <form className="book-form" onSubmit={(event) => void submit(event)}><label>Book title<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Title" required /></label><label>Author<input value={author} onChange={(event) => setAuthor(event.target.value)} placeholder="Author" required /></label><label>Publisher or author link<input type="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://…" /></label><label>Why you recommend it<textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="A few words about what stayed with you…" rows={2} /></label><button className="button button-primary button-small"><Plus size={14} /> Share recommendation</button></form>}
          {books.length ? <div className="book-list">{books.map((book) => <article key={book.id} className="book-item"><span className="book-cover"><BookOpen size={19} /></span><div className="book-info"><strong>{book.title}</strong><span>by {book.author}</span>{book.note && <p>{book.note}</p>}{book.url && <a href={book.url} target="_blank" rel="noreferrer">Find the book <ArrowRight size={13} /></a>}</div></article>)}</div> : !showBookForm && <div className="empty-book"><Library size={22} /><p>Books you recommend to the community will live here.</p><button className="text-link" onClick={() => setShowBookForm(true)}>Add the first one <ArrowRight size={14} /></button></div>}
        </section>
      </div>
    </>
  )
}

function AccountabilityPage({ profiles, sessions, userId, currentWeekStart }: {
  profiles: MemberProfile[]; sessions: Session[]; userId: string; currentWeekStart: string
}) {
  const [showPreviousWeek, setShowPreviousWeek] = useState(false)
  const displayedWeekStart = new Date(`${currentWeekStart}T00:00:00`)
  if (showPreviousWeek) displayedWeekStart.setDate(displayedWeekStart.getDate() - 7)
  const dates = weekDateKeys(dateKey(displayedWeekStart))
  const orderedProfiles = [...profiles].sort((a, b) => a.display_name.localeCompare(b.display_name))
  const secondsFor = (rows: Session[], kind: PracticeKind) =>
    rows.filter((item) => item.kind === kind).reduce((sum, item) => sum + item.duration_seconds, 0)
  return (
    <>
      <PageIntro eyebrow="SHOWING UP, SIDE BY SIDE" title="Community rhythms" copy="Encourage one another by seeing the time your community makes for prayer, Bible reading, and sermons." />
      <section className="community-welcome accountability-notice">
        <div className="community-welcome-icon"><ShieldCheck size={21} /></div>
        <div><strong>Shared with your signed-in community</strong><p>Members can see prayer, Bible reading, and sermon session times and durations. Reflections, saved sermons, and daily check-ins stay private unless you share a reflection.</p></div>
        <span className="community-lock"><UsersRound size={15} /> Members only</span>
      </section>
      <div className="accountability-heading"><div><p className="eyebrow">{showPreviousWeek ? 'PREVIOUS WEEK' : 'THIS WEEK'} · {dates[0]} — {dates[6]}</p><h2>Small moments, faithfully kept</h2></div><div className="accountability-controls"><button className="button button-outline button-small" aria-pressed={showPreviousWeek} onClick={() => setShowPreviousWeek(!showPreviousWeek)}>{showPreviousWeek ? 'Show this week' : 'Show previous week'}</button><span className="count-pill">{orderedProfiles.length} members</span></div></div>
      {orderedProfiles.length ? <div className="member-rhythm-grid">{orderedProfiles.map((member) => {
        const memberSessions = sessions.filter((item) => {
          const date = localDateKey(item.started_at)
          return item.user_id === member.id && date >= dates[0] && date <= dates[6]
        })
        const prayerSeconds = secondsFor(memberSessions, 'prayer')
        const bibleSeconds = secondsFor(memberSessions, 'bible')
        const sermonSeconds = secondsFor(memberSessions, 'sermon')
        const spiritualSeconds = prayerSeconds + bibleSeconds + sermonSeconds
        return <article className="member-rhythm-card" key={member.id}>
          <header className="member-card-header"><div className="member-avatar">{member.display_name.slice(0, 1).toUpperCase()}</div><div className="member-ident"><strong>{member.display_name}{member.id === userId && <span className="you-pill">You</span>}</strong><small>@{member.username}</small></div><span className="member-week-count">{memberSessions.length} {memberSessions.length === 1 ? 'session' : 'sessions'}</span></header>
          <div className="member-total-grid"><div className="member-total prayer-total"><Heart size={15} /><strong>{formatHoursMinutes(prayerSeconds)}</strong><span>Prayer</span></div><div className="member-total bible-total"><BookOpen size={15} /><strong>{formatHoursMinutes(bibleSeconds)}</strong><span>Bible reading</span></div><div className="member-total sermon-total"><Library size={15} /><strong>{formatHoursMinutes(sermonSeconds)}</strong><span>Sermon</span></div><div className="member-total spiritual-total"><Sparkles size={15} /><strong>{formatHoursMinutes(spiritualSeconds)}</strong><span>Total spirituality</span></div></div>
          <div className="member-day-list">{dates.map((date) => {
            const daySessions = memberSessions.filter((item) => localDateKey(item.started_at) === date)
            const prayer = secondsFor(daySessions, 'prayer')
            const bible = secondsFor(daySessions, 'bible')
            const sermon = secondsFor(daySessions, 'sermon')
            return <div className="member-day-row" key={date}><span className="member-day-date">{new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' })}</span><span className="member-day-time prayer-time"><Heart size={12} />{prayer ? formatHoursMinutes(prayer) : '—'}</span><span className="member-day-time bible-time"><BookOpen size={12} />{bible ? formatHoursMinutes(bible) : '—'}</span><span className="member-day-time sermon-time"><Library size={12} />{sermon ? formatHoursMinutes(sermon) : '—'}</span></div>
          })}</div>
          {memberSessions.length > 0 && <details className="member-session-details"><summary>Recent session times</summary><div className="member-session-list">{memberSessions.slice(0, 5).map((item) => <div className="member-session-row" key={item.id}><span>{item.kind === 'prayer' ? <Heart size={13} /> : item.kind === 'bible' ? <BookOpen size={13} /> : <Library size={13} />}{item.kind === 'prayer' ? 'Prayer' : item.kind === 'bible' ? 'Bible reading' : 'Sermon'}</span><small>{new Date(item.started_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · {new Date(item.started_at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</small><strong>{formatHoursMinutes(item.duration_seconds)}</strong></div>)}</div></details>}
          {memberSessions.length === 0 && <p className="member-no-sessions">No sessions recorded during this week.</p>}
        </article>
      })}</div> : <div className="empty-card"><UsersRound size={23} /><h3>Your community will gather here</h3><p>Once invited members sign in, their shared prayer, Bible reading, and sermon timing will appear here.</p></div>}
    </>
  )
}

function DisciplineCard({ existing, onSave }: { existing?: DailyLog; onSave: (log: DailyLog) => Promise<boolean> }) {
  const [open, setOpen] = useState(false)
  const [mood, setMood] = useState(existing?.mood ?? 3)
  const [spiritualActions, setSpiritualActions] = useState(existing?.spiritual_actions ?? [])
  const [distractions, setDistractions] = useState(existing?.distractions ?? [])
  const [note, setNote] = useState(existing?.note ?? '')
  const toggle = (list: string[], setList: (values: string[]) => void, value: string) => {
    setList(list.includes(value) ? list.filter((item) => item !== value) : [...list, value])
  }
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (await onSave({ log_date: todayKey(), mood, spiritual_actions: spiritualActions, distractions, note })) setOpen(false)
  }
  return (
    <section className="discipline-card">
      <div className="discipline-intro"><span className="discipline-icon"><Sparkles size={19} /></span><div><p className="eyebrow">END-OF-DAY PAUSE</p><h2>How did your spirit feel today?</h2><p>Not a scorecard. Just a moment to notice, without judgment.</p></div></div>
      {!open ? <div className="discipline-preview"><div className="day-mood"><span className="eyebrow">{existing ? 'YOUR CHECK-IN' : 'A GENTLE CHECK-IN'}</span><div className="mood-options">{['Heavy', 'Tender', 'Steady', 'Hopeful', 'Light'].map((label, index) => <span key={label} className={`mood-pill ${existing?.mood === index + 1 ? 'mood-selected' : ''}`}>{['○', '◔', '◑', '◕', '●'][index]} {label}</span>)}</div></div><button className="button button-soft" onClick={() => setOpen(true)}>{existing ? 'Update today’s check-in' : 'Reflect on today'} <ArrowRight size={15} /></button></div> : <form className="discipline-form" onSubmit={(event) => void submit(event)}><label className="form-label">What was the tone of your day?</label><div className="mood-selector">{['Heavy', 'Tender', 'Steady', 'Hopeful', 'Light'].map((label, index) => <button type="button" key={label} className={`mood-choice ${mood === index + 1 ? 'mood-active' : ''}`} onClick={() => setMood(index + 1)}><span>{['○', '◔', '◑', '◕', '●'][index]}</span>{label}</button>)}</div><div className="checkin-columns"><fieldset><legend>What nourished you?</legend><div className="chip-list">{spiritualOptions.map((item) => <button type="button" className={`choice-chip ${spiritualActions.includes(item) ? 'chip-selected' : ''}`} key={item} onClick={() => toggle(spiritualActions, setSpiritualActions, item)}>{spiritualActions.includes(item) && <Check size={12} />}{item}</button>)}</div></fieldset><fieldset><legend>What pulled you away?</legend><div className="chip-list">{distractionOptions.map((item) => <button type="button" className={`choice-chip ${distractions.includes(item) ? 'chip-selected chip-warm' : ''}`} key={item} onClick={() => toggle(distractions, setDistractions, item)}>{distractions.includes(item) && <Check size={12} />}{item}</button>)}</div></fieldset></div><label className="form-label">A thought to carry with you <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={2} placeholder="What would you like to remember from today?" /></label><div className="discipline-actions"><button type="button" className="button button-quiet" onClick={() => setOpen(false)}>Cancel</button><button className="button button-primary"><Save size={15} /> Save this moment</button></div></form>}
    </section>
  )
}

function ReflectionCard({ item, mine }: { item: Reflection; mine: boolean }) {
  return <article className={`reflection-card ${mine ? 'reflection-mine' : ''}`}><span className="reflection-quote-mark">“</span><p>{item.content}</p><div className="reflection-footer"><span>{item.title}</span><small>{mine ? 'Your reflection' : new Date(item.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</small></div></article>
}

function PageIntro({ eyebrow, title, copy }: { eyebrow: string; title: string; copy: string }) {
  return <section className="page-intro"><p className="eyebrow">{eyebrow}</p><h1>{title}<span className="title-dot">.</span></h1><p>{copy}</p></section>
}

function EmptyState({ icon: Icon, title, copy }: { icon: LucideIcon; title: string; copy: string }) {
  return <div className="empty-state"><span><Icon size={20} /></span><strong>{title}</strong><p>{copy}</p></div>
}

function FooterNote() {
  return <footer className="page-footer"><span>“Come to me, all who labor and are heavy laden, and I will give you rest.”</span><small>MATTHEW 11:28 · A REMINDER, NOT A REQUIREMENT</small></footer>
}

export default App
