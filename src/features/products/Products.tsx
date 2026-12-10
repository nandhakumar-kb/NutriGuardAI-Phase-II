import { useState, useMemo } from 'react';
import { SearchBar, ProductCard } from './components';
import { Package, LayoutGrid, BarChart2, Shield } from 'lucide-react';
import productsData from '@/data/products.json';
import { calculateNutriGuardScore } from '@/utils';

export function Products() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOption, setSortOption] = useState('Alphabetical');
  // Use the same snapshot as the product detail page so every card can open.
  const processedProducts = useMemo(() => productsData.map(product => {
    const score = calculateNutriGuardScore(product);
    return { ...product, score: score.overall, grade: score.grade };
  }), []);
  const search = searchQuery.trim().toLowerCase();
  const sortedProducts = useMemo(() => processedProducts.filter(product => {
    if (activeCategory !== 'All' && product.category !== activeCategory) return false;
    const text = [product.name, product.brand, ...product.ingredients, ...product.additives];
    return text.some(value => String(value).toLowerCase().includes(search));
  }).sort((first, second) => {
    if (sortOption === 'Highest Score') return second.score - first.score;
    if (sortOption === 'Lowest Score') return first.score - second.score;
    return first.name.localeCompare(second.name);
  }), [activeCategory, processedProducts, search, sortOption]);

  const uniqueCategories = Array.from(new Set(productsData.map(p => p.category))).filter(Boolean);

  const categoryIcons: Record<string, any> = {
    'Biscuits': '🍪',
    'Chips': '🥔',
    'Drinks': '🧋',
    'Chocolates': '🍫',
    'Ice Cream': '🍦',
  };

  const categories = [
    { name: 'All', icon: <LayoutGrid className="w-4 h-4" /> },
    ...uniqueCategories.map(cat => ({
      name: cat,
      icon: categoryIcons[cat] || '📦'
    }))
  ];

  return (
    <div className="bg-[#fcfcfc] min-h-screen pb-24">

      {/* Header section */}
      <div className="bg-white border-b border-gray-100">
        <div className="mx-auto max-w-360 px-4 sm:px-6 lg:px-8 py-8">

          {/* Top Row: Title & Stats */}
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8 lg:gap-6 mb-8">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-[32px] font-bold text-gray-900 leading-tight">All Products</h1>
                <span className="bg-green-50 text-green-700 text-xs font-bold px-3 py-1.5 rounded-full border border-green-100">{productsData.length} Products</span>
              </div>
              <p className="text-[15px] text-gray-600">Explore and analyze packaged foods with age-aware NutriGuard scores.</p>
            </div>

            <div className="flex items-center gap-3 w-full lg:w-auto overflow-x-auto pb-2 lg:pb-0 hide-scrollbar">
              <div className="flex items-center gap-3 bg-white px-5 py-3 rounded-2xl border border-gray-100 shadow-sm shrink-0">
                <div className="p-2.5 bg-green-50 text-green-600 rounded-xl"><Package className="w-6 h-6" strokeWidth={1.5} /></div>
                <div><p className="font-bold text-gray-900 text-[17px] leading-tight">{productsData.length}</p><p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">Products</p></div>
              </div>
              <div className="flex items-center gap-3 bg-white px-5 py-3 rounded-2xl border border-gray-100 shadow-sm shrink-0">
                <div className="p-2.5 bg-blue-50 text-blue-500 rounded-xl"><LayoutGrid className="w-6 h-6" strokeWidth={1.5} /></div>
                <div><p className="font-bold text-gray-900 text-[17px] leading-tight">{uniqueCategories.length}</p><p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">Categories</p></div>
              </div>
              <div className="flex items-center gap-3 bg-white px-5 py-3 rounded-2xl border border-gray-100 shadow-sm shrink-0">
                <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl"><BarChart2 className="w-6 h-6" strokeWidth={1.5} /></div>
                <div><p className="font-bold text-gray-900 text-[17px] leading-tight">100%</p><p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">Deterministic Scores</p></div>
              </div>
              <div className="flex items-center gap-3 bg-white px-5 py-3 rounded-2xl border border-gray-100 shadow-sm shrink-0">
                <div className="p-2.5 bg-orange-50 text-orange-500 rounded-xl"><Shield className="w-6 h-6" strokeWidth={1.5} /></div>
                <div><p className="font-bold text-gray-900 text-[17px] leading-tight">100%</p><p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">India Focused</p></div>
              </div>
            </div>
          </div>

          {/* Middle Row: Search & Filters */}
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between mb-8">
            <div className="w-full md:max-w-md relative">
              <SearchBar value={searchQuery} onChange={setSearchQuery} />
            </div>

            <div className="flex items-center gap-4 w-full md:w-auto overflow-x-auto hide-scrollbar">
              <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-4 py-2.5 shrink-0">
                <span className="text-sm font-medium text-gray-500">Sort:</span>
                <select
                  className="bg-transparent text-sm font-semibold text-gray-900 outline-none cursor-pointer"
                  aria-label="Sort products"
                  value={sortOption}
                  onChange={(e) => setSortOption(e.target.value)}
                >
                  <option>Alphabetical</option>
                  <option>Highest Score</option>
                  <option>Lowest Score</option>
                </select>
              </div>
            </div>
          </div>

          {/* Bottom Row: Category Chips*/}
          <div className="flex overflow-x-auto hide-scrollbar gap-3 pb-2">
            {categories.map(cat => (
              <button
                key={cat.name}
                aria-pressed={activeCategory === cat.name}
                onClick={() => setActiveCategory(cat.name)}
                className={`flex items-center gap-2 whitespace-nowrap px-5 py-2.5 rounded-full text-[14px] font-semibold transition-all shrink-0 ${activeCategory === cat.name
                  ? 'bg-primary text-white shadow-md shadow-green-500/20 border border-primary'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300'
                  }`}
              >
                <span className={activeCategory === cat.name ? 'text-white' : 'text-gray-600'}>{cat.icon}</span>
                {cat.name}
              </button>
            ))}

          </div>
        </div>
      </div>

      {/* Grid section */}
      <div className="mx-auto max-w-360 px-4 sm:px-6 lg:px-8 py-8">
        {sortedProducts.length === 0 ? (
          <section className="rounded-2xl border border-gray-200 bg-white p-8 text-center" role="status">
            <h2 className="font-semibold text-gray-900">No products match your search</h2>
            <button type="button" onClick={() => { setSearchQuery(''); setActiveCategory('All'); }} className="mt-3 min-h-11 rounded-lg px-4 font-semibold text-emerald-800 underline focus-visible:outline-2">
              Clear search and filters
            </button>
          </section>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6 mb-12">
            {sortedProducts.map(product => (
              <ProductCard key={product.id} {...product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
