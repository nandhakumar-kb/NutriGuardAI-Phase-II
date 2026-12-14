import { useState, useEffect } from 'react'
import {
  Heart,
  ArrowRight,
  Moon,
  Sun,
  Compass,
  CalendarDays,
  Scale,
  UserRound,
  MessagesSquare,
} from 'lucide-react'
import {
  foods,
  allergyOptions,
  match,
  ask,
  rank,
  search,
  portion,
  week,
  cost,
} from './engine'
import type { Food, Nutrients, Reply } from './contract'
import {
  readBook,
  empty,
  permitted,
  lookup,
  defaults,
  storageKey,
  type RecordBook,
  type Preferences,
} from './userState'
import './personal.css'

const nutrients: Record<keyof Nutrients, string> = {
  kcal: 'Energy (kcal)',
  protein: 'Protein (g)',
  fibre: 'Fibre (g)',
  carbs: 'Carbs (g)',
  sugar: 'Sugar (g)',
  addedSugar: 'Added sugar (g)',
  fat: 'Fat (g)',
  saturatedFat: 'Saturated fat (g)',
  sodium: 'Sodium (mg)',
  potassium: 'Potassium (mg)',
  calcium: 'Calcium (mg)',
  iron: 'Iron (mg)',
  vitaminC: 'Vitamin C (mg)',
}
const keys = Object.keys(nutrients) as (keyof Nutrients)[]
const symbols: Record<string, string> = {
  egg: '🥚',
  milk: '🥛',
  peanut: '🥜',
  lentils: '🫘',
  rice: '🍚',
  millet: '🌾',
  almond: '🌰',
  chickpeas: '🥣',
  chia: '🌱',
}
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const meals = ['Breakfast', 'Lunch', 'Dinner', 'Snack']
const tabs = {
  Explore: Compass,
  Compare: Scale,
  Plan: CalendarDays,
  Agent: MessagesSquare,
  Profile: UserRound,
}
type Page = keyof typeof tabs
const numberText = (n: number | null) =>
  n == null ? '—' : Number(n.toFixed(2)).toString()
const rupees = (v: number | null) =>
  v == null ? 'Unpriced' : '₹' + v.toFixed(2)
function profileForm(
  profile: Preferences,
  apply: (p: Preferences) => void,
  reset: () => void,
) {
  return (
    <div className="p-intro">
      <section className="p-welcome">
        <img src="/phase-ii/basket.jpg" alt="Fresh produce basket" />
        <div>
          <small>YOUR PERSONAL FOOD GUIDE</small>
          <h1>What goes on your plate?</h1>
          <p>
            Compare portions, find foods that fit your preferences and build a
            week of ideas.
          </p>
          {!profile.consent && (
            <>
              <button
                onClick={() =>
                  apply({
                    ...defaults,
                    nickname: 'Kavi',
                    diet: 'vegetarian',
                    demo: true,
                    consent: true,
                  })
                }
              >
                Try guest demo <ArrowRight />
              </button>
              <p>Fictional vegetarian profile · no saving</p>
            </>
          )}
        </div>
      </section>
      <form
        className="p-panel"
        autoComplete="off"
        onSubmit={(e) => {
          e.preventDefault()
          const data = new FormData(e.currentTarget)
          const str = (k: string) => String(data.get(k) ?? '').trim()
          const num = (k: string) => Number(str(k)) || undefined
          apply({
            ...profile,
            consent: true,
            nickname: str('nickname'),
            diet: str('diet') as Preferences['diet'],
            goal: str('goal') as Preferences['goal'],
            language: str('language') as Preferences['language'],
            age: num('age'),
            conditions: str('conditions'),
            height: num('height'),
            weight: num('weight'),
            allergies: data.getAll('allergy').map(String),
            budget: num('budget'),
            activity: str('activity'),
            region: str('region'),
            demo: false,
            remember: data.has('remember'),
          })
        }}
      >
        <h2>
          {profile.consent ? 'Edit your preferences' : 'Set your preferences'}
        </h2>
        <p>
          For adults exploring food information. Ask a qualified professional
          about medical diets and allergies.
        </p>
        <div className="p-duo">
          <label>
            Nickname
            <input
              name="nickname"
              defaultValue={profile.demo ? '' : profile.nickname}
              placeholder="Optional"
              maxLength={32}
            />
          </label>
          <label>
            Age
            <input
              type="number"
              min="1"
              max="120"
              name="age"
              defaultValue={profile.age}
              placeholder="Optional"
            />
          </label>
          <label>
            Diet
            <select name="diet" defaultValue={profile.diet}>
              <option value="any">No restriction</option>
              <option value="vegetarian">Vegetarian</option>
              <option value="vegan">Vegan</option>
            </select>
          </label>
          <label>
            Goal
            <select name="goal" defaultValue={profile.goal}>
              <option value="fibre">More fibre</option>
              <option value="protein">More protein</option>
              <option value="energy">More energy</option>
            </select>
          </label>
          <label>
            Agent language
            <select name="language" defaultValue={profile.language}>
              <option value="en">English</option>
              <option value="ta">தமிழ்</option>
            </select>
          </label>
          <label>
            Daily budget (₹)
            <input
              type="number"
              step=".01"
              min=".01"
              max="100000"
              name="budget"
              defaultValue={profile.budget}
              placeholder="Optional"
            />
          </label>
        </div>
        <fieldset>
          <legend>Allergies to exclude</legend>
          <div className="p-row">
            {allergyOptions.map((a) => (
              <label className="p-check" key={a}>
                <input
                  name="allergy"
                  type="checkbox"
                  value={a}
                  defaultChecked={profile.allergies.includes(a)}
                />
                {a}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="p-check">
          <input
            type="checkbox"
            name="conditions"
            value="specialist"
            defaultChecked={!!profile.conditions}
          />
          I have a medical condition, am pregnant or need specialist guidance.
        </label>
        <p>
          Specialist needs, age under 18 or an unlisted allergy pause
          suggestions. Check labels and cross-contact yourself.
        </p>
        <details>
          <summary>Optional notes for your reference</summary>
          <p>These details do not change the ranking.</p>
          <div className="p-duo">
            <label>
              Height (cm)
              <input
                name="height"
                type="number"
                min="1"
                max="300"
                step=".1"
                defaultValue={profile.height}
              />
            </label>
            <label>
              Weight (kg)
              <input
                name="weight"
                type="number"
                min="1"
                max="1000"
                step=".1"
                defaultValue={profile.weight}
              />
            </label>
            <label>
              Activity level
              <input
                name="activity"
                maxLength={40}
                defaultValue={profile.activity}
              />
            </label>
            <label>
              Regional preference
              <input
                name="region"
                maxLength={40}
                defaultValue={profile.region}
              />
            </label>
          </div>
        </details>
        <label className="p-check">
          <input
            required
            type="checkbox"
            defaultChecked={profile.consent && !profile.demo}
          />
          Use my preferences on this device for food comparisons and planning.
        </label>
        <label className="p-check">
          <input
            name="remember"
            type="checkbox"
            defaultChecked={profile.remember}
          />
          Remember on this device
        </label>
        <p>
          Saving keeps your profile, history, favourites, prices and plan in
          unencrypted browser storage. Avoid shared devices. Chat stays in
          memory. Updating preferences clears chat and removes excluded entries.
        </p>
        <div className="p-row">
          <button className="p-primary" type="submit">
            {profile.consent ? 'Save preferences' : 'Start exploring'}
          </button>
          <button type="button" onClick={reset}>
            Delete local data
          </button>
        </div>
      </form>
    </div>
  )
}

function source(f: Food) {
  return (
    <p>
      {/^https:\/\//.test(f.source) ? (
        <a href={f.source} target="_blank" rel="noreferrer">
          Source for {f.name} ↗
        </a>
      ) : (
        f.source
      )}{' '}
      · {f.date}
    </p>
  )
}
function table(a: Food, g: number, b?: Food, h = 100) {
  const x = portion(a, g),
    y = b && portion(b, h)
  return (
    <table>
      <caption>— means unavailable. Values rounded to two decimals.</caption>
      <thead>
        <tr>
          <th>Measure</th>
          <th>
            {a.name}
            <br />
            {g} g
          </th>
          {b && (
            <>
              <th>
                {b.name}
                <br />
                {h} g
              </th>
              <th title="Second minus first">B − A</th>
            </>
          )}
        </tr>
      </thead>
      <tbody>
        {keys.map((k) => {
          const v = x[k],
            w = y?.[k]
          return (
            <tr key={k}>
              <th>{nutrients[k]}</th>
              <td>{numberText(v)}</td>
              {b && (
                <>
                  <td>{numberText(w ?? null)}</td>
                  <td>{numberText(v == null || w == null ? null : w - v)}</td>
                </>
              )}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
export default function Personal() {
  const [book, setBook] = useState<RecordBook | null>(readBook)
  const [page, setPage] = useState<Page>('Explore')
  const [dark, toggle] = useState(false)
  const [notice, message] = useState('')
  const [query, setQuery] = useState('')
  const [cat, category] = useState('')
  const [onlySaved, filter] = useState(false)
  const [pair, choose] = useState(['apple', 'banana'])
  const [grams, setGrams] = useState('100')
  const [day, setDay] = useState((new Date().getDay() + 6) % 7)
  const [question, edit] = useState('')
  const [turns, chat] = useState<(Reply & { query: string })[]>([])
  const [feedback, vote] = useState('')
  const [fibre, minimum] = useState('')
  const p = book?.profile ?? defaults
  const plan = book?.plan ?? []
  const saved = book?.saved ?? []
  const recent = book?.recent ?? []
  const active = plan.filter((s) => s !== null)
  const today = plan.slice(day * 4, day * 4 + 4)
  const ranked = rank(p)
  const available = ranked.map((r) => r.food)
  const allowed = new Set(available.map((f) => f.id))
  const dayTotal = (key: keyof Nutrients) => {
    const vals = today
      .filter((s) => s !== null)
      .map((s) => portion(lookup(s.id)!, s.grams)[key])
    return vals.length && vals.every((v) => v !== null)
      ? numberText(vals.reduce<number>((sum, v) => sum + v!, 0))
      : '—'
  }
  useEffect(() => {
    if (!book || book.profile.demo) return
    try {
      if (book.profile.remember)
        localStorage.setItem(storageKey, JSON.stringify(book))
      else localStorage.removeItem(storageKey)
    } catch {
      message(
        'Storage unavailable. Check browser settings to manage saved data.',
      )
    }
  }, [book])
  function go(next: Page) {
    setPage(next)
    message('')
    window.scrollTo(0, 0)
  }
  function patch(change: Partial<RecordBook>) {
    if (book) setBook({ ...book, ...change })
  }
  function clear() {
    chat([])
    edit('')
    vote('')
  }
  function apply(profile: Preferences) {
    setBook(
      permitted({
        ...(!book || book.profile.demo ? empty(profile) : book),
        profile,
      }),
    )
    clear()
    setQuery('')
    category('')
    minimum('')
    filter(false)
    go('Explore')
  }
  function reset() {
    if (
      !window.confirm(
        'Delete the personal profile, history, plan, prices and chat on this device?',
      )
    )
      return
    setBook(null)
    clear()
    setQuery('')
    filter(false)
    category('')
    minimum('')
    choose(['apple', 'banana'])
    setGrams('100')
    go('Explore')
    try {
      localStorage.removeItem(storageKey)
      message('Personal data deleted.')
    } catch {
      message('Unable to clear saved data. Clear site storage in your browser.')
    }
  }
  function send(q: string) {
    if (!q.trim()) return
    const reply = ask(q, p, {
      previous: turns[0]?.foods.map((f) => f.id),
      plan: active.map((s) => s.id),
      progress: active.length,
    })
    chat([{ ...reply, query: q }, ...turns].slice(0, 10))
    edit('')
    vote('')
  }
  const results = (
    query.trim()
      ? search(query)
      : [...available, ...foods.filter((f) => !allowed.has(f.id))]
  ).filter(
    (f) =>
      (!cat || f.category === cat) &&
      (!onlySaved || saved.includes(f.id)) &&
      (!fibre || (f.fibre != null && f.fibre >= Number(fibre))),
  )
  const a = lookup(pair[0])!,
    b = lookup(pair[1])!
  const goals = p.goal === 'energy' ? 'kcal' : p.goal
  const basket = foods
    .map((food) => ({
      food,
      weight: active
        .filter((s) => s.id === food.id)
        .reduce((n, s) => n + s.grams, 0),
    }))
    .filter((row) => row.weight)
  const prices = basket.map((row) => cost(row.food, p, row.weight))
  const prompts = [
    'Compare apple and banana',
    'Why?',
    'Create a weekly meal plan',
    'ஆப்பிள் வாழைப்பழம் ஒப்பிடு',
  ]
  return (
    <div className={'personal' + (dark ? ' p-dark' : '')}>
      <div className="p-container">
        <header className="p-between">
          <strong>
            {p.demo
              ? 'Kavi · Fictional guest'
              : p.remember
                ? 'Saved on this device'
                : 'Personal guide · This visit only'}
          </strong>
          <button onClick={() => toggle(!dark)}>
            {dark ? <Sun /> : <Moon />}
            {dark ? 'Light' : 'Dark'}
          </button>
        </header>
        {book && (
          <nav aria-label="Personal guide">
            {(Object.keys(tabs) as Page[]).map((k) => {
              const Icon = tabs[k]
              return (
                <button
                  key={k}
                  aria-current={page === k ? 'page' : undefined}
                  onClick={() => go(k)}
                >
                  <Icon />
                  {k}
                </button>
              )
            })}
          </nav>
        )}
        <div role="status">{notice && <p className="p-warn">{notice}</p>}</div>
        <div key={page + String(!!book)} className="p-stage">
          {!book || page === 'Profile' ? (
            profileForm(p, apply, reset)
          ) : (
            <>
              {available.length === 0 && (
                <div className="p-warn">
                  Suggestions paused. Review restrictions with a qualified
                  professional.
                </div>
              )}
              {page === 'Explore' && (
                <>
                  <div className="p-hero">
                    <div>
                      <small>
                        {p.diet === 'any' ? 'ALL FOODS' : p.diet.toUpperCase()}{' '}
                        · MORE {p.goal.toUpperCase()}
                      </small>
                      <h1>Hello, {p.nickname || 'friend'}</h1>
                      <p>
                        Find foods by {p.goal} per 100 g. Check preparation and
                        allergens before eating.
                      </p>
                      <button onClick={() => go('Agent')}>
                        Ask NutriGuard <ArrowRight />
                      </button>
                    </div>
                    <button className="p-summary" onClick={() => go('Plan')}>
                      <span
                        className="p-ring"
                        style={{
                          background:
                            'conic-gradient(#fdd291 ' +
                            (active.length / 28) * 360 +
                            'deg,#ffffff40 0)',
                        }}
                      >
                        <b>{active.length}/28</b>
                      </span>
                      <span>
                        Week · {basket.length} foods
                        <br />
                        {days[day]} · {dayTotal('kcal')} kcal ·{' '}
                        {dayTotal('protein')} g protein
                        <br />
                        Planned components only
                      </span>
                    </button>
                  </div>
                  <div className="p-panel">
                    <div className="p-filters">
                      <label>
                        Search foods
                        <input
                          type="search"
                          placeholder="Apple, வாழைப்பழம்…"
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                        />
                      </label>
                      <label>
                        Category
                        <select
                          value={cat}
                          onChange={(e) => category(e.target.value)}
                        >
                          <option value="">All</option>
                          {[...new Set(foods.map((f) => f.category))].map(
                            (c) => (
                              <option key={c}>{c}</option>
                            ),
                          )}
                        </select>
                      </label>
                      <label>
                        Min fibre (g/100 g)
                        <input
                          type="number"
                          min="0"
                          step=".1"
                          value={fibre}
                          onChange={(e) => minimum(e.target.value)}
                          placeholder="Any"
                        />
                      </label>
                      <button
                        aria-pressed={onlySaved}
                        onClick={() => filter(!onlySaved)}
                      >
                        <Heart /> Saved ({saved.length})
                      </button>
                    </div>
                    {!!recent.length && (
                      <div className="p-row">
                        Recent{' '}
                        {recent.map((id) => (
                          <button key={id} onClick={() => setQuery(id)}>
                            {lookup(id)?.name}
                          </button>
                        ))}
                        <button onClick={() => patch({ recent: [] })}>
                          Clear history
                        </button>
                      </div>
                    )}
                  </div>
                  <h2 aria-live="polite">
                    {results.length} foods ·{' '}
                    {query ? 'Search results' : 'By goal, then exclusions'}
                  </h2>
                  {!results.length && (
                    <p>
                      Nothing found. Try a different spelling or clear your
                      filters.
                    </p>
                  )}
                  <div className="p-cards">
                    {results.map((f) => {
                      const m = match(f, p),
                        fav = saved.includes(f.id),
                        n = portion(f, f.serving)
                      return (
                        <article className="p-panel" key={f.id}>
                          <div className="p-between">
                            {symbols[f.id] ? (
                              <span className="p-food" aria-hidden="true">
                                {symbols[f.id]}
                              </span>
                            ) : (
                              <img className="p-food" alt="" src={f.image} />
                            )}
                            <button
                              aria-label={'Save ' + f.name}
                              aria-pressed={fav}
                              onClick={() =>
                                patch({
                                  saved: fav
                                    ? saved.filter((id) => id !== f.id)
                                    : [...saved, f.id],
                                })
                              }
                            >
                              <Heart fill={fav ? 'currentColor' : 'none'} />
                            </button>
                          </div>
                          <div>
                            <small>
                              {f.category} · {f.form}
                            </small>
                            <h3>{f.name}</h3>
                            <p lang="ta">{f.tamil}</p>
                          </div>
                          <strong>
                            {f.serving} g · {numberText(n.kcal)} kcal ·{' '}
                            {numberText(n.protein)} g protein
                          </strong>
                          <p className={m.allowed ? 'p-match' : 'p-warn'}>
                            {m.allowed ? 'Match' : 'Excluded'} · {m.reason}
                          </p>
                          <div className="p-row">
                            <button
                              onClick={() => {
                                choose([
                                  f.id,
                                  pair[0] === f.id ? pair[1] : pair[0],
                                ])
                                go('Compare')
                              }}
                            >
                              <Scale /> Compare
                            </button>
                          </div>
                          <details
                            onToggle={(e) => {
                              if (e.currentTarget.open)
                                patch({
                                  recent: [
                                    f.id,
                                    ...recent.filter((id) => id !== f.id),
                                  ].slice(0, 4),
                                })
                            }}
                          >
                            <summary>Nutrition & source</summary>
                            <p>
                              {f.diet} · Listed allergens:{' '}
                              {f.allergens.join(', ') || 'None listed'}
                            </p>
                            {table(f, f.serving)}
                            {source(f)}
                          </details>
                        </article>
                      )
                    })}
                  </div>
                </>
              )}
              {page === 'Compare' && (
                <section className="p-panel">
                  <h1>Compare foods</h1>
                  <label>
                    Portion basis
                    <select
                      value={grams}
                      onChange={(e) => setGrams(e.target.value)}
                    >
                      <option value="100">100 g each</option>
                      <option value="50">50 g each</option>
                      <option value="0">Example servings</option>
                    </select>
                  </label>
                  <div className="p-duo">
                    {[a, b].map((f, i) => {
                      const m = match(f, p),
                        n = portion(f, Number(grams) || f.serving)[goals]
                      const other = i ? a : b,
                        val = portion(other, Number(grams) || other.serving)[
                          goals
                        ]
                      return (
                        <div key={i}>
                          <label>
                            Food {i ? 'B' : 'A'}
                            <select
                              value={f.id}
                              onChange={(e) =>
                                choose(
                                  i
                                    ? [a.id, e.target.value]
                                    : [e.target.value, b.id],
                                )
                              }
                            >
                              {foods.map((o) => (
                                <option value={o.id} key={o.id}>
                                  {o.name}
                                </option>
                              ))}
                            </select>
                          </label>
                          <p>
                            {f.form} · {nutrients[goals]} {numberText(n)}
                          </p>
                          {n != null && val != null && (
                            <div className="p-bar">
                              <span
                                key={f.id + grams}
                                style={{
                                  width:
                                    (n / Math.max(n, val, 0.00001)) * 100 + '%',
                                }}
                              />
                            </div>
                          )}
                          <p className={m.allowed ? 'p-match' : 'p-warn'}>
                            {m.allowed ? 'Match' : 'Excluded'} · {m.reason}
                          </p>
                          {source(f)}
                        </div>
                      )
                    })}
                  </div>
                  <p>
                    Bars compare the chosen goal. A higher value may come with
                    more energy or sugar. Check the row differences and serving
                    weights.
                  </p>
                  {table(
                    a,
                    Number(grams) || a.serving,
                    b,
                    Number(grams) || b.serving,
                  )}
                </section>
              )}
              {page === 'Plan' && (
                <>
                  <section className="p-panel">
                    <h1>Plan a week</h1>
                    <p>
                      Choose one component per meal. This is a list of ideas,
                      not a complete diet. Check allergens and portions before
                      use.
                    </p>
                    <details open={!!p.budget}>
                      <summary>My prices · ₹ per kg as eaten</summary>
                      <p>
                        Enter your own prices for each preparation. No live
                        stock or price feed. With a budget, only priced items
                        can qualify.
                      </p>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault()
                          const values = new FormData(e.currentTarget),
                            prices: Record<string, number> = {},
                            priceDates: Record<string, string> = {}
                          foods.forEach((f) => {
                            const n = Number(values.get(f.id))
                            if (n > 0) {
                              prices[f.id] = n
                              priceDates[f.id] =
                                p.prices?.[f.id] === n
                                  ? p.priceDates[f.id]
                                  : new Date().toISOString().slice(0, 10)
                            }
                          })
                          setBook(
                            permitted({
                              ...book,
                              profile: { ...p, prices, priceDates },
                            }),
                          )
                          clear()
                          message(
                            'Prices updated. Check your plan for removed items.',
                          )
                        }}
                      >
                        <div className="p-prices">
                          {foods.map((f) => (
                            <label key={f.id}>
                              {f.name} · {f.form}
                              <input
                                type="number"
                                min=".01"
                                max="100000"
                                step=".01"
                                name={f.id}
                                defaultValue={p.prices?.[f.id]}
                                placeholder="Unknown"
                              />
                              <small>{p.priceDates[f.id]}</small>
                            </label>
                          ))}
                        </div>
                        <button>Save prices</button>
                      </form>
                    </details>
                    <div className="p-row">
                      <button
                        className="p-primary"
                        onClick={() => {
                          const list = week(p)
                          if (list.length !== 28) {
                            message(
                              'No full week available. Check your budget, prices or restrictions.',
                            )
                            return
                          }
                          if (
                            active.length &&
                            !confirm('Replace your current week?')
                          )
                            return
                          patch({
                            plan: list.map((f) => ({
                              id: f.id,
                              grams: f.serving,
                            })),
                          })
                          message(
                            'Week created. Review the portions and prices.',
                          )
                        }}
                      >
                        Build my week
                      </button>
                      <button
                        onClick={() => {
                          if (confirm('Clear all 28 entries?')) {
                            patch({ plan: Array(28).fill(null) })
                            message('Plan cleared.')
                          }
                        }}
                      >
                        Clear week
                      </button>
                    </div>
                    <div className="p-row">
                      {days.map((d, i) => (
                        <button
                          key={d}
                          aria-pressed={day === i}
                          onClick={() => setDay(i)}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                    <h2>
                      {days[day]} · {dayTotal('kcal')} kcal ·{' '}
                      {dayTotal('protein')} g protein
                    </h2>
                    {today.map((s, i) => {
                      const ix = day * 4 + i
                      const exceeds = (f: Food, g: number) => {
                        if (!p.budget) return false
                        const sum = today.reduce(
                          (total, item, j) =>
                            total +
                            (item && i !== j
                              ? (cost(lookup(item.id)!, p, item.grams) ??
                                Infinity)
                              : 0),
                          0,
                        )
                        if (
                          sum + (cost(f, p, g) ?? Infinity) >
                          p.budget + 1e-8
                        ) {
                          message('Exceeds daily budget or price missing.')
                          return true
                        }
                        return false
                      }
                      return (
                        <div key={ix} className="p-meal">
                          <label>
                            {meals[i]}
                            <select
                              value={s?.id ?? ''}
                              onChange={(e) => {
                                const f = lookup(e.target.value)
                                if (f && exceeds(f, f.serving)) return
                                patch({
                                  plan: plan.map((item, j) =>
                                    j === ix
                                      ? f
                                        ? { id: f.id, grams: f.serving }
                                        : null
                                      : item,
                                  ),
                                })
                              }}
                            >
                              <option value="">Choose a food</option>
                              {available.map((f) => (
                                <option key={f.id} value={f.id}>
                                  {f.name} · {f.form}
                                </option>
                              ))}
                            </select>
                          </label>
                          {s && (
                            <form
                              key={s.id + s.grams}
                              onSubmit={(e) => {
                                e.preventDefault()
                                const grams = Number(
                                  new FormData(e.currentTarget).get('weight'),
                                )
                                if (exceeds(lookup(s.id)!, grams)) return
                                patch({
                                  plan: plan.map((item, j) =>
                                    j === ix ? { ...s, grams } : item,
                                  ),
                                })
                                message('Portion saved.')
                              }}
                            >
                              <label>
                                Grams
                                <input
                                  type="number"
                                  min="1"
                                  max="5000"
                                  name="weight"
                                  required
                                  defaultValue={s.grams}
                                />
                              </label>
                              <button>Apply</button>
                            </form>
                          )}
                        </div>
                      )
                    })}
                  </section>
                  <section className="p-panel">
                    <h2>Weekly shopping list</h2>
                    <p>
                      Edible weights as listed. Cooked amounts need conversion
                      before buying raw ingredients.
                    </p>
                    {basket.map(({ food, weight }, i) => (
                      <div className="p-between" key={food.id}>
                        <span>
                          {food.name} · {food.form} · {weight} g ·{' '}
                          {rupees(prices[i])}
                        </span>
                        <a
                          rel="noreferrer"
                          target="_blank"
                          href={
                            'https://www.google.co.in/search?tbm=shop&q=' +
                            encodeURIComponent(food.name)
                          }
                        >
                          Search shops ↗
                        </a>
                      </div>
                    ))}
                    <strong>
                      {!basket.length
                        ? 'Add foods to see quantities.'
                        : prices.some((v) => v == null)
                          ? 'Total unavailable · enter all prices'
                          : 'Estimated total ' +
                            rupees(prices.reduce<number>((a, n) => a + n!, 0))}
                    </strong>
                  </section>
                </>
              )}
              {page === 'Agent' && (
                <section className="p-panel">
                  <div className="p-row">
                    <img
                      className="p-food"
                      src="/phase-ii/chef/listening.webp"
                      alt=""
                    />
                    <h1>NutriGuard Agent</h1>
                  </div>
                  <p>
                    Local rule-based assistant · English / தமிழ். Ask about
                    foods, comparisons or planning. Avoid private details.
                    Replies do not edit your plan.
                  </p>
                  <div className="p-row">
                    {prompts.map((q) => (
                      <button key={q} onClick={() => send(q)}>
                        {q}
                      </button>
                    ))}
                  </div>
                  <form
                    className="p-row"
                    onSubmit={(e) => {
                      e.preventDefault()
                      send(question)
                    }}
                  >
                    <label style={{ flex: '1 1 220px' }}>
                      Ask NutriGuard
                      <input
                        autoComplete="off"
                        maxLength={240}
                        required
                        value={question}
                        onChange={(e) => edit(e.target.value)}
                        placeholder="What about rice and millet?"
                      />
                    </label>
                    <button className="p-primary">Send</button>
                  </form>
                  {!!turns.length && (
                    <button onClick={clear}>Clear chat</button>
                  )}
                  <div aria-live="polite">
                    {turns.map((t, i) => (
                      <article
                        className="p-turn"
                        key={turns.length - i + t.query}
                      >
                        <strong>{t.query}</strong>
                        <p>{t.text}</p>
                        <details>
                          <summary>Tools & evidence</summary>
                          <p>{t.events.join(' → ')}</p>
                          {t.sources.map((s) => (
                            <p key={s}>{s}</p>
                          ))}
                        </details>
                        {!i && (
                          <div className="p-row">
                            {['Helpful', 'Unclear'].map((k) => (
                              <button
                                key={k}
                                aria-pressed={feedback === k}
                                onClick={() => vote(k)}
                              >
                                {k}
                              </button>
                            ))}
                            {feedback && 'Marked for this turn only.'}
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                </section>
              )}
              <p>
                Images are illustrative. Example servings are for comparison.
                Missing values appear as —. Never use the ranking to determine
                allergy safety.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
