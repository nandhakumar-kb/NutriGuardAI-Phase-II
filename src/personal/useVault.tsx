import { useEffect, useRef, useState } from 'react';
import { storageKey, type RecordBook } from './userState';
import { derive, formerKey, seal, unlock, type VaultKey } from './vault';
import { LockKeyhole } from 'lucide-react';

const IDLE = 10 * 60 * 1000;
function present(key: string) {
  try {
    return localStorage.getItem(key) != null;
  } catch {
    return false;
  }
}
export function useVault(message: (text: string) => void) {
  const [book, setBook] = useState<RecordBook | null>(null);
  const [saved, setSaved] = useState(() => present(storageKey));
  const [legacy, setLegacy] = useState(() => present(formerKey));
  const [keys, grant] = useState<VaultKey | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, report] = useState('');
  const generation = useRef(0);
  const prior = useRef<string | null>(null);
  const create = !!book?.profile.remember && !keys;
  const lock = () => {
    generation.current++;
    window.location.reload();
  };
  function erase() {
    generation.current++;
    prior.current = null;
    setBook(null);
    grant(null);
    report('');
    try {
      localStorage.removeItem(storageKey);
      localStorage.removeItem(formerKey);
      setSaved(false);
      setLegacy(false);
      message('Personal data deleted.');
    } catch {
      message(
        'Browser storage unavailable. Clear site data in browser settings.',
      );
    }
  }
  function session() {
    if (book)
      setBook({ ...book, profile: { ...book.profile, remember: false } });
    report('');
  }
  useEffect(() => {
    if (!keys) return;
    let timer: number;
    let last = Date.now();
    function active() {
      if (Date.now() - last >= IDLE) return lock();
      last = Date.now();
      window.clearTimeout(timer);
      timer = window.setTimeout(lock, IDLE);
    }
    function change(e: StorageEvent) {
      if (!e.key || e.key === storageKey) lock();
    }
    function hide(e: PageTransitionEvent) {
      if (e.persisted) lock();
    }
    const events = ['keydown', 'pointerdown', 'scroll', 'focus'];
    events.forEach((e) => window.addEventListener(e, active));
    window.addEventListener('storage', change);
    window.addEventListener('pageshow', hide);
    active();
    return () => {
      window.clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, active));
      window.removeEventListener('storage', change);
      window.removeEventListener('pageshow', hide);
    };
  }, [keys]);
  useEffect(() => {
    if (!keys || !book) return;
    const version = ++generation.current;
    if (!book.profile.remember) {
      try {
        localStorage.removeItem(storageKey);
        setSaved(false);
        prior.current = null;
        grant(null);
        report('');
      } catch {
        report('Could not remove older data. Clear browser storage.');
      }
      return;
    }
    report('Saving…');
    void seal(book, keys)
      .then((value) => {
        if (generation.current !== version) return;
        if (localStorage.getItem(storageKey) !== prior.current) {
          lock();
          return;
        }
        localStorage.setItem(storageKey, value);
        prior.current = value;
        setSaved(true);
        report('Encrypted on this device');
      })
      .catch(() => {
        if (generation.current === version)
          report('Changes were not saved. Check browser storage.');
      });
    return () => {
      generation.current++;
    };
  }, [book, keys]);
  const lockButton = keys ? (
    <div className="p-row">
      <small role="status">{status}</small>
      <button type="button" onClick={lock} disabled={status === 'Saving…'}>
        <LockKeyhole /> Lock
      </button>
    </div>
  ) : null;
  const lockPanel = (
    <>
      {legacy && (
        <aside className="p-panel">
          <strong>Earlier unencrypted profile detected</strong>
          <p>
            Version 5 never imports this record. Remove it on shared devices.
            Removing the old profile cannot be undone.
          </p>
          <button
            type="button"
            onClick={() => {
              if (
                window.confirm('Delete only the earlier unencrypted profile?')
              )
                try {
                  localStorage.removeItem(formerKey);
                  setLegacy(false);
                } catch {
                  report('Check browser storage.');
                }
            }}
          >
            Remove old profile
          </button>
        </aside>
      )}
      {!keys && (create || (!book && saved)) && (
        <form
          className="p-panel"
          style={{ maxWidth: 660, margin: '1rem auto' }}
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const fields = new FormData(form);
            const pass = String(fields.get('secret') ?? '');
            if (create && pass !== fields.get('repeat')) {
              report('Passphrases do not match.');
              return;
            }
            const version = ++generation.current;
            setBusy(true);
            try {
              if (!crypto.subtle) throw Error();
              if (create) {
                if (localStorage.getItem(storageKey) != null) {
                  report(
                    'A saved profile exists. Use this session only or unlock the saved profile after reloading.',
                  );
                  return;
                }
                const key = await derive(pass);
                if (version === generation.current) {
                  prior.current = null;
                  grant(key);
                }
              } else {
                const raw = localStorage.getItem(storageKey)!;
                const record = await unlock(pass, raw);
                if (version === generation.current) {
                  prior.current = raw;
                  grant(record.keys);
                  setBook(record.book);
                }
              }
              form.reset();
            } catch {
              report(
                create
                  ? 'Saving unavailable. Use a secure browser and at least 12 non-padding characters.'
                  : 'Unable to unlock. Check your passphrase and browser.',
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <h2>{create ? 'Protect your profile' : 'Saved profile locked'}</h2>
          <p>
            Only this browser stores the encrypted copy. It locks after ten
            minutes of inactivity. There is no password reset.
          </p>
          <label>
            {create ? 'New passphrase' : 'Passphrase'}
            <input
              type="password"
              autoComplete={create ? 'new-password' : 'current-password'}
              required
              minLength={12}
              maxLength={256}
              name="secret"
            />
          </label>
          {create && (
            <label>
              Repeat passphrase
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={256}
                name="repeat"
              />
            </label>
          )}
          <div className="p-row">
            <button disabled={busy} className="p-primary">
              {busy ? 'Working…' : create ? 'Encrypt and save' : 'Unlock'}
            </button>
            {create ? (
              <button type="button" onClick={session} disabled={busy}>
                Use this session only
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (confirm('Permanently delete the saved personal data?'))
                    erase();
                }}
              >
                Delete saved profile
              </button>
            )}
          </div>
          <p role="status">{status}</p>
        </form>
      )}
    </>
  );
  return { book, setBook, lockPanel, lockButton, erase };
}
