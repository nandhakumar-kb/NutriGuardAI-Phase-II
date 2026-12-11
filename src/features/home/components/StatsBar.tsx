import { Package, BarChart2, Users, Shield } from 'lucide-react';
import products from '@/data/products.json';

export function StatsBar() {
  const stats = [
    {
      icon: <Package className="size-5 sm:size-7 text-green-500" strokeWidth={1.5} />,
      iconBg: 'bg-green-50',
      value: String(products.length),
      label: 'Products',
      sublabel: 'In the catalogue'
    },
    {
      icon: <BarChart2 className="size-5 sm:size-7 text-purple-500" strokeWidth={1.5} />,
      iconBg: 'bg-purple-50',
      value: '4',
      label: 'Score pillars',
      sublabel: 'Explained'
    },
    {
      icon: <Users className="size-5 sm:size-7 text-blue-500" strokeWidth={1.5} />,
      iconBg: 'bg-blue-50',
      value: '4',
      label: 'Age Groups',
      sublabel: 'Covered'
    },
    {
      icon: <Shield className="size-5 sm:size-7 text-orange-500" strokeWidth={1.5} />,
      iconBg: 'bg-orange-50',
      value: 'Review',
      label: 'Label values',
      sublabel: 'Before scoring'
    },
    {
      icon: (
        <svg viewBox="0 0 24 24" className="size-5 sm:size-7 text-pink-500" fill="currentColor">
          {/* Simple Map Marker as approximation for map shape */}
          <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
        </svg>
      ),
      iconBg: 'bg-pink-50',
      value: 'Made for',
      label: 'India',
      sublabel: 'Indian Diet & Guidelines',
      isTextHeavy: true
    }
  ];

  return (
    <div className="relative -mt-10 z-30 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="bg-white rounded-4xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.1)] border border-gray-100 px-3 py-5 sm:p-8 sm:py-10">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-5 lg:gap-6">
          {stats.map((stat, idx) => (
            <div key={idx} className={`flex min-w-0 items-center gap-2 sm:gap-3`}>
              <div className={`size-9 sm:size-12 lg:size-14 rounded-full flex items-center justify-center shrink-0 ${stat.iconBg}`}>
                {stat.icon}
              </div>
              <div>
                <p className="text-base sm:text-xl font-bold text-gray-900 leading-none mb-1">{stat.value}</p>
                <p className="text-[13px] font-semibold text-gray-800 leading-tight">{stat.label}</p>
                <p className="text-[11px] text-gray-500 leading-tight mt-0.5">{stat.sublabel}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

