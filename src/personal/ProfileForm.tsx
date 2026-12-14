import { ArrowRight } from 'lucide-react'
import { allergyOptions } from './engine'
import { defaults, type Preferences } from './userState'
import { regions } from './FoodTools'
export function profileForm(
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
                    goal: 'protein',
                    region: 'South India',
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
        <label>
          Regional preference
          <select name="region" defaultValue={profile.region}>
            <option value="">No preference</option>
            {regions.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
        <p>
          Regional tags help prioritise eligible dishes in suggestions and
          weekly ideas. The fibre goal uses single foods because these recipes
          lack fibre values. Recipes are excluded for reported allergies.
        </p>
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
          Saving uses a local passphrase. There is no password recovery. Chat
          stays in memory. Updating preferences clears chat and removes excluded
          entries.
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
