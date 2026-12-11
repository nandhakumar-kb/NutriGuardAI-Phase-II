import { Apple, ArrowRight, BookOpen, CalendarDays, ClipboardList, MessageCircle, Package, ScanLine, ShieldCheck } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import './phaseTwo.css';

const actions = [
  { to:'/products', icon:Package, title:'Packaged foods', description:'Browse products and scores' },
  { to:'/produce', icon:Apple, title:'Fruits & vegetables', description:'Compare equal portions' },
  { to:'/food-log', icon:ClipboardList, title:'Food log', description:'Track what you ate' },
  { to:'/assistant', icon:MessageCircle, title:'Ask Chef Leaf', description:'Get help with food choices' },
];
const meals = [
  { title:'Idli & sambar', kind:'Breakfast idea', image:'idli' },
  { title:'Rice, dal & greens', kind:'Lunch idea', image:'meal' },
  { title:'Fresh guava', kind:'Snack idea', image:'guava' },
];

export function Landing() {
  return <div className="phase-home bg-white">
    <Helmet>
      <title>NutriGuardAI | Scan smarter. Plan better.</title>
      <meta name="description" content="Check and compare food labels, understand product scores, then plan meals and groceries around what you have and what you can spend." />
      <meta name="nutriguard-release" content="phase-ii-metallic-home-v4" />
    </Helmet>
    <div className="mx-auto max-w-[1260px] px-4 pb-12 sm:px-8">
      <section className="phase-hero" aria-labelledby="home-title">
        <div className="phase-copy">
          <p className="phase-kicker">NutriGuard AI · Phase II</p>
          <h1 id="home-title">Scan smarter.<br /><span>Plan better.</span></h1>
          <p className="phase-intro">Know what’s in your food. Plan meals around what you have and what you can spend.</p>
          <div className="flex flex-wrap gap-2.5">
            <Link className="phase-cta" to="/scan"><ScanLine size={17} aria-hidden="true" /> Check a label</Link>
            <Link className="phase-secondary" to="/weekly-shop"><CalendarDays size={17} aria-hidden="true" /> Plan my week <ArrowRight size={15} aria-hidden="true" /></Link>
          </div>
        </div>
        <div className="phase-art" role="img" aria-label="A meal beside an illustration of label review and a fictional ₹919 grocery basket">
          <img className="phase-bowl" src="/phase-ii/meal.jpg" width="512" height="512" alt="" fetchPriority="high" />
          <div className="phase-phone phase-phone-combined" aria-hidden="true">
            <i /><small>NUTRIGUARD AI</small>
            <div className="phase-preview phase-preview-label"><ScanLine size={14} /><span><b>Check a label</b><em>Nutrition & ingredients</em></span></div>
            <div className="phase-preview phase-preview-plan"><CalendarDays size={14} /><span><b>Plan my week</b><em>Meals & pantry</em></span></div>
            <div className="phase-cost"><span>Sample basket</span><b>₹919</b></div>
            <p>₹31 under budget</p>
          </div>
          <span className="phase-note phase-note-a" aria-hidden="true"><ShieldCheck size={14} /> Check before scoring</span>
          <span className="phase-note phase-note-b" aria-hidden="true">₹950 sample budget</span>
        </div>
      </section>

      <nav className="phase-quick" aria-label="Quick actions">
        {actions.map(({to,icon:Icon,title,description})=><Link key={to} to={to}><span className="phase-icon"><Icon size={19} aria-hidden="true" /></span><span><strong>{title}</strong><small>{description}</small></span></Link>)}
      </nav>

      <section className="phase-paths" aria-label="What you can do with NutriGuard">
        <article className="phase-path phase-path-label">
          <span className="phase-path-icon"><ShieldCheck size={22} aria-hidden="true" /></span>
          <div><h2>Understand the package</h2><p>Check the label, compare equal portions, and see what goes into an age-aware score.</p>
            <Link to="/demo">Try the label demo <ArrowRight size={15} aria-hidden="true" /></Link></div>
        </article>
        <article className="phase-path phase-path-plan">
          <span className="phase-path-icon"><CalendarDays size={22} aria-hidden="true" /></span>
          <div><h2>Plan meals and groceries</h2><p>Choose meals, use what’s in your pantry, and compare what your list would cost.</p>
            <Link to="/weekly-shop#shop-buy">Open shopping list <ArrowRight size={15} aria-hidden="true" /></Link></div>
        </article>
      </section>

      <section className="mt-8" aria-labelledby="meal-ideas">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 id="meal-ideas" className="font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">Meal ideas</h2><Link to="/weekly-shop" className="phase-secondary">View weekly plan</Link></div>
        <div className="grid gap-4 sm:grid-cols-3">{meals.map(m=><Link to="/weekly-shop" className="phase-meal" key={m.title}><img src={'/phase-ii/'+m.image+'.jpg'} width="512" height="512" alt="" loading="lazy"/><div><small>{m.kind}</small><h3>{m.title}</h3></div></Link>)}</div>
      </section>
      <section className="phase-chef-home" aria-labelledby="home-chef">
        <img src="/phase-ii/chef/ready.webp" width="88" height="88" alt="" loading="lazy" />
        <div><h2 id="home-chef">Need help deciding?</h2><p>Ask Chef Leaf about a label, a food, or your weekly shop.</p></div>
        <Link className="phase-secondary" to="/assistant">Ask Chef Leaf <ArrowRight size={15} aria-hidden="true" /></Link>
      </section>
      <Link className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-emerald-900 underline-offset-4 hover:underline" to="/how-it-works"><BookOpen size={17} aria-hidden="true" /> How scoring works and where the data comes from</Link>
    </div>
  </div>;
}
