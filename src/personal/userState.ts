import { foods, allergyOptions, match, cost } from './engine'
import type { Profile } from './contract'

export type Preferences = Profile & {
  nickname: string
  region: string
  height?: number
  weight?: number
  activity: string
  remember: boolean
  demo: boolean
  priceDates: Record<string, string>
}
export type Slot = { id: string; grams: number }
export type RecordBook = {
  profile: Preferences
  saved: string[]
  recent: string[]
  plan: (Slot | null)[]
}
export const storageKey = 'nutriguard.personal.v4'
export const defaults: Preferences = {
  nickname: '',
  consent: false,
  diet: 'any',
  goal: 'fibre',
  allergies: [],
  language: 'en',
  region: '',
  activity: '',
  prices: {},
  priceDates: {},
  remember: false,
  demo: false,
}
export const empty = (profile: Preferences): RecordBook => ({
  profile,
  saved: [],
  recent: [],
  plan: Array(28).fill(null),
})
export const lookup = (id: string) => foods.find((f) => f.id === id)
export function permitted(book: RecordBook) {
  let total = 0
  return {
    ...book,
    plan: book.plan.map((s, i) => {
      if (i % 4 === 0) total = 0
      const food = s && lookup(s.id)
      if (!food || !match(food, book.profile).allowed) return null
      if (book.profile.budget != null) {
        const value = cost(food, book.profile, s.grams)
        if (value == null || total + value > book.profile.budget + 1e-8)
          return null
        total += value
      }
      return s
    }),
  }
}
export function readBook(): RecordBook | null {
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return null
    const book: RecordBook = JSON.parse(raw)
    const { profile: p, plan, saved, recent } = book
    if (
      p.consent !== true ||
      p.remember !== true ||
      p.demo !== false ||
      !['any', 'vegetarian', 'vegan'].includes(p.diet) ||
      !['fibre', 'protein', 'energy'].includes(p.goal) ||
      !['ta', 'en'].includes(p.language) ||
      !Array.isArray(p.allergies) ||
      !p.allergies.every((a) => allergyOptions.includes(a)) ||
      ![p.nickname, p.region, p.activity, p.conditions ?? ''].every(
        (v) => typeof v === 'string' && v.length <= 80,
      ) ||
      ![p.height, p.weight, p.age, p.budget].every(
        (v) => v === undefined || (Number.isFinite(v) && v > 0),
      ) ||
      !p.prices ||
      !p.priceDates ||
      !Object.entries(p.prices).every(
        ([k, v]) =>
          lookup(k) &&
          Number.isFinite(v) &&
          v > 0 &&
          typeof p.priceDates[k] === 'string',
      ) ||
      ![saved, recent].every(
        (arr) => Array.isArray(arr) && arr.every((id) => lookup(id)),
      ) ||
      !Array.isArray(plan) ||
      plan.length !== 28 ||
      !plan.every(
        (s) =>
          s === null ||
          (lookup(s.id) &&
            Number.isFinite(s.grams) &&
            s.grams > 0 &&
            s.grams <= 5000),
      )
    )
      return null
    return permitted(book)
  } catch {
    return null
  }
}
