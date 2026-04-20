import axios from "axios";

interface NewsItem {
  title: string;
  description: string;
  source: string;
  publishedAt: string;
  url: string;
  imageUrl?: string;
}

const cache = new Map<string, { expiresAt: number; data: NewsItem[] }>();
const TTL_MS = 5 * 60 * 1000;

export async function fetchNews(category = "general", limit = 5): Promise<NewsItem[]> {
  const cacheKey = `${category}:${limit}`;
  const existing = cache.get(cacheKey);

  if (existing && existing.expiresAt > Date.now()) {
    return existing.data;
  }

  const apiKey = process.env.NEWS_API_KEY;
  if (!apiKey) {
    return [
      {
        title: "News API key missing",
        description: "Set NEWS_API_KEY in backend/.env to enable live headlines.",
        source: "System",
        publishedAt: new Date().toISOString(),
        url: "https://newsapi.org"
      }
    ];
  }

  const response = await axios.get("https://newsapi.org/v2/top-headlines", {
    params: {
      apiKey,
      category,
      country: "us",
      pageSize: limit
    }
  });

  const items: NewsItem[] = (response.data.articles || []).map((article: any) => ({
    title: article.title,
    description: article.description,
    source: article.source?.name || "Unknown",
    publishedAt: article.publishedAt,
    url: article.url,
    imageUrl: article.urlToImage
  }));

  cache.set(cacheKey, { expiresAt: Date.now() + TTL_MS, data: items });
  return items;
}
