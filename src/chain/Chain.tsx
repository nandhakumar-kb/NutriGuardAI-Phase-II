import { useState, useRef, type FormEvent } from 'react';
import {
  ClipboardList,
  Store,
  CookingPot,
  ChartNoAxesCombined,
  Route,
  Users,
  Download,
  Leaf,
} from 'lucide-react';
import Planning from './Planning';
import Market from './Market';
import { Kitchen, Results } from './Kitchen';
import { advise, service } from './service';
import { type Actor, type Entry, type Props, rows } from './contract';
import './chain.css';

type Room = {
  setup: boolean;
  actor: Actor | null;
  events: Entry[];
  rooms: string[];
  users: Actor[];
};
const demoActor: Actor = { name: 'Example team', role: 'manager' };
const pages = ['Plan', 'Market', 'Kitchen', 'Review', 'Trace'] as const;
const icons = [ClipboardList, Store, CookingPot, ChartNoAxesCombined, Route];
const roles = [
  'manager',
  'student',
  'farmer',
  'processor',
  'driver',
  'store',
  'cook',
];
async function api(path: string, body?: object) {
  const r = await fetch('/api/chain/' + path, {
    cache: 'no-store',
    ...(body
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      : {}),
  });
  if (!r.headers.get('content-type')?.includes('application/json'))
    throw Error(
      'Shared rooms require the Python service. Use the demo on a static site.',
    );
  const data = await r.json();
  if (!r.ok)
    throw Error(data.error || 'Request failed. Refresh before retrying.');
  return data;
}
function Credentials({
  mode,
  submit,
}: {
  mode: 'setup' | 'login' | 'user';
  submit: (mode: string, data: object) => Promise<boolean>;
}) {
  return (
    <form
      className="panel"
      autoComplete="off"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = e.currentTarget;
        const payload = Object.fromEntries(new FormData(form));
        if (mode === 'setup') payload.role = 'manager';
        if (await submit(mode, payload)) form.reset();
      }}
    >
      <h2>
        {mode === 'setup'
          ? 'Create first manager'
          : mode === 'login'
            ? 'Team sign in'
            : 'Add a team member'}
      </h2>
      <p>
        Use a team alias. Service records are visible to everyone in this
        installation. Keep health and private information out of shared fields.
      </p>
      <div className="grid2">
        <label>
          Account name
          <input name="name" required maxLength={64} />
        </label>
        <label>
          Password · 12 or more characters
          <input
            type="password"
            autoComplete={
              mode === 'login' ? 'current-password' : 'new-password'
            }
            name="password"
            minLength={12}
            maxLength={256}
            required
          />
        </label>
        {mode === 'user' && (
          <label>
            Role
            <select name="role">
              {roles.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
        )}
      </div>
      <button className="primary">
        {mode === 'login'
          ? 'Sign in'
          : mode === 'user'
            ? 'Create account'
            : 'Set up team'}
      </button>
    </form>
  );
}
function Trace({ events, room }: { events: Entry[]; room: string }) {
  function save() {
    const a = document.createElement('a');
    a.download = 'service-' + room + '.json';
    const url = URL.createObjectURL(
      new Blob([JSON.stringify({ room, events }, null, 2)], {
        type: 'application/json',
      }),
    );
    a.href = url;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <section className="panel">
      <div className="row">
        <h2>Service history</h2>
        <button onClick={save} disabled={!events.length}>
          <Download size={17} /> Export records
        </button>
      </div>
      <p>
        Follow the reference from a batch to each receipt, dispatch, order,
        quote and farm lot. Existing stock has no supplier reference here.
      </p>
      {events.map((e, i) => (
        <details key={e.id} id={'event-' + e.id}>
          <summary>
            {i + 1}. {e.kind} · {e.actor} · {e.id}
          </summary>
          <small>{e.at}</small>
          <dl>
            {Object.entries(e.data).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>
                  {(Array.isArray(v) ? v : [v]).map((n, j) => (
                    <span key={j}>
                      {typeof n === 'string' &&
                      events.some((x) => x.id === n) ? (
                        <a
                          href={'#event-' + n}
                          onClick={() => {
                            const d = document.getElementById(
                              'event-' + n,
                            ) as HTMLDetailsElement;
                            if (d) d.open = true;
                          }}
                        >
                          {n}
                        </a>
                      ) : typeof n === 'object' ? (
                        JSON.stringify(n)
                      ) : (
                        String(n)
                      )}{' '}
                    </span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </details>
      ))}
    </section>
  );
}
export default function Chain() {
  const [room, setRoom] = useState('Lunch1');
  const [remote, setRemote] = useState<Room | null>(null);
  const [demoEvents, replace] = useState<Entry[]>([]);
  const [page, show] = useState(0);
  const [carry, transfer] = useState<Props['carry']>();
  const [error, report] = useState('');
  const [busy, spin] = useState(false);
  const pending = useRef(false);
  const demo = !remote,
    actor = remote?.actor ?? demoActor,
    events = remote?.events ?? demoEvents;
  const { p, review, ready, cooked, remaining } = service(events);
  const step = !p ? 0 : review ? 4 : ready ? 2 : remaining && !cooked ? 1 : 3;
  function go(i: number) {
    show(i);
    report('');
    window.scrollTo(0, 0);
  }
  async function state(name = room) {
    return (await api('state?room=' + encodeURIComponent(name))) as Room;
  }
  async function run(fn: () => Promise<void>) {
    if (pending.current) return false;
    pending.current = true;
    spin(true);
    report('');
    try {
      await fn();
      return true;
    } catch (e) {
      report(e instanceof Error ? e.message : 'Unable to reach service');
      return false;
    } finally {
      pending.current = false;
      spin(false);
    }
  }
  const post: Props['post'] = async (kind, data) =>
    run(async () => {
      if (demo) {
        replace((old) => [
          ...old,
          {
            id: 'demo-' + (old.length + 1),
            at: new Date().toISOString(),
            kind,
            data,
            actor: actor.name,
          },
        ]);
      } else {
        await api('event', { room, version: events.length, kind, data });
        setRemote(await state());
      }
      if (kind === 'plan' || kind === 'review') window.scrollTo(0, 0);
    });
  const submit = (action: string, data: object) =>
    run(async () => {
      await api(action, data);
      setRemote(await state());
      if (action !== 'user') {
        transfer(undefined);
        go(0);
      }
    });
  const props: Props = { events, demo, actor, post, carry };
  const canStart = demo || remote?.actor;
  function switchRoom(name: string) {
    if (!name || (!demo && name === room)) return;
    void run(async () => {
      if (!demo) setRemote(await state(name));
      else replace([]);
      transfer(
        review && p
          ? { demand: review.served + review.short, meal: p.meal, menu: p.menu }
          : undefined,
      );
      setRoom(name);
      go(0);
    });
  }
  return (
    <div className="chain">
      <div className="chainwrap">
        <div className="chainhero">
          <div>
            <small>
              <Leaf size={16} /> NutriGuardAI · Plant to plate
            </small>
            <h1>{p ? p.menu : 'Plan a meal together'}</h1>
            <p>
              {p
                ? `${p.date} · ${p.meal} · ${p.servings} planned`
                : 'Follow one service from expected diners to grower payments and edible waste.'}
            </p>
          </div>
          <img src="/phase-ii/tomato.jpg" alt="Tomatoes" />
        </div>
        <div className="row mode">
          <b>
            {demo
              ? 'Example · unsaved'
              : remote.actor
                ? actor.name + ' · ' + actor.role
                : 'Local team'}
          </b>
          {demo ? (
            <button
              onClick={() =>
                run(async () => {
                  setRemote(await state('Lunch1'));
                  setRoom('Lunch1');
                  transfer(undefined);
                  go(0);
                })
              }
            >
              <Users size={17} /> Team sign in
            </button>
          ) : remote.actor ? (
            <>
              <strong>{room}</strong>
              <button onClick={() => run(async () => setRemote(await state()))}>
                Refresh
              </button>
              <button onClick={() => submit('logout', {})}>Sign out</button>
            </>
          ) : (
            <button
              onClick={() => {
                setRemote(null);
                go(0);
              }}
            >
              Use demo
            </button>
          )}
        </div>
        {error && (
          <div className="issue" role="alert">
            {error}{' '}
            {remote?.actor &&
              'Refresh to load the latest record. If your session expired, sign in again.'}
          </div>
        )}
        {busy && <div role="status">Updating…</div>}
        {!canStart ? (
          <Credentials
            mode={remote?.setup ? 'setup' : 'login'}
            submit={submit}
          />
        ) : (
          <>
            {!demo && (
              <details className="panel">
                <summary>Service rooms & team</summary>
                <p>
                  One room per service. Refresh to see other members’ changes.
                  Switching rooms discards unpublished edits.
                </p>
                <div className="row">
                  {remote.rooms.map((n) => (
                    <button key={n} onClick={() => switchRoom(n)}>
                      {n}
                    </button>
                  ))}
                </div>
                <form
                  className="row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    switchRoom(
                      String(new FormData(e.currentTarget).get('room')).trim(),
                    );
                  }}
                >
                  <label>
                    New service name
                    <input name="room" required maxLength={64} />
                  </label>
                  <button>Open service</button>
                </form>
                {actor.role === 'manager' && (
                  <>
                    <p>
                      {remote.users
                        .map((u) => u.name + ' (' + u.role + ')')
                        .join(' · ')}
                    </p>
                    <Credentials mode="user" submit={submit} />
                  </>
                )}
              </details>
            )}
            <nav aria-label="Service stages">
              {pages.map((n, i) => {
                const Icon = icons[i];
                return (
                  <button
                    key={n}
                    aria-current={page === i ? 'step' : undefined}
                    onClick={() => go(i)}
                  >
                    <Icon size={19} />
                    {n}
                  </button>
                );
              })}
            </nav>
            <details className="tools">
              <summary>Decision tools · {advise(events).at(-1)?.[1]}</summary>
              <p>
                Local rules read this service. No external messages, payments or
                orders are sent.
              </p>
              <dl>
                {advise(events).map(([tool, value]) => (
                  <div key={tool}>
                    <dt>{tool}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </details>
            <fieldset
              disabled={busy}
              key={JSON.stringify([demo, room, actor.name])}
            >
              <legend className="sr-only">Service workspace</legend>
              <div hidden={page !== 0}>
                <Planning {...props} />
              </div>
              <div hidden={page !== 1}>
                <Market {...props} />
              </div>
              {page === 2 && <Kitchen {...props} />}
              {page === 3 && <Results {...props} />}
              {page === 4 && (
                <Trace events={events} room={demo ? 'demo' : room} />
              )}
            </fieldset>
            {page !== step && (
              <button className="primary next" onClick={() => go(step)}>
                Go to {pages[step]} →
              </button>
            )}
            {demo && events.length > 0 && (
              <button
                onClick={() => {
                  if (
                    confirm(
                      'Clear this example service? Export records first if needed.',
                    )
                  )
                    switchRoom('Demo' + Date.now());
                }}
              >
                {review ? 'New example with previous demand' : 'Reset example'}
              </button>
            )}
            <p className="chainfoot">
              {rows(events, 'batch').length} batches · {cooked} cooked ·{' '}
              {events.length} records ·{' '}
              {demo
                ? 'Fictional data. Team mode requires the local server.'
                : 'Shared local installation. Keep personal data separate.'}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
