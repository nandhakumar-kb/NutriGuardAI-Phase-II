import { NavLink } from 'react-router-dom';

export function FoodNavigation() {
  return <nav aria-label="Explore food options" className="mb-4 flex flex-wrap gap-2">
    {[['Fresh produce','/produce'],['Packaged foods','/products'],['Check and compare labels','/scan']].map(([label,path]) =>
      <NavLink key={path} to={path} className={({isActive}) => 'inline-flex min-h-11 items-center rounded-full border px-3 text-sm font-bold focus-visible:outline-2 focus-visible:outline-emerald-800 ' + (isActive ? 'border-emerald-900 bg-emerald-900 text-white' : 'border-emerald-200 bg-white text-emerald-950')}>{label}</NavLink>)}
  </nav>;
}
