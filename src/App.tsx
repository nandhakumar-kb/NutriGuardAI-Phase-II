import { legacyTarget } from './legacy';
import {
  BrowserRouter as Router,
  Link,
  Navigate,
  Routes,
  Route,
  useLocation,
} from 'react-router-dom';
import { Suspense, lazy, useEffect } from 'react';
import { Navbar, Footer } from '@/components';
import { phaseOneScanUrl } from '@/features/scan/scanLinks';

// Helper to retry lazy imports if they fail (e.g. after a new deployment when chunks change)
function lazyWithRetry(componentImport: () => Promise<any>) {
  return lazy(async () => {
    const pageHasAlreadyBeenForceRefreshed = JSON.parse(
      window.sessionStorage.getItem('page-has-been-force-refreshed') || 'false',
    );

    try {
      const component = await componentImport();
      window.sessionStorage.setItem('page-has-been-force-refreshed', 'false');
      return component;
    } catch (error) {
      if (!pageHasAlreadyBeenForceRefreshed) {
        window.sessionStorage.setItem('page-has-been-force-refreshed', 'true');
        window.location.reload();
      }
      throw error;
    }
  });
}

// Lazy load pages for performance
const Landing = lazyWithRetry(() =>
  import('@/features/home/Landing').then((module) => ({
    default: module.Landing,
  })),
);
const Products = lazyWithRetry(() =>
  import('@/features/products/Products').then((module) => ({
    default: module.Products,
  })),
);
const Produce = lazyWithRetry(() =>
  import('@/features/produce/Produce').then((module) => ({
    default: module.Produce,
  })),
);
const Scan = lazyWithRetry(() =>
  import('@/features/scan/Scan').then((module) => ({ default: module.Scan })),
);
const HowItWorks = lazyWithRetry(() =>
  import('@/pages').then((module) => ({ default: module.HowItWorks })),
);
const WeeklyShop = lazyWithRetry(() =>
  import('@/features/shop/WeeklyShop').then((module) => ({
    default: module.WeeklyShop,
  })),
);
const FloatingChef = lazyWithRetry(() =>
  import('@/pages/Assistant').then((module) => ({
    default: module.FloatingChef,
  })),
);

const Farm = lazyWithRetry(() =>
  import('@/features/farm/Farm').then((module) => ({ default: module.Farm })),
);
const Hostel = lazyWithRetry(() =>
  import('@/features/hostel/Hostel').then((module) => ({
    default: module.Hostel,
  })),
);

const FoodLogPage = lazyWithRetry(() =>
  import('@/features/scan/FoodLogPage').then((module) => ({
    default: module.FoodLogPage,
  })),
);

function ScrollReset() {
  const { pathname, hash, search } = useLocation();
  const params = new URLSearchParams(search);
  params.delete('chef');
  const view = params.toString();
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }
    const id = hash.slice(1);
    let n = 0;
    let timer: number | undefined;
    function locate() {
      const target = document.getElementById(id);
      if (target) target.scrollIntoView({ block: 'start' });
      else if (++n < 20) timer = window.setTimeout(locate, 50);
    }
    locate();
    return () => window.clearTimeout(timer);
  }, [pathname, hash, view]);
  return null;
}

function OpenPhaseOneScan() {
  useEffect(() => {
    window.location.replace(phaseOneScanUrl);
  }, []);
  return (
    <p className="mx-auto px-4 py-10">
      Opening the{' '}
      <a className="font-semibold underline" href={phaseOneScanUrl}>
        Phase I scanner
      </a>
      …
    </p>
  );
}

const Campus = lazyWithRetry(() => import('@/campus/Campus'));
const Chain = lazyWithRetry(() => import('@/chain/Chain'));
const Personal = lazyWithRetry(() => import('@/personal/Personal'));

function LegacyLink() {
  const { pathname, search, hash, state } = useLocation();
  const target = legacyTarget(pathname, search, hash);
  return target ? (
    <Navigate replace state={state} to={target} />
  ) : (
    <div className="p-10 text-center">
      <h1>Page not found</h1>
      <Link to="/">Return home</Link>
    </div>
  );
}

function Workspace() {
  const { search } = useLocation();
  const q = new URLSearchParams(search);
  const tool = q.get('tool');
  const panel =
    tool === 'kpr' ? (
      <Campus key={q.get('view')} />
    ) : tool === 'lunch' ? (
      <Hostel />
    ) : tool === 'harvest' ? (
      <Farm />
    ) : null;
  return (
    <>
      <div hidden={!!panel}>
        <Chain />
      </div>
      {panel && (
        <div>
          <div className="bg-emerald-950 px-4 py-4 text-center text-sm text-white">
            <Link
              className="font-bold underline"
              to={tool === 'harvest' ? '/workspace?stage=market' : '/workspace'}
            >
              ← Return to Supply
            </Link>
            <span className="ml-3">
              Separate calculator · Changes stay outside your service.
            </span>
          </div>
          <Suspense fallback={<p>Opening calculator…</p>}>{panel}</Suspense>
        </div>
      )}
    </>
  );
}

function PersonalTools() {
  const tab = new URLSearchParams(useLocation().search).get('tab');
  return (
    <>
      <nav
        aria-label="Personal tools"
        className="flex flex-wrap justify-center gap-3 p-4 text-sm font-bold text-emerald-900"
      >
        {[
          ['My food', 'food'],
          ['Food log', 'log'],
          ['Shopping list', 'shop'],
        ].map(([title, id]) => (
          <Link
            className={
              (tab || 'food') === id
                ? 'rounded-lg bg-emerald-900 px-4 py-3 text-white'
                : 'px-4 py-3 underline'
            }
            to={'?tab=' + id}
            key={id}
          >
            {title}
          </Link>
        ))}
      </nav>
      {tab === 'log' ? (
        <FoodLogPage />
      ) : tab === 'shop' ? (
        <WeeklyShop />
      ) : (
        <Personal />
      )}
    </>
  );
}

function App() {
  return (
    <Router>
      <ScrollReset />
      <div className="min-h-screen flex flex-col font-sans">
        <a
          href="#main-content"
          className="sr-only z-[60] rounded-lg bg-emerald-950 p-3 text-white focus:not-sr-only focus:fixed focus:left-2 focus:top-2"
        >
          Skip to content
        </a>
        <Navbar />

        <main id="main-content" tabIndex={-1} className="flex-1 flex flex-col">
          <Suspense
            fallback={
              <div className="flex-1 flex items-center justify-center min-h-[50vh]">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/workspace" element={<Workspace />} />
              <Route path="/tools" element={<PersonalTools />} />
              <Route path="/help" element={<HowItWorks />} />
              <Route path="/products" element={<Products />} />
              <Route path="/produce" element={<Produce />} />
              <Route path="/scan" element={<OpenPhaseOneScan />} />
              <Route path="/label-compare" element={<Scan />} />
              <Route path="/product/:id" element={<Scan />} />
              <Route path="*" element={<LegacyLink />} />
            </Routes>
          </Suspense>
        </main>

        <Footer />
        <Suspense fallback={null}>
          <FloatingChef />
        </Suspense>
      </div>
    </Router>
  );
}

export default App;
