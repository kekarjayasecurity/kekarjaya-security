import type { MetadataRoute } from "next";
import { query } from "@/lib/db";
import { getSiteUrl } from "@/lib/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();

  const staticRoutes: MetadataRoute.Sitemap = [
    "/",
    "/tentang-kami",
    "/layanan",
    "/legalitas",
    "/struktur-organisasi",
    "/faq",
    "/galeri",
    "/blog",
    "/kontak",
  ].map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: path === "/" ? "daily" : "weekly",
    priority: path === "/" ? 1 : path === "/layanan" ? 0.9 : 0.7,
  }));

  const dynamicRoutes: MetadataRoute.Sitemap = [];

  try {
    const services = await query<{ slug: string; updated_at: string }>(
      "SELECT slug, updated_at FROM services"
    );
    for (const service of Array.isArray(services) ? services : []) {
      dynamicRoutes.push({
        url: `${siteUrl}/layanan/${service.slug}`,
        lastModified: new Date(service.updated_at),
        changeFrequency: "monthly",
        priority: 0.8,
      });
    }
  } catch {
    // DB unavailable — static routes only
  }

  try {
    const posts = await query<{ slug: string; updated_at: string }>(
      "SELECT slug, updated_at FROM blog_posts WHERE status = 'published'"
    );
    for (const post of Array.isArray(posts) ? posts : []) {
      dynamicRoutes.push({
        url: `${siteUrl}/blog/${post.slug}`,
        lastModified: new Date(post.updated_at),
        changeFrequency: "monthly",
        priority: 0.6,
      });
    }
  } catch {
    // DB unavailable — static routes only
  }

  return [...staticRoutes, ...dynamicRoutes];
}
