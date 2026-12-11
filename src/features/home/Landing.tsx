import { Apple, ArrowRight, CalendarDays, Check, MessageCircle, ScanLine, ShoppingBasket } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import './phaseTwo.css';

const actions = [
  { to:'/produce', icon:Apple, title:'Produce scores', description:'Compare fruits & vegetables' },
  { to:'/weekly-shop', icon:CalendarDays, title:'Weekly plan', description:'Pick meals and preferences' },
  { to:'/weekly-shop#basket-prices', icon:ShoppingBasket, title:'Shopping list', description:'Buy what’s missing' },
  { to:'/assistant', icon:MessageCircle, title:'Food assistant', description:'Ask about a food or label' },
];
const meals = [
  { title:'Idli & sambar', kind:'Breakfast idea', image:'idli' },
  { title:'Rice, dal & greens', kind:'Lunch idea', image:'meal' },
  { title:'Fresh guava', kind:'Snack idea', image:'guava' },
];

export function Landing() {
  return <div className="phase-home bg-white">
    <Helmet>
      <title>NutriGuardAI Phase II | Plan smarter. Shop better.</title>
      <meta name="description" content="Plan meals, use your pantry, compare food labels and check your grocery budget." />
      <meta name="nutriguard-release" content="phase-ii-clean-design-v1" />
    </Helmet>
    <div className="mx-auto max-w-[1260px] px-4 pb-12 sm:px-8">
      <section className="phase-hero">
        <div className="phase-copy">
          <p className="phase-kicker">NutriGuard AI · Phase II</p>
          <h1>Plan smarter.<br /><span>Shop better.</span></h1>
          <p className="phase-intro">Pick meals. Use your pantry. Stay on budget.</p>
          <div className="flex flex-wrap gap-2.5">
            <Link className="phase-cta" to="/weekly-shop">Plan my week <ArrowRight aria-hidden="true" size={16} /></Link>
            <Link className="phase-secondary" to="/produce">Explore foods</Link>
          </div>
        </div>
        <div className="phase-art" aria-label="Meal photo and a fictional sample grocery budget" role="img">
          <img className="phase-bowl" src="/phase-ii/meal.jpg" width="512" height="512" alt="" fetchPriority="high" />
          <div className="phase-phone" aria-hidden="true">
            <i /><small>MY WEEK</small><strong>Shopping list</strong>
            <img src="/phase-ii/basket.jpg" width="512" height="512" alt="" />
            <div className="phase-cost"><span>Sample basket</span><b>₹919</b></div>
            <p>✓ ₹31 under budget</p>
          </div>
          <span className="phase-note phase-note-a" aria-hidden="true"><Check size={14} /> Use what’s at home</span>
          <span className="phase-note phase-note-b" aria-hidden="true">₹950 sample budget</span>
        </div>
      </section>
      <nav className="phase-quick" aria-label="Quick actions">
        {actions.map(({to,icon:Icon,title,description})=><Link key={to} to={to}><span className="phase-icon"><Icon size={19} aria-hidden="true" /></span><span><strong>{title}</strong><small>{description}</small></span></Link>)}
      </nav>
      <section className="mt-8" aria-labelledby="meal-ideas">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 id="meal-ideas" className="font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">Meal ideas</h2><Link to="/weekly-shop" className="phase-secondary">View plan</Link></div>
        <div className="grid gap-4 sm:grid-cols-3">{meals.map(m=><Link to="/weekly-shop" className="phase-meal" key={m.title}><img src={'/phase-ii/'+m.image+'.jpg'} width="512" height="512" alt="" loading="lazy"/><div><small>{m.kind}</small><h3>{m.title}</h3></div></Link>)}</div>
      </section>
      <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-semibold"><Link className="inline-flex min-h-11 items-center gap-2 text-emerald-900" to="/scan"><ScanLine size={17} aria-hidden="true"/>Check a label</Link><Link className="inline-flex min-h-11 items-center text-rose-800" to="/demo">Try the guided demo</Link></div>
    </div>
  </div>;
}
