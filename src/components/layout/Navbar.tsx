import { phaseOneScanUrl } from '@/features/scan/scanLinks';
import { Link, NavLink } from 'react-router-dom';
import { ScanLine } from 'lucide-react';

const links = [
  ['Home','/'], ['My food','/personal'], ['Foods','/produce'], ['Plan','/weekly-shop'],
  ['Log','/food-log'], ['Supply','/chain'],
];

export function Navbar() {
  return <header data-header-style="phase-i-green" className="sticky top-0 z-50 w-full border-b border-gray-100 bg-white/95 backdrop-blur-md">
    <div className="mx-auto grid max-w-[1260px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 px-4 sm:px-8 md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-x-5">
      <Link to="/" className="col-start-1 row-start-1 flex min-h-14 min-w-0 items-center gap-1.5 rounded-md focus-visible:outline-2 focus-visible:outline-green-800 sm:gap-2 md:min-h-[72px]">
        <svg viewBox="0 0 24 24" className="size-8 shrink-0" aria-hidden="true">
          <defs><linearGradient id="nutriguard-header-shield" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#4ade80" /><stop offset="100%" stopColor="#15803d" />
          </linearGradient></defs>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill="url(#nutriguard-header-shield)" />
          <path d="M12 16.5c-2-2-3-4.5-3-7 0-.5.1-1 .2-1.5 1.5 0 3 .5 3.8 1.5.8-1 2.3-1.5 3.8-1.5.1.5.2 1 .2 1.5 0 3-1.6 5.5-5 7z" fill="#fff" />
        </svg>
        <span><span className="block whitespace-nowrap text-base font-extrabold leading-none tracking-tight text-gray-900 sm:text-[22px]">NutriGuard <span className="text-green-700">AI</span></span>
          <span className="mt-1 block whitespace-nowrap text-[9px] font-medium leading-tight text-gray-600 sm:text-[11px]">Smarter Choices, Better Health</span></span>
      </Link>
      <nav aria-label="Main navigation" className="col-span-2 col-start-1 row-start-2 flex min-w-0 flex-wrap justify-between border-t border-gray-100 md:col-span-1 md:col-start-2 md:row-start-1 md:justify-center md:gap-x-3 md:border-0 lg:gap-x-7">
        {links.map(([label,path])=><NavLink key={path} end={path==='/'} to={path} className={({isActive})=>'relative inline-flex min-h-11 items-center px-1 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-green-800 md:min-h-[72px] '+(isActive?'text-green-800 after:absolute after:bottom-0 after:inset-x-1 after:h-0.5 after:bg-green-600':'text-gray-700 hover:text-green-800')}>{label}</NavLink>)}
      </nav>
      <a href={phaseOneScanUrl} target="_blank" rel="noopener noreferrer" title="Opens Phase I in a new tab" className="col-start-2 row-start-1 inline-flex min-h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-linear-to-r from-green-700 to-green-800 px-2.5 text-xs font-bold text-white shadow-sm hover:from-green-800 hover:to-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800 sm:px-4 sm:text-sm md:col-start-3">
        <ScanLine size={16} aria-hidden="true"/> <span>Scan a product</span>
      </a>
    </div>
  </header>;
}
