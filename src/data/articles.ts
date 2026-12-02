export type ArticleCategory = "design" | "architecture" | "projects";

export interface Article {
  id: string;
  title: string;
  excerpt: string;
  category: ArticleCategory;
  image: string;
  isItalicTitle?: boolean;
  isFeatured?: boolean;
  date: string;
  readTime: string;
}

export const featuredArticle: Article = {
  id: "layered-outdoor-lighting",
  title: "The Art of Layered Outdoor Lighting",
  excerpt:
    "Path, accent, and ambient light working together, how a considered layering approach turns a yard into an evening you never want to leave.",
  category: "design",
  image: "/journal.png",
  isFeatured: true,
  date: "2026-06-18",
  readTime: "6 min read",
};

export const articles: Article[] = [
  {
    id: "engineered-for-every-season",
    title: "Engineered for Every Season",
    excerpt:
      "Why IP65-rated seals and corrosion-resistant finishes matter when a fixture lives outdoors through every season, rain, heat, and frost alike.",
    category: "design",
    image: "/scenes/entryway.jpg",
    date: "2026-06-10",
    readTime: "5 min read",
  },
  {
    id: "smart-light-simplified",
    title: "Smart Light, Simplified",
    excerpt:
      "Tunable white and RGBW systems that shift a pool or patio from bright and functional to warm and intimate, all from one app.",
    category: "design",
    image: "/scenes/pool.jpg",
    date: "2026-06-02",
    readTime: "5 min read",
  },
  {
    id: "ceiling-fans-reimagined",
    title: "Ceiling Fans, Reimagined",
    excerpt:
      "Where airflow meets sculpture, fans designed to feel like part of the architecture, not an accessory bolted onto it.",
    category: "design",
    image: "/showroom.png",
    date: "2026-05-24",
    readTime: "4 min read",
  },
  {
    id: "lighting-the-landscape",
    title: "Lighting the Landscape",
    excerpt:
      "How path, spot, and well lights work together to shape the way a garden reads after dark, without ever feeling staged.",
    category: "architecture",
    image: "/products/landscape-path-light/1.jpg",
    date: "2026-05-15",
    readTime: "6 min read",
  },
  {
    id: "guide-to-the-entryway",
    title: "A Guide to the Entryway",
    excerpt:
      "Choosing the right scale, warmth, and placement for the fixture that greets every guest before they've said a word.",
    category: "projects",
    image: "/products/framed-bubble-glass-wall-sconce/hero.jpg",
    isItalicTitle: true,
    date: "2026-05-05",
    readTime: "5 min read",
  },
  {
    id: "built-for-the-trade",
    title: "Built for the Trade",
    excerpt:
      "Inside THH Trade: preferential pricing, dedicated support, and the tools that help designers spec outdoor lighting with confidence.",
    category: "projects",
    image: "/consultation.png",
    isItalicTitle: true,
    date: "2026-04-27",
    readTime: "4 min read",
  },
  {
    id: "care-and-maintenance",
    title: "Care & Maintenance, Done Right",
    excerpt:
      "Simple habits, cleaning lenses, checking seals, that keep outdoor fixtures performing and looking their best for years.",
    category: "design",
    image: "/house2.png",
    date: "2026-04-18",
    readTime: "5 min read",
  },
];
