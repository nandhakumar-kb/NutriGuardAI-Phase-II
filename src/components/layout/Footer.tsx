import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-emerald-100 bg-emerald-950 text-emerald-50">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-10 gap-y-3 px-4 py-7 sm:px-6">
        <div id="about"><p className="font-heading font-bold">NutriGuardAI · Phase II</p><p className="mt-1 text-sm text-emerald-100">Plan hostel meals, compare food labels and track crop deliveries.<br/>Educational demo · No live orders or medical advice.</p></div>
        <nav aria-label="About and help" className="flex flex-wrap gap-x-5 gap-y-2 text-sm underline-offset-4">
          <Link className="hover:underline focus-visible:outline-2" to="/help#method">Method & sources</Link>
          <Link className="hover:underline focus-visible:outline-2" to="/help#questions">Help & privacy</Link>
          <Link className="hover:underline focus-visible:outline-2" to="/products">Packaged foods</Link>
          <Link className="hover:underline focus-visible:outline-2" to="/tools">Personal tools</Link>
        </nav>
      </div>
    </footer>
  );
}
