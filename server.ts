import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import axios from "axios";
import Parser from "rss-parser";

const parser = new Parser();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/news/rss", async (req, res) => {
    const { url } = req.query;
    if (!url) return res.status(400).json({ error: "URL is required" });
    
    try {
      const feed = await parser.parseURL(url as string);
      res.json(feed);
    } catch (error) {
      console.error("RSS Error:", error);
      res.status(500).json({ error: "Failed to fetch RSS feed" });
    }
  });

  app.get("/api/news/guardian", async (req, res) => {
    const apiKey = process.env.GUARDIAN_API_KEY;
    const { q, section } = req.query;
    try {
      const response = await axios.get(`https://content.guardianapis.com/search`, {
        params: {
          "api-key": apiKey || "test",
          q,
          section,
          "show-fields": "thumbnail,trailText,byline",
        }
      });
      res.json(response.data);
    } catch (error) {
      res.status(500).json({ error: "Guardian API failed" });
    }
  });

  app.get("/api/news/nyt", async (req, res) => {
    const apiKey = process.env.NYT_API_KEY;
    const { section = "home" } = req.query;
    try {
      const response = await axios.get(`https://api.nytimes.com/svc/topstories/v2/${section}.json`, {
        params: {
          "api-key": apiKey,
        }
      });
      res.json(response.data);
    } catch (error) {
      console.error("NYT Error:", error.response?.data || error.message);
      res.status(500).json({ error: "NYT API failed" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
