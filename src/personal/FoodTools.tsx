import { useEffect, useRef, useState } from 'react'
import {
  Camera,
  Banana,
  Apple,
  Leaf,
  Mic,
  Square,
  Download,
  Soup,
  Wheat,
  Milk,
  CupSoda,
  CakeSlice,
  Nut,
  Egg,
  Sprout,
  Beef,
  Coffee,
  Drumstick,
  Bean,
} from 'lucide-react'
import type { Food } from './contract'

type Speech = {
  lang: string
  start(): void
  abort(): void
  onresult: (e: {
    results: ArrayLike<ArrayLike<{ transcript: string }>>
  }) => void
  onerror: () => void
  onend: () => void
}
type BrowserSpeech = new () => Speech

export function VoiceSearch({
  language,
  onTranscript,
}: {
  language: string
  onTranscript: (s: string) => void
}) {
  const api = window as typeof window & {
    SpeechRecognition?: BrowserSpeech
    webkitSpeechRecognition?: BrowserSpeech
  }
  const Recognizer = api.SpeechRecognition ?? api.webkitSpeechRecognition
  const active = useRef<Speech | null>(null)
  const [status, setStatus] = useState('')
  const [listening, listen] = useState(false)
  useEffect(
    () => () => {
      const r = active.current
      active.current = null
      r?.abort()
    },
    [],
  )
  if (!Recognizer || !window.isSecureContext) return null
  function start() {
    if (active.current) {
      const previous = active.current
      active.current = null
      previous.abort()
      listen(false)
      setStatus('Voice search stopped.')
      return
    }
    if (
      !Recognizer ||
      !window.confirm(
        'Your browser may send audio to its speech service. Say a food name only. Allow one voice search?',
      )
    )
      return
    try {
      const r = new Recognizer()
      active.current = r
      r.lang = language === 'ta' ? 'ta-IN' : 'en-IN'
      r.onresult = (e) => {
        if (active.current !== r) return
        const text = e.results[0]?.[0]?.transcript?.slice(0, 100)
        if (text) {
          onTranscript(text)
          setStatus('Check the food name in Search foods.')
        }
      }
      r.onerror = () => {
        if (active.current === r)
          setStatus('Voice unavailable. Type a food name instead.')
      }
      r.onend = () => {
        if (active.current === r) {
          active.current = null
          listen(false)
          setStatus((s) =>
            s === 'Listening…' ? 'No result. Try typing instead.' : s,
          )
        }
      }
      listen(true)
      setStatus('Listening…')
      r.start()
    } catch {
      active.current = null
      listen(false)
      setStatus('Voice unavailable. Type a food name instead.')
    }
  }
  return (
    <>
      <button type="button" onClick={start}>
        {listening ? <Square /> : <Mic />}
        {listening ? 'Stop' : 'Voice search'}
      </button>
      <span role="status">{status}</span>
    </>
  )
}

export function FoodThumbnail({ food }: { food: Food }) {
  const name = food.id
  const photo = name.includes('-idli-')
    ? '/phase-ii/idli.jpg'
    : food.image?.match(/^\/phase-ii\/(fruits|vegetables)\/[a-z]+\.webp$/)?.[0]
  if (photo && navigator.onLine)
    return <img className="p-food" alt="" src={photo} />
  if (photo) {
    const Fallback =
      name === 'banana' ? Banana : food.category === 'Fruit' ? Apple : Leaf
    return (
      <span className="p-food p-icon-leaf" aria-hidden="true">
        <Fallback strokeWidth={1.55} />
      </span>
    )
  }
  const [Icon, tone] = /naan|paratha|roti|dosa|millet|poppadom/.test(name)
    ? ([Wheat, 'grain'] as const)
    : /chai/.test(name)
      ? ([Coffee, 'grain'] as const)
      : /lassi/.test(name)
        ? ([CupSoda, 'milk'] as const)
        : /milk|paneer/.test(name)
          ? ([Milk, 'milk'] as const)
          : /chicken/.test(name)
            ? ([Drumstick, 'spice'] as const)
            : /mutton/.test(name)
              ? ([Beef, 'spice'] as const)
              : /peanut|almond/.test(name)
                ? ([Nut, 'grain'] as const)
                : /chia/.test(name)
                  ? ([Sprout, 'leaf'] as const)
                  : /egg/.test(name)
                    ? ([Egg, 'grain'] as const)
                    : /dal|chana|chole|lentil|chickpea|rajma/.test(name)
                      ? ([Bean, 'leaf'] as const)
                      : /barfi|halwa|jamun|jalebi|ladoo|kaju|rasmalai/.test(
                            name,
                          )
                        ? ([CakeSlice, 'spice'] as const)
                        : ([Soup, 'grain'] as const)
  return (
    <span className={'p-food p-icon-' + tone} aria-hidden="true">
      <Icon strokeWidth={1.55} />
    </span>
  )
}

export function RecipeCredit() {
  return (
    <p className="p-credit">
      Recipe estimates adapted from{' '}
      <a href="https://getkatori.com/data" target="_blank" rel="noreferrer">
        Katori Indian food nutrition dataset (S. Verma)
      </a>{' '}
      ·{' '}
      <a
        href="https://creativecommons.org/licenses/by/4.0/"
        target="_blank"
        rel="noreferrer"
      >
        CC BY 4.0
      </a>
      . Added Tamil names and regional tags. Portions are scaled from rounded
      values per 100 g. Recipes vary.
    </p>
  )
}

export function PhotoReference() {
  const [photo, set] = useState('')
  const [error, notice] = useState('')
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo)
    },
    [photo],
  )
  return (
    <details
      className="p-photo"
      onToggle={(e) => {
        if (!e.currentTarget.open) {
          set('')
          notice('')
          const input = e.currentTarget.querySelector('input')
          if (input) input.value = ''
        }
      }}
    >
      <summary>
        <Camera /> Use a photo as a reference
      </summary>
      <p>
        Identify the food yourself. The image stays in this tab. No recognition
        or automatic portion estimate. Use Search foods above, then Compare to
        enter grams.
      </p>
      <label>
        Choose an image up to 6 MB
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            const file = e.target.files?.[0]
            set('')
            notice('')
            if (!file) return
            if (
              !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
              file.size > 6 * 1024 * 1024
            ) {
              notice('Choose a smaller JPEG, PNG or WebP file.')
              e.target.value = ''
              return
            }
            set(URL.createObjectURL(file))
          }}
        />
      </label>
      <span role="status">{error}</span>
      {photo && (
        <>
          <img
            alt="Your reference for manual food search"
            src={photo}
            onError={() => {
              set('')
              notice('Cannot read this photo. Try another image.')
            }}
          />
          <button
            onClick={(e) => {
              const el = e.currentTarget
                .closest('details')
                ?.querySelector('input')
              if (el) el.value = ''
              set('')
            }}
          >
            Remove photo
          </button>
        </>
      )}
    </details>
  )
}

export function DownloadBasket({
  basket,
  prices,
}: {
  basket: { food: Food; weight: number }[]
  prices: (number | null)[]
}) {
  return (
    <button
      onClick={() => {
        const content = [
          'NutriGuardAI • Planned quantity as eaten',
          'Review cooked-to-raw conversion and availability before buying.',
          '',
          ...basket.map(
            ({ food, weight }, i) =>
              food.name +
              ' · ' +
              food.form +
              ' · ' +
              weight +
              ' g · ' +
              (prices[i] == null
                ? 'Price unknown'
                : '₹' + prices[i]?.toFixed(2)),
          ),
        ].join('\n')
        const a = document.createElement('a')
        const url = URL.createObjectURL(
          new Blob([content], { type: 'text/plain;charset=utf-8' }),
        )
        a.download = 'Food-list.txt'
        a.href = url
        a.click()
        window.setTimeout(() => URL.revokeObjectURL(url), 3000)
      }}
    >
      <Download />
      Download list
    </button>
  )
}
export const regions = ['South India', 'North India', 'West India', 'India']
