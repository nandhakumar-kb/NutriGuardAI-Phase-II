import { projectTitle } from '@/project';
import { useState, useMemo } from 'react';
import { SearchBar, ProductCard } from './components';
import { LayoutGrid } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import productsData from '@/data/products.json';
import { FoodNavigation } from '@/features/produce/FoodNavigation';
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
    <div className="min-h-screen bg-emerald-50/35 pb-14">
      <Helmet><title>{('Packaged food catalogue') + ' | ' + projectTitle}</title></Helmet>
      <div className="border-b border-emerald-100 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-10">
          <FoodNavigation />
          <p className="text-xs font-extrabold uppercase tracking-[.18em] text-emerald-800">Farmeasy · Phase II</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-emerald-950 sm:text-5xl">Packaged food catalogue</h1>
          <p className="mb-5 mt-3 max-w-2xl leading-relaxed text-slate-700">Search the reference catalogue. For a product in your hand, <Link to="/label-compare" className="font-semibold text-rose-800 underline underline-offset-4">check its current label</Link>, since ingredients can change.</p>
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
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
        <p role="status" className="mb-4 text-sm font-semibold text-emerald-950">{sortedProducts.length} of {productsData.length} products</p>
        {sortedProducts.length === 0 ? (
          <section className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
            <h2 className="font-semibold text-gray-900">No products match your search</h2>
            <button type="button" onClick={() => { setSearchQuery(''); setActiveCategory('All'); }} className="mt-3 min-h-11 rounded-lg px-4 font-semibold text-emerald-800 underline focus-visible:outline-2">
              Clear search and filters
            </button>
          </section>
        ) : (
          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 mb-12">
            {sortedProducts.map(product => (
              <ProductCard key={product.id} {...product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
