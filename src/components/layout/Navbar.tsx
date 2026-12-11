import { Link, NavLink } from 'react-router-dom';
import { Leaf, ArrowRight } from 'lucide-react';

const links = [
  ['Home','/'], ['Foods','/produce'], ['Plan','/weekly-shop'],
  ['Scan','/scan'], ['Log','/food-log'], ['Ask','/assistant'],
];
export function Navbar() {
  return <header className="border-b border-emerald-950/10 bg-white">
    <div className="mx-auto grid max-w-[1260px] grid-cols-[1fr_auto] items-center px-4 py-2.5 sm:px-8 md:grid-cols-[auto_1fr_auto]">
      <Link to="/" aria-label="NutriGuard AI home" className="flex min-h-11 items-center gap-2 font-heading font-extrabold tracking-tight text-slate-950 sm:text-lg">
        <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-emerald-600 to-green-900 text-white"><Leaf size={17} aria-hidden="true"/></span>
        <span>NutriGuard<span className="ml-1 text-emerald-800">AI</span><small className="block text-[9px] tracking-widest text-slate-600">PHASE II</small></span>
      </Link>
      <nav aria-label="Main navigation" className="col-span-2 row-start-2 flex flex-wrap justify-between gap-x-1 border-t border-emerald-950/5 md:col-span-1 md:row-start-1 md:justify-center md:gap-x-3 md:border-0">
        {links.map(([label,path])=><NavLink key={path} end={path==='/'} to={path} className={({isActive})=>'inline-flex min-h-11 items-center px-1.5 text-sm font-semibold md:px-2 '+(isActive?'text-emerald-800 underline underline-offset-[7px]':'text-slate-700 hover:text-emerald-800')}>{label}</NavLink>)}
      </nav>
      <Link to="/weekly-shop" className="col-start-2 row-start-1 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-700 to-green-900 px-3 text-xs font-bold text-white sm:px-4 sm:text-sm md:col-start-3">Plan my week <ArrowRight size={14} aria-hidden="true"/></Link>
    </div>
  </header>;
}
