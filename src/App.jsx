import { useEffect, useState } from 'react'
import './App.css'
import { saveUserScore, signInWithEmail, signUpWithEmail } from './lib/supabase'

const baseUser = {
  name: 'Eeshika',
  username: 'eeshika',
  email: 'eeshika@skillrush.gg',
  avatar: '🎮',
  level: 12,
  gamesPlayed: 45,
  totalScore: 5600,
  rank: 5,
  coins: 250,
  bestScore: 980,
}

const featuredGames = [
  { id: 'tic', name: 'Tic Tac Toe', type: 'Arcade duel', difficulty: 'Easy', accent: 'linear-gradient(135deg, #6d28d9, #22d3ee)' },
  { id: 'memory', name: 'Memory Rush', type: 'Focus sprint', difficulty: 'Medium', accent: 'linear-gradient(135deg, #7c3aed, #fb7185)' },
  { id: 'snake', name: 'Snake Sprint', type: 'Speed run', difficulty: 'Hard', accent: 'linear-gradient(135deg, #8b5cf6, #14b8a6)' },
  { id: 'quiz', name: 'Quiz Battle', type: 'Brain boost', difficulty: 'Easy', accent: 'linear-gradient(135deg, #9333ea, #f59e0b)' },
  { id: 'wordle', name: 'Wordle Quest', type: 'Daily puzzle', difficulty: 'Medium', accent: 'linear-gradient(135deg, #312e81, #4f46e5)' },
  { id: 'puzzle', name: '2048 Rush', type: 'Logic chain', difficulty: 'Hard', accent: 'linear-gradient(135deg, #581c87, #ec4899)' },
]

const leaderboardData = [
  { rank: 1, player: 'Eeshika', game: 'Quiz Battle', score: 980 },
  { rank: 2, player: 'Saanvi', game: 'Memory Rush', score: 850 },
  { rank: 3, player: 'Jiya', game: '2048 Rush', score: 720 },
  { rank: 4, player: 'Rohan', game: 'Snake Sprint', score: 680 },
  { rank: 5, player: 'Nina', game: 'Wordle Quest', score: 640 },
]

const achievements = [
  { title: 'First Win', icon: '🏆', desc: 'Claim your first victory' },
  { title: '10 Games Played', icon: '🎯', desc: 'Build your streak' },
  { title: 'Speed Master', icon: '⚡', desc: 'Finish a challenge under pressure' },
  { title: 'Quiz Champion', icon: '🧠', desc: 'Ace the quiz arena' },
]

const quizQuestions = [
  { question: 'What does Skill-Rush reward?', options: ['Coins and XP', 'Only badges', 'Nothing', 'Sleep'], answer: 'Coins and XP' },
  { question: 'Which game uses word guessing?', options: ['Wordle Quest', 'Tic Tac Toe', 'Snake', '2048'], answer: 'Wordle Quest' },
  { question: 'What is the goal in 2048?', options: ['Merge tiles', 'Beat the clock', 'Avoid walls', 'Solve riddles'], answer: 'Merge tiles' },
]

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [authMode, setAuthMode] = useState('login')
  const [form, setForm] = useState({ name: '', email: '', password: '', username: '', avatar: '🎮' })
  const [profile, setProfile] = useState(baseUser)
  const [message, setMessage] = useState('Create an account or log in to save your scores.')
  const [activeGame, setActiveGame] = useState('tic')
  const [difficulty, setDifficulty] = useState('easy')
  const [ticBoard, setTicBoard] = useState(Array(9).fill(''))
  const [ticResult, setTicResult] = useState('Ready for battle')
  const [ticScore, setTicScore] = useState(0)
  const [memoryMoves, setMemoryMoves] = useState(0)
  const [memoryTimer, setMemoryTimer] = useState(0)
  const [memoryStarted, setMemoryStarted] = useState(false)
  const [snakeScore, setSnakeScore] = useState(0)
  const [snakeSpeed, setSnakeSpeed] = useState(1)
  const [quizIndex, setQuizIndex] = useState(0)
  const [quizScore, setQuizScore] = useState(0)
  const [quizComplete, setQuizComplete] = useState(false)
  const [wordleGuess, setWordleGuess] = useState('')
  const [wordleTries, setWordleTries] = useState(0)
  const [wordleSolved, setWordleSolved] = useState(false)
  const [puzzleScore, setPuzzleScore] = useState(0)
  const [puzzleState, setPuzzleState] = useState('Ready to merge')

  useEffect(() => {
    const saved = localStorage.getItem('skillrush-profile')
    if (saved) {
      const parsed = JSON.parse(saved)
      setProfile(parsed)
      setIsLoggedIn(true)
      setMessage(`Welcome back, ${parsed.username}!`)
    }
  }, [])

  useEffect(() => {
    if (!memoryStarted || activeGame !== 'memory') return undefined
    const timer = window.setInterval(() => setMemoryTimer((value) => value + 1), 1000)
    return () => window.clearInterval(timer)
  }, [activeGame, memoryStarted])

  const playSound = (tone = 'start') => {
    if (typeof window === 'undefined') return
    const AudioContext = window.AudioContext || window.webkitAudioContext
    if (!AudioContext) return
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    const frequencies = { start: 660, win: 880, click: 540 }
    osc.frequency.value = frequencies[tone] || 620
    osc.type = 'triangle'
    gain.gain.value = 0.04
    osc.start()
    osc.stop(ctx.currentTime + 0.13)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.15)
  }

  const persistProfile = (nextProfile) => {
    setProfile(nextProfile)
    localStorage.setItem('skillrush-profile', JSON.stringify(nextProfile))
  }

  const awardPoints = async (game, points) => {
    const nextProfile = {
      ...profile,
      totalScore: profile.totalScore + points,
      gamesPlayed: profile.gamesPlayed + 1,
      coins: profile.coins + 10,
      bestScore: Math.max(profile.bestScore, points),
      level: Math.min(25, profile.level + 1),
    }
    persistProfile(nextProfile)

    if (profile.email) {
      try {
        await saveUserScore({
          userId: profile.email,
          username: profile.username,
          game,
          score: points,
          difficulty,
        })
      } catch {
        // Fallback gracefully when Supabase is not configured
      }
    }
  }

  const handleAuth = async (event) => {
    event.preventDefault()
    playSound('click')

    if (authMode === 'login') {
      const result = await signInWithEmail({ email: form.email, password: form.password })
      if (result.error) {
        setMessage('Unable to sign in. Please try the demo mode values or register first.')
        return
      }
      const nextProfile = {
        ...profile,
        name: form.name || baseUser.name,
        username: form.username || baseUser.username,
        email: form.email,
        avatar: form.avatar || '🎮',
      }
      persistProfile(nextProfile)
      setIsLoggedIn(true)
      setMessage(`Welcome back, ${nextProfile.username}!`)
      return
    }

    const result = await signUpWithEmail({
      email: form.email,
      password: form.password,
      metadata: { name: form.name, username: form.username, avatar: form.avatar },
    })

    if (result.error) {
      setMessage('Registration is ready. You can still use the demo experience without a configured Supabase project.')
      const fallbackProfile = {
        ...profile,
        name: form.name || baseUser.name,
        username: form.username || baseUser.username,
        email: form.email,
        avatar: form.avatar || '🎮',
      }
      persistProfile(fallbackProfile)
      setIsLoggedIn(true)
      setMessage(`Welcome aboard, ${fallbackProfile.username}!`)
      return
    }

    const fallbackProfile = {
      ...profile,
      name: form.name || baseUser.name,
      username: form.username || baseUser.username,
      email: form.email,
      avatar: form.avatar || '🎮',
    }
    persistProfile(fallbackProfile)
    setIsLoggedIn(true)
    setMessage(`Account ready, ${fallbackProfile.username}!`)
  }

  const handleLogout = () => {
    playSound('click')
    localStorage.removeItem('skillrush-profile')
    setIsLoggedIn(false)
    setMessage('You have been signed out. Your progress is preserved locally for the demo experience.')
  }

  const startGame = (gameId) => {
    playSound('start')
    setActiveGame(gameId)
    if (gameId === 'memory') {
      setMemoryMoves(0)
      setMemoryTimer(0)
      setMemoryStarted(true)
    }
    if (gameId === 'snake') {
      setSnakeScore(0)
      setSnakeSpeed(1)
    }
    if (gameId === 'quiz') {
      setQuizIndex(0)
      setQuizScore(0)
      setQuizComplete(false)
    }
    if (gameId === 'wordle') {
      setWordleGuess('')
      setWordleTries(0)
      setWordleSolved(false)
    }
    if (gameId === 'puzzle') {
      setPuzzleScore(0)
      setPuzzleState('Ready to merge')
    }
  }

  const handleTicMove = async (index) => {
    if (ticBoard[index] || ticResult.includes('win')) return
    const next = [...ticBoard]
    next[index] = 'X'
    setTicBoard(next)
    const hasWon = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6],
    ].some((combo) => combo.every((cell) => next[cell] === 'X'))
    if (hasWon) {
      setTicResult('You win!')
      setTicScore((score) => score + 100)
      await awardPoints('Tic Tac Toe', 100)
      playSound('win')
      return
    }
    const empty = next.map((cell, idx) => (cell === '' ? idx : null)).filter((cell) => cell !== null)
    if (empty.length === 0) {
      setTicResult('Draw')
      return
    }
    const aiIndex = empty[Math.floor(Math.random() * empty.length)]
    next[aiIndex] = 'O'
    setTicBoard(next)
    const aiWon = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6],
    ].some((combo) => combo.every((cell) => next[cell] === 'O'))
    if (aiWon) {
      setTicResult('AI takes the round')
    }
  }

  const handleMemoryRound = () => {
    setMemoryMoves((value) => value + 1)
    if (memoryMoves % 2 === 0) {
      setMemoryTimer((value) => value + 1)
    }
    if (memoryMoves > 4) {
      playSound('win')
      awardPoints('Memory Rush', 80)
    }
  }

  const handleSnakeFeed = async () => {
    const nextScore = snakeScore + 20
    setSnakeScore(nextScore)
    setSnakeSpeed((value) => Math.min(4, value + 1))
    if (nextScore >= 100) {
      await awardPoints('Snake Sprint', 120)
      playSound('win')
    }
  }

  const handleQuizAnswer = async (answer) => {
    const current = quizQuestions[quizIndex]
    if (answer === current.answer) {
      const nextScore = quizScore + 50
      setQuizScore(nextScore)
      await awardPoints('Quiz Battle', 50)
      playSound('win')
    }
    if (quizIndex === quizQuestions.length - 1) {
      setQuizComplete(true)
      return
    }
    setQuizIndex((value) => value + 1)
  }

  const handleWordleSubmit = async (event) => {
    event.preventDefault()
    const target = 'PLUTO'
    if (wordleGuess.toUpperCase() === target) {
      setWordleSolved(true)
      await awardPoints('Wordle Quest', 90)
      playSound('win')
      return
    }
    setWordleTries((value) => value + 1)
    setWordleGuess('')
  }

  const handlePuzzleMerge = async () => {
    const nextScore = puzzleScore + 40
    setPuzzleScore(nextScore)
    setPuzzleState('Tile fusion complete')
    if (nextScore >= 120) {
      await awardPoints('2048 Rush', 100)
      playSound('win')
    }
  }

  return (
    <div className="app-shell">
      <div className="aurora" aria-hidden="true" />
      <header className="topbar">
        <div className="brand-block">
          <div className="brand-badge">SR</div>
          <div>
            <p className="brand-name">Skill-Rush</p>
            <span className="brand-text">Play • Compete • Win</span>
          </div>
        </div>
        <nav className="nav-links">
          <a href="#home">Home</a>
          <a href="#games">Games</a>
          <a href="#leaderboard">Leaderboard</a>
          <a href="#profile">Profile</a>
        </nav>
        {!isLoggedIn ? (
          <div className="auth-actions">
            <button className="ghost-btn" onClick={() => setAuthMode('login')}>Login</button>
            <button className="primary-btn" onClick={() => setAuthMode('register')}>Register</button>
          </div>
        ) : (
          <div className="auth-actions">
            <span className="user-pill">{profile.username}</span>
            <button className="ghost-btn" onClick={handleLogout}>Logout</button>
          </div>
        )}
      </header>

      <main id="home">
        <section className="hero-card">
          <div className="hero-copy">
            <p className="eyebrow">Dark mode arcade • Supabase-ready scoring</p>
            <h1>Challenge Yourself. Beat the Leaderboard.</h1>
            <p className="hero-text">Skill-Rush is a neon gaming hub where casual players turn wins into coins, badges, and bragging rights.</p>
            <div className="hero-actions">
              {!isLoggedIn ? (
                <>
                  <button className="primary-btn" onClick={() => setAuthMode('register')}>Join the arena</button>
                  <button className="ghost-btn" onClick={() => setAuthMode('login')}>Continue journey</button>
                </>
              ) : (
                <>
                  <button className="primary-btn" onClick={() => startGame(activeGame || 'tic')}>Continue playing</button>
                  <button className="ghost-btn" onClick={() => setActiveGame('quiz')}>Open challenges</button>
                </>
              )}
            </div>
            <div className="stats-row">
              <div><strong>6</strong><span>Games</span></div>
              <div><strong>24/7</strong><span>Daily quests</span></div>
              <div><strong>Top 5</strong><span>Featured players</span></div>
            </div>
          </div>
          <div className="hero-panel">
            <div className="hero-panel-head">
              <span className="hero-dot" />
              <span className="hero-dot" />
              <span className="hero-dot" />
            </div>
            <div className="hero-panel-body">
              <h3>{isLoggedIn ? `Welcome back, ${profile.username}` : 'Play. Compete. Win.'}</h3>
              <p>{isLoggedIn ? `Level ${profile.level} • ${profile.gamesPlayed} games played • ${profile.coins} coins` : 'Login to unlock your profile, daily challenges, and ranked rewards.'}</p>
              <div className="mini-stat-grid">
                <div><span>Rank</span><strong>#{isLoggedIn ? profile.rank : '5'}</strong></div>
                <div><span>Best</span><strong>{isLoggedIn ? profile.bestScore : '980'}</strong></div>
                <div><span>Coins</span><strong>{isLoggedIn ? profile.coins : '250'}</strong></div>
              </div>
            </div>
          </div>
        </section>

        {!isLoggedIn ? (
          <section className="panel auth-panel">
            <div className="panel-heading">
              <h2>Authentication</h2>
              <p>Register or login with Supabase-ready credentials.</p>
            </div>
            <div className="auth-card">
              <div className="auth-switch">
                <button className={authMode === 'login' ? 'active' : ''} onClick={() => setAuthMode('login')}>Login</button>
                <button className={authMode === 'register' ? 'active' : ''} onClick={() => setAuthMode('register')}>Register</button>
              </div>
              <form onSubmit={handleAuth} className="auth-form">
                {authMode === 'register' && (
                  <>
                    <input placeholder="Full name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
                    <input placeholder="Username" value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} required />
                    <input placeholder="Avatar emoji" value={form.avatar} onChange={(event) => setForm({ ...form, avatar: event.target.value })} />
                  </>
                )}
                <input type="email" placeholder="Email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
                <input type="password" placeholder="Password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required />
                <button className="primary-btn" type="submit">{authMode === 'login' ? 'Login' : 'Create account'}</button>
              </form>
              <p className="message-pill">{message}</p>
            </div>
          </section>
        ) : (
          <section className="panel dashboard-panel">
            <div className="panel-heading">
              <h2>User dashboard</h2>
              <p>Welcome back. Your streak and rewards are live.</p>
            </div>
            <div className="dashboard-grid">
              <div className="dashboard-card">
                <p className="eyebrow">Player profile</p>
                <h3>{profile.name}</h3>
                <p>Level {profile.level}</p>
                <p>Games played {profile.gamesPlayed}</p>
                <p>Total score {profile.totalScore}</p>
                <p>Rank #{profile.rank}</p>
              </div>
              <div className="dashboard-card highlight-card">
                <p className="eyebrow">Rewards</p>
                <h3>💰 Coins {profile.coins}</h3>
                <p>Daily login bonus unlocked</p>
                <p>Challenge streak +3</p>
              </div>
              <div className="dashboard-card">
                <p className="eyebrow">Continue playing</p>
                <ul className="pill-list">
                  <li>Snake Sprint</li>
                  <li>Quiz Battle</li>
                  <li>Memory Rush</li>
                </ul>
              </div>
            </div>
          </section>
        )}

        <section id="games" className="panel">
          <div className="panel-heading">
            <h2>Featured games</h2>
            <p>Pick your challenge and jump into a neon arcade session.</p>
          </div>
          <div className="game-grid">
            {featuredGames.map((game) => (
              <article key={game.id} className="game-card">
                <div className="game-gradient" style={{ background: game.accent }} />
                <h3>{game.name}</h3>
                <p>{game.type}</p>
                <p className="game-meta">Difficulty: {game.difficulty}</p>
                <button className="ghost-btn" onClick={() => startGame(game.id)}>Play now</button>
              </article>
            ))}
          </div>
        </section>

        <section className="panel game-playground">
          <div className="panel-heading">
            <h2>Live arena</h2>
            <p>Each match shows instructions, difficulty, and score tracking.</p>
          </div>
          <div className="playground-grid">
            <div className="play-area">
              <div className="play-area-top">
                <h3>{featuredGames.find((game) => game.id === activeGame)?.name || 'Tic Tac Toe'}</h3>
                <div className="difficulty-switch">
                  {['easy', 'medium', 'hard'].map((level) => (
                    <button key={level} className={difficulty === level ? 'active' : ''} onClick={() => setDifficulty(level)}>{level}</button>
                  ))}
                </div>
              </div>
              {activeGame === 'tic' && (
                <>
                  <p className="instruction">Play versus a quick AI opponent and chase your high score.</p>
                  <div className="tic-grid">
                    {ticBoard.map((cell, index) => (
                      <button key={index} className="tic-cell" onClick={() => handleTicMove(index)}>{cell}</button>
                    ))}
                  </div>
                  <p className="message-pill">{ticResult}</p>
                  <p>Score: {ticScore}</p>
                  <button className="primary-btn" onClick={() => { setTicBoard(Array(9).fill('')); setTicResult('Ready for battle'); setTicScore(0) }}>Restart</button>
                </>
              )}
              {activeGame === 'memory' && (
                <>
                  <p className="instruction">Memorize the symbols, finish the round, and chase a faster time.</p>
                  <div className="memory-row">
                    {Array.from({ length: 8 }).map((_, index) => (
                      <div key={index} className="memory-card">{index + 1}</div>
                    ))}
                  </div>
                  <p>Moves: {memoryMoves}</p>
                  <p>Timer: {memoryTimer}s</p>
                  <button className="primary-btn" onClick={handleMemoryRound}>Start round</button>
                </>
              )}
              {activeGame === 'snake' && (
                <>
                  <p className="instruction">Feed the snake, grow the streak, and push speed levels higher.</p>
                  <div className="snake-board">
                    <div className="snake-head" />
                    <div className="snake-food" />
                  </div>
                  <p>Score: {snakeScore}</p>
                  <p>Speed level: {snakeSpeed}</p>
                  <button className="primary-btn" onClick={handleSnakeFeed}>Feed snake</button>
                </>
              )}
              {activeGame === 'quiz' && (
                <>
                  <p className="instruction">Pick the correct answer before time runs out.</p>
                  {!quizComplete ? (
                    <>
                      <p className="quiz-question">{quizQuestions[quizIndex].question}</p>
                      <div className="quiz-options">
                        {quizQuestions[quizIndex].options.map((option) => (
                          <button key={option} className="option-btn" onClick={() => handleQuizAnswer(option)}>{option}</button>
                        ))}
                      </div>
                      <p>Score: {quizScore}</p>
                    </>
                  ) : (
                    <p className="message-pill">Quiz complete! Your streak has been saved.</p>
                  )}
                </>
              )}
              {activeGame === 'wordle' && (
                <>
                  <p className="instruction">Solve today&apos;s five-letter word in just six guesses.</p>
                  <form className="wordle-form" onSubmit={handleWordleSubmit}>
                    <input value={wordleGuess} onChange={(event) => setWordleGuess(event.target.value)} placeholder="Type a 5-letter word" maxLength="5" />
                    <button className="primary-btn" type="submit">Guess</button>
                  </form>
                  <p>Tries: {wordleTries}</p>
                  <p>{wordleSolved ? 'Word solved! Bonus unlocked.' : 'Hint: the answer is a planet name'}</p>
                </>
              )}
              {activeGame === 'puzzle' && (
                <>
                  <p className="instruction">Merge tiles to reach the next target and earn epic points.</p>
                  <div className="puzzle-board">
                    <div>2</div><div>4</div><div>8</div><div>16</div>
                  </div>
                  <p>Status: {puzzleState}</p>
                  <p>Score: {puzzleScore}</p>
                  <button className="primary-btn" onClick={handlePuzzleMerge}>Merge tiles</button>
                </>
              )}
            </div>
            <aside className="side-panel">
              <div className="side-card">
                <p className="eyebrow">Daily challenge</p>
                <h3>Beat 3 rounds today</h3>
                <p>Complete the challenge to claim extra coins and a rare badge.</p>
              </div>
              <div className="side-card">
                <p className="eyebrow">Friends system</p>
                <h3>Invite 2 friends</h3>
                <p>Party mode unlocks when your circle is online.</p>
              </div>
              <div className="side-card">
                <p className="eyebrow">Multiplayer</p>
                <h3>Queue live match</h3>
                <p>Compete in ranked duels with friends and strangers.</p>
              </div>
            </aside>
          </div>
        </section>

        <section id="leaderboard" className="panel leaderboard-panel">
          <div className="panel-heading">
            <h2>Leaderboard</h2>
            <p>Daily and all-time ranks are tracked for every session.</p>
          </div>
          <div className="leaderboard-table">
            <div className="leaderboard-row header-row">
              <span>Rank</span><span>Player</span><span>Game</span><span>Score</span>
            </div>
            {leaderboardData.map((entry) => (
              <div key={entry.rank} className="leaderboard-row">
                <span>#{entry.rank}</span>
                <span>{entry.player}</span>
                <span>{entry.game}</span>
                <span>{entry.score}</span>
              </div>
            ))}
          </div>
        </section>

        <section id="profile" className="panel profile-panel">
          <div className="panel-heading">
            <h2>Profile & rewards</h2>
            <p>Showcase your avatar, achievements, and virtual coins.</p>
          </div>
          <div className="profile-grid">
            <div className="profile-card big-profile">
              <div className="avatar">{profile.avatar}</div>
              <h3>{profile.username}</h3>
              <p>Level {profile.level}</p>
              <p>Games played {profile.gamesPlayed}</p>
              <p>Best score {profile.bestScore}</p>
            </div>
            <div className="profile-card">
              <p className="eyebrow">Achievements</p>
              <div className="achievement-list">
                {achievements.map((achievement) => (
                  <div key={achievement.title} className="achievement-item">
                    <strong>{achievement.icon} {achievement.title}</strong>
                    <span>{achievement.desc}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="profile-card">
              <p className="eyebrow">Coins</p>
              <h3>💰 {profile.coins}</h3>
              <p>Earn coins by winning games, completing daily challenges, and logging in.</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
