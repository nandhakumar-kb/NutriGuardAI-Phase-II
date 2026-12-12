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
import { foods, match, ask, rank, search, portion, week, cost } from './engine'
import type { Food, Nutrients, Reply } from './contract'
import {
  empty,
  permitted,
  lookup,
  defaults,
  type RecordBook,
  type Preferences,
} from './userState'
import './personal.css'
import { useVault } from './useVault'
import {
  VoiceSearch,
  PhotoReference,
  DownloadBasket,
  FoodThumbnail,
  RecipeCredit,
} from './FoodTools'
import { profileForm } from './ProfileForm'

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
import { regions } from './FoodTools'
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
function source(f: Food) {
  return (
    <p>
      {f.source.startsWith('https://') ? (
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
  const [page, setPage] = useState<Page>('Explore')
  const [dark, toggle] = useState(false)
  const [notice, message] = useState('')
  const { book, setBook, lockPanel, lockButton, erase } = useVault(message)
  const [region, setRegion] = useState('')
  const [size, setSize] = useState(12)
  const [variant, setVariant] = useState('')
  const [priceFilter, setPriceFilter] = useState('')
  const [eligibleOnly, setEligibleOnly] = useState(false)
  const [custom, setCustom] = useState(['100', '100'])
  const [arbitrary, setArbitrary] = useState(false)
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
  function resetFilters() {
    setQuery('')
    category('')
    minimum('')
    filter(false)
    setRegion('')
    setVariant('')
    setSize(12)
    setEligibleOnly(false)
  }
  useEffect(() => {
    if (!book) {
      clear()
      resetFilters()
      choose(['apple', 'banana'])
      setGrams('100')
      setCustom(['100', '100'])
      setArbitrary(false)
      setPriceFilter('')
      setPage('Explore')
      setDay((new Date().getDay() + 6) % 7)
    }
  }, [!!book])
  useEffect(() => {
    setSize(12)
  }, [cat, query, region, variant, onlySaved, eligibleOnly, fibre])
  function go(next: Page) {
    setPage(next)
    setPriceFilter('')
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
    resetFilters()
    go('Explore')
  }
  function reset() {
    if (
      !window.confirm(
        'Delete the personal profile, history, plan, prices and chat on this device?',
      )
    )
      return
    erase()
  }
  function send(q: string) {
    if (!q.trim()) return
    const reply = ask(q, p, {
      previous: turns[0]?.foods.map((f) => f.id),
      focus: turns[0]?.focus,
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
      (!region || (region === 'any' ? f.recipe : f.region === region)) &&
      (!variant || f.variant === variant) &&
      (!eligibleOnly || allowed.has(f.id)) &&
      (!onlySaved || saved.includes(f.id)) &&
      (!fibre || (f.fibre != null && f.fibre >= Number(fibre))),
  )
  const a = lookup(pair[0])!,
    b = lookup(pair[1])!
  const weight = (f: Food, i: number) =>
    arbitrary ? Number(custom[i]) : Number(grams) || f.serving
  const weightsOk = [a, b].every(
    (f, i) => weight(f, i) > 0 && weight(f, i) <= 5000,
  )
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
    'Compare idli and dosa for protein',
    'Why?',
    'Create a weekly meal plan',
    'ஆப்பிள் வாழைப்பழம் ஒப்பிடு',
  ]
  return (
    <div className={'personal' + (dark ? ' p-dark' : '')}>
      <div className="p-container">
        {lockPanel}
        <header className="p-between">
          <strong>
            {p.demo
              ? 'Kavi · Fictional guest'
              : p.remember
                ? 'Personal guide · Private'
                : 'Personal guide · This visit only'}
          </strong>
          <div className="p-row">
            {lockButton}
            <button onClick={() => toggle(!dark)}>
              {dark ? <Sun /> : <Moon />}
              {dark ? 'Light' : 'Dark'}
            </button>
          </div>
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
                        Compare {p.goal} per 100 g.{' '}
                        {p.region && (
                          <>{p.region} preference for weekly ideas.</>
                        )}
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
                        Week · {basket.length} {basket.length === 1 ? 'food' : 'foods'}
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
                          placeholder="Idli, apple, வாழைப்பழம்…"
                          maxLength={100}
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
                    <div className="p-tools">
                      <label>
                        Region
                        <select
                          value={region}
                          onChange={(e) => setRegion(e.target.value)}
                        >
                          <option value="">All foods</option>
                          <option value="any">Indian dishes</option>
                          {regions.map((r) => (
                            <option key={r}>{r}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Preparation
                        <select
                          value={variant}
                          onChange={(e) => setVariant(e.target.value)}
                        >
                          <option value="">Any</option>
                          <option value="home">Home</option>
                          <option value="restaurant">Restaurant</option>
                          <option value="dhaba">Dhaba</option>
                        </select>
                      </label>
                      <button
                        aria-pressed={eligibleOnly}
                        onClick={() => setEligibleOnly(!eligibleOnly)}
                      >
                        Matches only
                      </button>
                      {(query ||
                        region ||
                        cat ||
                        variant ||
                        onlySaved ||
                        eligibleOnly ||
                        fibre) && (
                        <button onClick={resetFilters}>Clear filters</button>
                      )}
                      <VoiceSearch
                        language={p.language}
                        onTranscript={(value) => {
                          resetFilters()
                          setQuery(value)
                        }}
                      />
                    </div>
                    {(region || variant || query) && (
                      <p>
                        Indian recipes have energy, protein, carbohydrate and
                        fat estimates. Fibre and allergen details are
                        unavailable. Match status follows your saved goal.
                      </p>
                    )}
                    <PhotoReference />
                    {!!recent.length && (
                      <div className="p-row">
                        Recent{' '}
                        {recent.map((id) => (
                          <button
                            key={id}
                            onClick={() => {
                              resetFilters()
                              setQuery(lookup(id)?.name.split(' · ')[0] ?? id)
                            }}
                          >
                            {lookup(id)?.name}
                          </button>
                        ))}
                        <button onClick={() => patch({ recent: [] })}>
                          Clear history
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="p-between">
                    <h2 aria-live="polite">
                      {results.length} {results.length === 1 ? 'food' : 'foods'} ·{' '}
                      {query ? 'Search results' : 'By goal, then exclusions'}
                    </h2>
                    <small>Examples per serving · ranking per 100 g</small>
                  </div>
                  {!results.length && (
                    <p>
                      Nothing found. Try a different spelling or clear your
                      filters.
                    </p>
                  )}
                  <div className="p-cards">
                    {results.slice(0, size).map((f) => {
                      const m = match(f, p),
                        fav = saved.includes(f.id),
                        n = portion(f, f.serving)
                      return (
                        <article className="p-panel" key={f.id}>
                          <div className="p-between">
                            <FoodThumbnail food={f} />
                            <div className="p-tag">
                              {f.recipe ? f.region : 'Single food'}
                            </div>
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
                                  foods.find(
                                    (other) =>
                                      f.recipe &&
                                      other.id !== f.id &&
                                      other.name.split(' · ')[0] ===
                                        f.name.split(' · ')[0],
                                  )?.id ??
                                    (pair[0] === f.id ? pair[1] : pair[0]),
                                ])
                                setArbitrary(false)
                                setGrams('100')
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
                              {f.recipe
                                ? 'Unknown. Check the exact recipe.'
                                : f.allergens.join(', ') || 'None listed'}
                            </p>
                            {table(f, f.serving)}
                            {source(f)}
                          </details>
                        </article>
                      )
                    })}
                  </div>
                  {results.length > size && (
                    <button onClick={() => setSize(size + 12)}>
                      See {Math.min(12, results.length - size)} more · {size} of{' '}
                      {results.length}
                    </button>
                  )}
                </>
              )}
              {page === 'Compare' && (
                <section className="p-panel">
                  <h1>Compare foods</h1>
                  <label>
                    Portion basis
                    <select
                      value={arbitrary ? 'custom' : grams}
                      onChange={(e) => {
                        setArbitrary(e.target.value === 'custom')
                        if (e.target.value !== 'custom')
                          setGrams(e.target.value)
                      }}
                    >
                      <option value="100">100 g each</option>
                      <option value="50">50 g each</option>
                      <option value="0">Example servings</option>
                      <option value="custom">My portions</option>
                    </select>
                  </label>
                  <div className="p-duo">
                    {[a, b].map((f, i) => {
                      const m = match(f, p),
                        n = weightsOk ? portion(f, weight(f, i))[goals] : null
                      const other = i ? a : b,
                        val = weightsOk
                          ? portion(other, weight(other, 1 - i))[goals]
                          : null
                      return (
                        <div key={i} className="p-comp">
                          <FoodThumbnail food={f} />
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
                          {arbitrary && (
                            <label>
                              Grams {i ? 'B' : 'A'}
                              <input
                                type="number"
                                min=".1"
                                max="5000"
                                step="any"
                                value={custom[i]}
                                onChange={(e) =>
                                  setCustom(
                                    custom.map((g, j) =>
                                      j === i ? e.target.value : g,
                                    ),
                                  )
                                }
                              />
                            </label>
                          )}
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
                  {weightsOk ? (
                    table(a, weight(a, 0), b, weight(b, 1))
                  ) : (
                    <p role="alert">
                      Enter two positive portions up to 5,000 g.
                    </p>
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
                      use.{' '}
                      {p.region && (
                        <>Preference · {p.region}. Other foods can fill gaps.</>
                      )}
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
                        <label>
                          Find a price field
                          <input
                            type="search"
                            value={priceFilter}
                            placeholder="Search by name"
                            onChange={(e) => setPriceFilter(e.target.value)}
                          />
                        </label>
                        <div className="p-prices">
                          {foods.map((f) => (
                            <label
                              key={f.id}
                              style={
                                priceFilter &&
                                !(f.name + ' ' + f.tamil)
                                  .toLowerCase()
                                  .includes(priceFilter.trim().toLowerCase())
                                  ? { display: 'none' }
                                  : undefined
                              }
                            >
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
                    {basket.length > 0 && (
                      <>
                        <DownloadBasket basket={basket} prices={prices} />
                        <p>
                          Search links share the food name with Google Shopping.
                          No live price or availability check.
                        </p>
                      </>
                    )}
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
                            <p key={s}>
                              {s.startsWith('https://') ? (
                                <a href={s} target="_blank" rel="noreferrer">
                                  {s}
                                </a>
                              ) : (
                                s
                              )}
                            </p>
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
              <RecipeCredit />
            </>
          )}
        </div>
      </div>
    </div>
  )
}
