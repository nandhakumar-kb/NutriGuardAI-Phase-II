import { useState } from 'react';
import { parsePrices, resource, indiaDay } from './mandi';
import { rows, type Props, type Price } from './contract';
import { rupees } from './market';

export default function Mandi({ post, events, actor, demo }: Props) {
  const [list, setList] = useState<Price[]>([]);
  const [search, setSearch] = useState('');
  const [status, say] = useState('');
  const [busy, setBusy] = useState(false);
  const canSave =
    !rows(events, 'review').length &&
    (demo || ['farmer', 'manager'].includes(actor.role));
  async function load(read: () => Promise<string>, label: string) {
    setBusy(true);
    say('Checking prices…');
    setList([]);
    setSearch('');
    try {
      const data = parsePrices(await read(), label);
      setList(data);
      say(
        data.length +
          ' valid rows. Check the date, variety and unit before use.',
      );
    } catch (e) {
      say(
        e instanceof Error && !(e instanceof SyntaxError)
          ? e.message
          : 'Unable to read prices. Try a CSV export.',
      );
    } finally {
      setBusy(false);
    }
  }
  const matches = list.filter((r) =>
    (r.crop + ' ' + r.location)
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  return (
    <details className="panel">
      <summary>Daily mandi prices · India</summary>
      <p>
        Compare wholesale rates before requesting a farm quote. A quintal is 100
        kg. Observations never replace your agreed price.
      </p>
      <div className="row">
        <a
          href="https://www.enam.gov.in/web/dashboard/live_price"
          target="_blank"
          rel="noreferrer"
        >
          Open e-NAM live prices ↗
        </a>
        <a
          href={'https://www.data.gov.in/apis/' + resource}
          target="_blank"
          rel="noreferrer"
        >
          Data.gov.in source ↗
        </a>
      </div>
      <form
        className="mk-form"
        autoComplete="off"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const data = new FormData(form);
          const url = new URL('https://api.data.gov.in/resource/' + resource);
          url.search = new URLSearchParams({
            'api-key': String(data.get('key')).trim(),
            format: 'json',
            limit: '100',
            'filters[state]': String(data.get('state')).trim(),
            'filters[commodity]': String(data.get('commodity')).trim(),
          }).toString();
          form.querySelector<HTMLInputElement>('[name=key]')!.value = '';
          void load(async () => {
            try {
              const response = await fetch(url, {
                credentials: 'omit',
                cache: 'no-store',
                referrerPolicy: 'no-referrer',
                redirect: 'error',
                signal: AbortSignal.timeout(12000),
              });
              if (!response.ok) throw Error();
              return await response.text();
            } catch {
              throw Error(
                'Price request unavailable. Check your key or import a downloaded file.',
              );
            }
          }, 'Data.gov.in · AGMARKNET');
        }}
      >
        <label>
          State
          <input name="state" required defaultValue="Tamil Nadu" />
        </label>
        <label>
          Commodity
          <input name="commodity" required defaultValue="Tomato" />
        </label>
        <label>
          Your data.gov.in API key
          <input name="key" type="password" required autoComplete="off" />
        </label>
        <p>
          Optional. Sent directly to api.data.gov.in in the request URL. Use a
          personal device. The app does not save the key.
        </p>
        <button disabled={busy}>Fetch up to 100 prices</button>
      </form>
      <label>
        Or import AGMARKNET CSV or JSON · ₹ per quintal
        <input
          type="file"
          accept=".csv,.json"
          disabled={busy}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file)
              void load(
                async () => {
                  if (file.size > 4000000) throw Error('File exceeds 4 MB.');
                  return file.text();
                },
                'User file · ' + file.name.slice(0, 100),
              );
          }}
        />
      </label>
      <p role="status">{status}</p>
      {!!list.length && (
        <>
          <label>
            Filter crop or market
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <p>
            Showing {Math.min(10, matches.length)} of {matches.length} matches
          </p>
          {matches.slice(0, 10).map((r, i) => (
            <article key={i} className="mk-trade">
              <strong>
                {r.crop} · {rupees(r.price)}/kg
              </strong>
              <p>
                {r.location} · {r.date} ·{' '}
                {r.date === indiaDay() ? 'Today' : 'Historical'}
              </p>
              <small>{r.source}</small>
              {canSave && (
                <button
                  disabled={rows(events, 'price').some(
                    ({ data: d }) =>
                      d.crop === r.crop &&
                      d.location === r.location &&
                      d.date === r.date &&
                      d.price === r.price,
                  )}
                  onClick={() => post('price', r)}
                >
                  Add observation
                </button>
              )}
            </article>
          ))}
        </>
      )}
    </details>
  );
}
