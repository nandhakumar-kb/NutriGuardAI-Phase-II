import { Link } from 'react-router-dom';
import { ArrowRight, Sprout, CookingPot } from 'lucide-react';
import { Helmet } from 'react-helmet-async';

const roles = [
  {
    name: 'Hostel manager',
    action: 'Plan meals',
    to: '/workspace',
    icon: CookingPot,
    image: 'meal',
    text: 'Compare menus, calculate crop needs and check deliveries before cooking.',
  },
  {
    name: 'Farmer',
    action: 'View demand',
    to: '/workspace?stage=market',
    icon: Sprout,
    image: 'tomato',
    text: 'Check what the kitchen needs, list a crop and follow a quote through delivery.',
  },
];

export function Landing() {
  return (
    <section className="flex-1 bg-gradient-to-br from-emerald-50 via-stone-50 to-rose-50 px-4 py-8 sm:py-14">
      <Helmet>
        <title>Farm to hostel | NutriGuard AI</title>
      </Helmet>
      <div className="mx-auto max-w-4xl text-emerald-950">
        <p className="font-bold uppercase tracking-widest text-xs text-emerald-800">
          Phase II · Farm to hostel
        </p>
        <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">
          Choose your role
        </h1>
        <p className="mt-3 text-slate-700">
          Explore a sample service or save records on this device. No orders or
          payments are sent.
        </p>
        <div className="mt-7 grid gap-5 sm:grid-cols-2">
          {roles.map(({ name, action, to, icon: Icon, image, text }, i) => (
            <Link
              key={to}
              to={to}
              className="group flex flex-col overflow-hidden rounded-3xl border border-black/10 bg-white shadow-sm transition-shadow hover:shadow-lg focus-visible:outline-4 focus-visible:outline-emerald-700"
            >
              <img
                className="h-32 w-full object-cover sm:h-48"
                src={'/phase-ii/' + image + '.jpg'}
                alt=""
              />
              <div className="flex flex-1 flex-col p-5 sm:p-7">
                <h2
                  className={
                    'flex items-center gap-2 text-2xl font-bold ' +
                    (i ? 'text-rose-900' : 'text-emerald-900')
                  }
                >
                  <Icon aria-hidden="true" />
                  {name}
                </h2>
                <p className="my-3 flex-1 text-slate-700">{text}</p>
                <span
                  className={
                    'mt-2 flex justify-between rounded-xl px-4 py-3 font-bold text-white ' +
                    (i ? 'bg-rose-800' : 'bg-emerald-800')
                  }
                >
                  {action}
                  <ArrowRight aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
        <Link
          className="mt-6 inline-block font-bold underline underline-offset-4"
          to="/workspace?tool=kpr&view=scores"
        >
          Compare the KPRIET example menus →
        </Link>
      </div>
    </section>
  );
}
