export type Language = 'ar' | 'en' | 'fa' | 'fr';

export interface NewsItem {
  id: string;
  title: string;
  link: string;
  pubDate: string;
  contentSnippet?: string;
  thumbnail?: string;
  source: string;
  category: string;
  language: Language;
}

export interface Category {
  id: string;
  label: {
    ar: string;
    en: string;
    fa: string;
    fr: string;
  };
}

export const CATEGORIES: Category[] = [
  { id: 'world', label: { ar: 'عالمي', en: 'World', fa: 'جهان', fr: 'Monde' } },
  { id: 'technology', label: { ar: 'تكنولوجيا', en: 'Tech', fa: 'تکنولوژی', fr: 'Tech' } },
  { id: 'business', label: { ar: 'أعمال', en: 'Business', fa: 'تجارت', fr: 'Affaires' } },
  { id: 'sports', label: { ar: 'رياضة', en: 'Sports', fa: 'ورزش', fr: 'Sports' } },
  { id: 'science', label: { ar: 'علوم', en: 'Science', fa: 'علم', fr: 'Science' } },
];

export const RSS_SOURCES: Record<Language, { name: string; url: string; category: string }[]> = {
  ar: [
    { name: 'الجزيرة', url: 'https://www.aljazeera.net/aljazeerarss/a7c186be-1baa-4bd4-9d80-a84db0143099/ad270709-4f26-4f10-bc35-0999086ffaa0', category: 'world' },
    { name: 'العربية', url: 'https://www.alarabiya.net/.mrss/ar.xml', category: 'world' },
    { name: 'BBC Arabic', url: 'http://feeds.bbci.co.uk/arabic/rss.xml', category: 'world' },
    { name: 'الميادين', url: 'https://www.almayadeen.net/rss', category: 'world' },
    { name: 'سكاي نيوز عربية', url: 'https://www.skynewsarabia.com/rss/v1/middle-east.xml', category: 'world' },
    { name: 'روسيا اليوم', url: 'https://arabic.rt.com/rss/', category: 'world' },
    { name: 'الشرق الأوسط', url: 'https://aawsat.com/feed', category: 'world' },
    { name: 'فرانس 24', url: 'https://www.france24.com/ar/rss', category: 'world' },
  ],
  en: [
    { name: 'BBC News', url: 'http://feeds.bbci.co.uk/news/rss.xml', category: 'world' },
    { name: 'Reuters', url: 'http://feeds.reuters.com/reuters/topNews', category: 'world' },
    { name: 'CNN', url: 'http://rss.cnn.com/rss/edition.rss', category: 'world' },
    { name: 'Al Jazeera English', url: 'https://www.aljazeera.com/xml/rss/all.xml', category: 'world' },
    { name: 'The Associated Press', url: 'https://news.google.com/rss/search?q=when:24h+allinurl:apnews.com&hl=en-US&gl=US&ceid=US:en', category: 'world' },
    { name: 'TechCrunch', url: 'https://techcrunch.com/feed/', category: 'technology' },
  ],
  fa: [
    { name: 'BBC Persian', url: 'http://feeds.bbci.co.uk/persian/rss.xml', category: 'world' },
    { name: 'Euronews Persian', url: 'https://per.euronews.com/rss?level=vertical&name=news', category: 'world' },
    { name: 'رادیو فردا', url: 'https://www.radiofarda.com/api/zrqiteu_8m', category: 'world' },
    { name: 'ایران اینترنشنال', url: 'https://www.iranintl.com/rss/all', category: 'world' },
  ],
  fr: [
    { name: 'Le Monde', url: 'https://www.lemonde.fr/rss/une.xml', category: 'world' },
    { name: 'France 24', url: 'https://www.france24.com/fr/rss', category: 'world' },
    { name: 'Le Figaro', url: 'https://www.lefigaro.fr/rss/figaro_actualites.xml', category: 'world' },
    { name: 'Libération', url: 'https://www.liberation.fr/arc/outboundfeeds/rss-all/', category: 'world' },
  ],
};
