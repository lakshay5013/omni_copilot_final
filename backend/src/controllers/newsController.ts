import { Request, Response } from "express";
import { fetchNews } from "../services/newsService";

export async function getNews(req: Request, res: Response): Promise<void> {
  try {
    const category = typeof req.query.category === "string" ? req.query.category : "general";
    const limit = typeof req.query.limit === "string" ? Number(req.query.limit) : 5;

    const news = await fetchNews(category, limit);
    res.json({ success: true, data: news });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch news"
    });
  }
}
