import { BrowserRouter as Router, Link, Navigate, Routes, Route, useLocation } from 'react-router-dom';
import { Suspense, lazy, useEffect } from 'react';
import { Navbar, Footer } from '@/components';
import { phaseOneScanUrl } from '@/features/scan/scanLinks';

// Helper to retry lazy imports if they fail (e.g. after a new deployment when chunks change)
function lazyWithRetry(componentImport: () => Promise<any>) {
  return lazy(async () => {
    const pageHasAlreadyBeenForceRefreshed = JSON.parse(
      window.sessionStorage.getItem('page-has-been-force-refreshed') || 'false'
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
const Landing = lazyWithRetry(() => import('@/features/home/Landing').then(module => ({ default: module.Landing })));
const Products = lazyWithRetry(() => import('@/features/products/Products').then(module => ({ default: module.Products })));
const Produce = lazyWithRetry(() => import('@/features/produce/Produce').then(module => ({ default: module.Produce })));
const Scan = lazyWithRetry(() => import('@/features/scan/Scan').then(module => ({ default: module.Scan })));
const Demo = lazyWithRetry(() => import('@/features/demo/Demo').then(module => ({ default: module.Demo })));
const About = lazyWithRetry(() => import('@/pages').then(module => ({ default: module.About })));
const HowItWorks = lazyWithRetry(() => import('@/pages').then(module => ({ default: module.HowItWorks })));
const WeeklyShop = lazyWithRetry(() => import('@/features/shop/WeeklyShop').then(module => ({ default: module.WeeklyShop })));
const FloatingChef = lazyWithRetry(() => import('@/pages/Assistant').then(module => ({ default: module.FloatingChef })));
const FAQs = lazyWithRetry(() => import('@/pages').then(module => ({ default: module.FAQs })));

const Farm = lazyWithRetry(() => import('@/features/farm/Farm').then(module => ({ default: module.Farm })));
const Hostel = lazyWithRetry(() => import('@/features/hostel/Hostel').then(module => ({ default: module.Hostel })));

const FoodLogPage = lazyWithRetry(() => import('@/features/scan/FoodLogPage').then(module => ({ default: module.FoodLogPage })));

function ScrollReset() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) { window.scrollTo(0, 0); return; }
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
  }, [pathname, hash]);
  return null;
}

function OpenPhaseOneScan() {
  useEffect(() => { window.location.replace(phaseOneScanUrl); }, []);
  return <p className="mx-auto px-4 py-10">Opening the <a className="font-semibold underline" href={phaseOneScanUrl}>Phase I scanner</a>…</p>;
}

const Campus = lazyWithRetry(() => import('@/campus/Campus'));
const Chain = lazyWithRetry(() => import('@/chain/Chain'));
const Personal = lazyWithRetry(() => import('@/personal/Personal'));

function SiteAssistant() {
  const { pathname } = useLocation();
  return /^\/(personal|chain|campus)\/*$/i.test(pathname) ? null : <Suspense fallback={null}><FloatingChef /></Suspense>;
}

function App() {
  return (
    <Router>
      <ScrollReset />
      <div className="min-h-screen flex flex-col font-sans">
        <a href="#main-content" className="sr-only z-[60] rounded-lg bg-emerald-950 p-3 text-white focus:not-sr-only focus:fixed focus:left-2 focus:top-2">Skip to content</a>
        <Navbar />

        <main id="main-content" tabIndex={-1} className="flex-1 flex flex-col">
          <Suspense fallback={<div className="flex-1 flex items-center justify-center min-h-[50vh]"><div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div></div>}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/campus" element={<Campus />} />
              <Route path="/chain" element={<Chain />} />
              <Route path="/personal" element={<Personal />} />
              <Route path="/products" element={<Products />} />
              <Route path="/food-log" element={<FoodLogPage />} />
              <Route path="/produce" element={<Produce />} />
              <Route path="/demo" element={<Demo />} />
              <Route path="/scan" element={<OpenPhaseOneScan />} />
              <Route path="/label-compare" element={<Scan />} />
              <Route path="/product/:id" element={<Scan />} />
              <Route path="/about" element={<About />} />
              <Route path="/how-it-works" element={<HowItWorks />} />
              <Route path="/faqs" element={<FAQs />} />
              <Route path="/weekly-shop" element={<WeeklyShop />} />
              <Route path="/hostel/:step?" element={<Hostel />} />
              <Route path="/farm/:step?" element={<Farm />} />
              <Route path="/assistant" element={<Navigate to="/?chef=1" replace />} />
              <Route path="*" element={<div className="mx-auto px-6 py-16 text-center"><h1 className="text-3xl font-bold text-emerald-950">Page not found</h1><Link to="/" className="mt-4 inline-block font-semibold text-emerald-900 underline">Return to home</Link></div>} />
            </Routes>
          </Suspense>
        </main>

        <Footer />
        <SiteAssistant />
      </div>
    </Router>
  );
}

export default App;
