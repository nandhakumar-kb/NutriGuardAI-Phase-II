import { NavLink } from 'react-router-dom';
import { Apple, CalendarDays, Leaf, MessageCircle, Package, ScanLine } from 'lucide-react';

const links = [
  { name: 'Weekly shop', short: 'Plan', path: '/weekly-shop', icon: CalendarDays },
  { name: 'Check a label', short: 'Check label', path: '/scan', icon: ScanLine },
  { name: 'Compare produce', short: 'Produce', path: '/produce', icon: Apple },
  { name: 'Products', short: 'Products', path: '/products', icon: Package },
  { name: 'Assistant', short: 'Assistant', path: '/assistant', icon: MessageCircle },
];

export function Navbar() {
  return (
    <header className="border-b border-emerald-100 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-y-2 px-4 py-3 sm:px-6 md:gap-5">
        <NavLink to="/" end aria-label="NutriGuard AI home" className="flex min-h-11 items-center gap-2.5 font-heading text-xl font-extrabold tracking-tight text-emerald-950 focus-visible:outline-2">
          <span className="grid size-10 place-items-center rounded-2xl bg-emerald-950 text-white"><Leaf className="size-5" aria-hidden="true" /></span>
          <span>NutriGuard<span className="ml-1 text-rose-700">AI</span></span>
        </NavLink>
        <nav aria-label="Main navigation" className="grid w-full grid-cols-5 gap-1 border-t border-slate-100 pt-2 md:flex md:w-auto md:border-0 md:pt-0">
          {links.map(({ name, short, path, icon: Icon }) => (
            <NavLink key={path} to={path} aria-label={name} className={({ isActive }) =>
              `flex min-h-11 min-w-0 items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-center text-[11px] font-semibold focus-visible:outline-2 sm:gap-2 sm:px-3 sm:text-sm ${isActive ? 'bg-emerald-950 text-white' : 'text-emerald-950 hover:bg-emerald-50'}`}>
              <Icon aria-hidden="true" className="size-4 shrink-0 max-[350px]:hidden" />
              <span className="md:hidden">{short}</span><span className="hidden md:inline">{name}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
