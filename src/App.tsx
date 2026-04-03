import React, { useState, useEffect, useMemo } from 'react';
import { 
  Globe, 
  Search, 
  Menu, 
  X, 
  TrendingUp, 
  Clock, 
  ChevronRight, 
  ChevronLeft,
  LayoutGrid,
  List,
  RefreshCw,
  Languages,
  Moon,
  Sun,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Type } from "@google/genai";
import { cn, formatDate } from './lib/utils';
import { CATEGORIES, RSS_SOURCES, type Language, type NewsItem } from './types';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

const TRANSLATIONS = {
  en: {
    title: 'WJ News',
    subtitle: 'Global Perspectives, Real-Time Updates',
    search: 'Search news...',
    latest: 'Latest News',
    trending: 'Trending',
    categories: 'Categories',
    refresh: 'Refresh',
    noResults: 'No news found.',
    all: 'All Categories',
    darkMode: 'Dark Mode',
    lightMode: 'Light Mode',
    aiCategorizing: 'AI Categorizing...',
    smartCategorized: 'Smart Categorized'
  },
  ar: {
    title: 'WJ أخبار',
    subtitle: 'آفاق عالمية، تحديثات فورية',
    search: 'بحث في الأخبار...',
    latest: 'آخر الأخبار',
    trending: 'الأكثر تداولاً',
    categories: 'التصنيفات',
    refresh: 'تحديث',
    noResults: 'لا توجد أخبار.',
    all: 'كل التصنيفات',
    darkMode: 'الوضع الليلي',
    lightMode: 'الوضع النهاري',
    aiCategorizing: 'تصنيف ذكي...',
    smartCategorized: 'مصنف ذكياً'
  },
  fa: {
    title: 'WJ خبر',
    subtitle: 'دیدگاه‌های جهانی، به‌روزرسانی‌های لحظه‌ای',
    search: 'جستجوی اخبار...',
    latest: 'آخرین اخبار',
    trending: 'داغ‌ترین‌ها',
    categories: 'دسته‌بندی‌ها',
    refresh: 'به‌روزرسانی',
    noResults: 'خبری یافت نشد.',
    all: 'همه دسته‌بندی‌ها',
    darkMode: 'حالت شب',
    lightMode: 'حالت روز',
    aiCategorizing: 'دسته‌بندی هوشمند...',
    smartCategorized: 'دسته‌بندی شده هوشمند'
  },
  fr: {
    title: 'WJ News',
    subtitle: 'Perspectives mondiales, mises à jour en temps réel',
    search: 'Rechercher...',
    latest: 'Dernières Nouvelles',
    trending: 'Tendance',
    categories: 'Catégories',
    refresh: 'Actualiser',
    noResults: 'Aucune nouvelle trouvée.',
    all: 'Toutes les catégories',
    darkMode: 'Mode Sombre',
    lightMode: 'Mode Clair',
    aiCategorizing: 'Catégorisation IA...',
    smartCategorized: 'Catégorisé par IA'
  }
};

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [aiProcessing, setAiProcessing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('darkMode') === 'true';
    }
    return false;
  });

  const isRTL = lang === 'ar' || lang === 'fa';
  const t = TRANSLATIONS[lang];

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('darkMode', darkMode.toString());
  }, [darkMode]);

  const categorizeWithAI = async (items: NewsItem[]) => {
    if (!process.env.GEMINI_API_KEY || items.length === 0) return items;
    
    setAiProcessing(true);
    try {
      const batch = items.slice(0, 20); // Process top 20 for speed
      const prompt = `Categorize these news titles into one of these categories: ${CATEGORIES.map(c => c.id).join(', ')}. 
      Return ONLY a JSON array of category IDs in the same order as the input.
      Titles: ${batch.map(i => i.title).join(' | ')}`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        }
      });

      const categories = JSON.parse(response.text);
      return items.map((item, idx) => ({
        ...item,
        category: categories[idx] || item.category
      }));
    } catch (error) {
      console.error("AI Categorization failed:", error);
      return items;
    } finally {
      setAiProcessing(false);
    }
  };

  const fetchNews = async () => {
    setLoading(true);
    try {
      const sources = RSS_SOURCES[lang];
      const allNews: NewsItem[] = [];

      await Promise.all(sources.map(async (source) => {
        try {
          const response = await fetch(`/api/news/rss?url=${encodeURIComponent(source.url)}`);
          const data = await response.json();
          
          if (data.items) {
            const items = data.items.map((item: any) => ({
              id: item.guid || item.link,
              title: item.title,
              link: item.link,
              pubDate: item.pubDate || item.isoDate,
              contentSnippet: item.contentSnippet,
              thumbnail: item.enclosure?.url || (item.content?.match(/src="([^"]+)"/)?.[1]) || `https://picsum.photos/seed/${item.title.length}/800/450`,
              source: source.name,
              category: source.category,
              language: lang
            }));
            allNews.push(...items);
          }
        } catch (err) {
          console.error(`Failed to fetch ${source.name}:`, err);
        }
      }));

      // Fetch from NYT for English
      if (lang === 'en') {
        try {
          const nytResponse = await fetch('/api/news/nyt');
          const nytData = await nytResponse.json();
          if (nytData.results) {
            const nytItems = nytData.results.map((item: any) => ({
              id: item.url,
              title: item.title,
              link: item.url,
              pubDate: item.published_date,
              contentSnippet: item.abstract,
              thumbnail: item.multimedia?.[0]?.url || `https://picsum.photos/seed/${item.title.length}/800/450`,
              source: 'New York Times',
              category: 'world',
              language: 'en'
            }));
            allNews.push(...nytItems);
          }
        } catch (err) {
          console.error('Failed to fetch NYT:', err);
        }
      }

      // Sort by date
      allNews.sort((a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime());
      
      const categorizedNews = await categorizeWithAI(allNews);
      setNews(categorizedNews);
    } catch (error) {
      console.error('Error fetching news:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNews();
    const interval = setInterval(fetchNews, 300000); // 5 mins
    return () => clearInterval(interval);
  }, [lang]);

  const filteredNews = useMemo(() => {
    return news.filter(item => {
      const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           item.contentSnippet?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [news, searchQuery, selectedCategory]);

  return (
    <div className={cn(
      "min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans transition-all duration-300",
      isRTL ? "rtl" : "ltr"
    )} dir={isRTL ? "rtl" : "ltr"}>
      
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg lg:hidden"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200 dark:shadow-indigo-900/20">
                <Globe className="w-6 h-6" />
              </div>
              <h1 className="text-xl font-bold tracking-tight text-indigo-900 dark:text-indigo-400 hidden sm:block">
                {t.title}
              </h1>
            </div>
          </div>

          <div className="flex-1 max-w-xl relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
            <input
              type="text"
              placeholder={t.search}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-100 dark:bg-slate-800 border-transparent focus:bg-white dark:focus:bg-slate-900 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 rounded-xl transition-all outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-400"
              title={darkMode ? t.lightMode : t.darkMode}
            >
              {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <div className="hidden md:flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
              {(['en', 'ar', 'fa', 'fr'] as Language[]).map((l) => (
                <button
                  key={l}
                  onClick={() => setLang(l)}
                  className={cn(
                    "px-3 py-1 rounded-md text-sm font-medium transition-all",
                    lang === l ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm" : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                  )}
                >
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
            <button 
              onClick={fetchNews}
              disabled={loading}
              className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-400 disabled:opacity-50"
            >
              <RefreshCw className={cn("w-5 h-5", loading && "animate-spin")} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 flex gap-8">
        {/* Sidebar Desktop */}
        <aside className="hidden lg:block w-64 shrink-0 space-y-8">
          <section>
            <h3 className="text-sm font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-4 px-2">
              {t.categories}
            </h3>
            <div className="space-y-1">
              <button
                onClick={() => setSelectedCategory('all')}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all",
                  selectedCategory === 'all' ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-400" : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                <LayoutGrid className="w-4 h-4" />
                {t.all}
              </button>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all",
                    selectedCategory === cat.id ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-400" : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  )}
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                  {cat.label[lang]}
                </button>
              ))}
            </div>
          </section>

          <section className="bg-indigo-900 dark:bg-indigo-950 rounded-2xl p-6 text-white overflow-hidden relative">
            <div className="relative z-10">
              <h4 className="font-bold mb-2">WJ Premium</h4>
              <p className="text-indigo-200 text-sm mb-4">Get ad-free news and exclusive deep dives.</p>
              <button className="w-full bg-white text-indigo-900 py-2 rounded-xl font-bold text-sm hover:bg-indigo-50 transition-colors">
                Upgrade Now
              </button>
            </div>
            <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-indigo-500/20 rounded-full blur-2xl" />
          </section>
        </aside>

        {/* Content Area */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-slate-100">{t.latest}</h2>
                <p className="text-slate-500 dark:text-slate-400 mt-1">{t.subtitle}</p>
              </div>
              {aiProcessing && (
                <div className="flex items-center gap-2 px-3 py-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-full text-xs font-bold animate-pulse">
                  <Sparkles className="w-3 h-3" />
                  {t.aiCategorizing}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <button 
                onClick={() => setViewMode('grid')}
                className={cn("p-2 rounded-lg transition-all", viewMode === 'grid' ? "bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400" : "text-slate-400")}
              >
                <LayoutGrid className="w-5 h-5" />
              </button>
              <button 
                onClick={() => setViewMode('list')}
                className={cn("p-2 rounded-lg transition-all", viewMode === 'list' ? "bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400" : "text-slate-400")}
              >
                <List className="w-5 h-5" />
              </button>
            </div>
          </div>

          {loading && news.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="bg-white dark:bg-slate-900 rounded-2xl p-4 space-y-4 animate-pulse border border-slate-200 dark:border-slate-800">
                  <div className="aspect-video bg-slate-200 dark:bg-slate-800 rounded-xl" />
                  <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-full" />
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : filteredNews.length > 0 ? (
            <div className={cn(
              "grid gap-6",
              viewMode === 'grid' ? "grid-cols-1 md:grid-cols-2 xl:grid-cols-3" : "grid-cols-1"
            )}>
              <AnimatePresence mode="popLayout">
                {filteredNews.map((item, idx) => (
                  <motion.article
                    layout
                    key={item.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: idx * 0.05 }}
                    className={cn(
                      "group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden hover:shadow-xl hover:shadow-indigo-500/5 hover:-translate-y-1 transition-all duration-300",
                      viewMode === 'list' && "flex flex-col md:flex-row gap-6"
                    )}
                  >
                    <a href={item.link} target="_blank" rel="noopener noreferrer" className={cn(
                      "block relative overflow-hidden",
                      viewMode === 'list' ? "w-full md:w-72 shrink-0" : "aspect-video"
                    )}>
                      <img 
                        src={item.thumbnail} 
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                      <div className="absolute top-3 left-3 flex gap-2">
                        <span className="px-2 py-1 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm text-indigo-600 dark:text-indigo-400 text-[10px] font-bold uppercase tracking-wider rounded-md shadow-sm">
                          {item.source}
                        </span>
                      </div>
                    </a>
                    <div className="p-5 flex flex-col flex-1">
                      <div className="flex items-center gap-2 text-slate-400 dark:text-slate-500 text-xs mb-3">
                        <Clock className="w-3 h-3" />
                        <span>{formatDate(item.pubDate, lang)}</span>
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 leading-tight group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors mb-3 line-clamp-2">
                        <a href={item.link} target="_blank" rel="noopener noreferrer">
                          {item.title}
                        </a>
                      </h3>
                      <p className="text-slate-500 dark:text-slate-400 text-sm line-clamp-3 mb-4 flex-1">
                        {item.contentSnippet}
                      </p>
                      <div className="flex items-center justify-between mt-auto pt-4 border-t border-slate-100 dark:border-slate-800">
                        <span className="text-xs font-medium text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800 px-2 py-1 rounded">
                          {item.category.toUpperCase()}
                        </span>
                        <a 
                          href={item.link} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-indigo-600 dark:text-indigo-400 text-sm font-bold flex items-center gap-1 hover:gap-2 transition-all"
                        >
                          Read More
                          {isRTL ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                        </a>
                      </div>
                    </div>
                  </motion.article>
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <div className="text-center py-20 bg-white dark:bg-slate-900 rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800">
              <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
                <Search className="w-8 h-8 text-slate-300 dark:text-slate-700" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">{t.noResults}</h3>
              <p className="text-slate-500 dark:text-slate-400 mt-2">Try adjusting your search or category filters.</p>
            </div>
          )}
        </div>
      </main>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[60]"
            />
            <motion.aside
              initial={{ x: isRTL ? '100%' : '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: isRTL ? '100%' : '-100%' }}
              className={cn(
                "fixed top-0 bottom-0 w-80 bg-white dark:bg-slate-900 z-[70] p-6 shadow-2xl",
                isRTL ? "right-0" : "left-0"
              )}
            >
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-2">
                  <Globe className="w-6 h-6 text-indigo-600" />
                  <span className="font-bold text-xl dark:text-white">{t.title}</span>
                </div>
                <button onClick={() => setIsSidebarOpen(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg">
                  <X className="w-6 h-6 dark:text-white" />
                </button>
              </div>

              <div className="space-y-8">
                <section>
                  <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-4">
                    {t.categories}
                  </h3>
                  <div className="grid grid-cols-1 gap-2">
                    <button
                      onClick={() => { setSelectedCategory('all'); setIsSidebarOpen(false); }}
                      className={cn(
                        "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all",
                        selectedCategory === 'all' ? "bg-indigo-600 text-white shadow-lg shadow-indigo-200" : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                      )}
                    >
                      <LayoutGrid className="w-5 h-5" />
                      {t.all}
                    </button>
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => { setSelectedCategory(cat.id); setIsSidebarOpen(false); }}
                        className={cn(
                          "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all",
                          selectedCategory === cat.id ? "bg-indigo-600 text-white shadow-lg shadow-indigo-200" : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                        )}
                      >
                        <TrendingUp className="w-5 h-5" />
                        {cat.label[lang]}
                      </button>
                    ))}
                  </div>
                </section>

                <section>
                  <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-4">
                    {t.categories}
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {(['en', 'ar', 'fa', 'fr'] as Language[]).map((l) => (
                      <button
                        key={l}
                        onClick={() => { setLang(l); setIsSidebarOpen(false); }}
                        className={cn(
                          "px-4 py-3 rounded-xl text-sm font-bold border-2 transition-all",
                          lang === l ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400" : "border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400"
                        )}
                      >
                        {l === 'en' ? 'English' : l === 'ar' ? 'العربية' : l === 'fa' ? 'فارسی' : 'Français'}
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 py-12 mt-20">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-6">
            <Globe className="w-6 h-6 text-indigo-600" />
            <span className="font-bold text-xl text-indigo-900 dark:text-indigo-400">{t.title}</span>
          </div>
          <p className="text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-8">
            Your global source for real-time news across multiple languages and perspectives.
          </p>
          <div className="flex justify-center gap-6 text-slate-400 dark:text-slate-500 mb-8">
            <a href="#" className="hover:text-indigo-600 transition-colors">About</a>
            <a href="#" className="hover:text-indigo-600 transition-colors">Privacy</a>
            <a href="#" className="hover:text-indigo-600 transition-colors">Terms</a>
            <a href="#" className="hover:text-indigo-600 transition-colors">Contact</a>
          </div>
          <div className="text-slate-400 dark:text-slate-600 text-xs">
            © {new Date().getFullYear()} WJ News. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
