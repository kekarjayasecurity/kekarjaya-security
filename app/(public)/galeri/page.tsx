import type { Metadata } from "next";
import { query } from "@/lib/db";
import type { GalleryPhoto, GalleryCategory } from "@/types";

export const revalidate = 3600;

const PAGE_SIZE = 12;

function pageHref(page: number, categoryId?: number) {
  const params = new URLSearchParams();
  if (categoryId) params.set("kategori", String(categoryId));
  params.set("page", String(page));
  return `/galeri?${params.toString()}`;
}

import GaleriClient from "./GaleriClient";
import AnimatedSection from "@/components/ui/AnimatedSection";

export const metadata: Metadata = {
  title: "Galeri Dokumentasi",
  description:
    "Galeri dokumentasi kegiatan dan personel PT Kekar Jaya Security — bukti kinerja layanan jasa keamanan profesional kami di berbagai lokasi klien.",
  alternates: { canonical: "/galeri" },
};

async function getGallery(page: number, categoryId?: number) {
  let where = "";
  const params: unknown[] = [];

  if (categoryId) {
    where = "WHERE gp.category_id = ?";
    params.push(categoryId);
  }

  const totalRows = await query<{ total: number }>(
    `SELECT COUNT(*) AS total FROM gallery_photos gp ${where}`,
    params
  );
  const total =
    Array.isArray(totalRows) && totalRows[0] ? Number(totalRows[0].total) : 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const offset = (currentPage - 1) * PAGE_SIZE;

  const photos = await query<GalleryPhoto & { category_name: string }>(
    `SELECT gp.*, gc.name as category_name 
     FROM gallery_photos gp 
     LEFT JOIN gallery_categories gc ON gp.category_id = gc.id 
     ${where} 
     ORDER BY gp.sort_order, gp.created_at DESC 
     LIMIT ? OFFSET ?`,
    [...params, PAGE_SIZE, offset]
  );

  return {
    photos: Array.isArray(photos) ? photos : [],
    totalPages,
    currentPage,
  };
}

async function getCategories() {
  try {
    return await query<GalleryCategory>("SELECT * FROM gallery_categories ORDER BY name");
  } catch {
    return [];
  }
}

export default async function GaleriPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; kategori?: string }>;
}) {
  const params = await searchParams;
  const page = Number(params.page) || 1;
  const categoryId = params.kategori ? Number(params.kategori) : undefined;
  const { photos, totalPages, currentPage } = await getGallery(page, categoryId);
  const categories = await getCategories();
  const catList = Array.isArray(categories) ? categories : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <AnimatedSection variant="fadeInUp">
        <h1 className="text-4xl font-bold text-primary-700 mb-4">Galeri</h1>
        <p className="text-gray-600 mb-8">
          Dokumentasi kegiatan dan operasional PT Kekar Jaya Security.
        </p>
      </AnimatedSection>

      <AnimatedSection variant="fadeInUp" delay={0.1}>
        <div className="flex flex-wrap gap-2 mb-8">
          <a
            href="/galeri"
            className={`px-4 py-2 rounded-lg text-sm ${
              !categoryId ? "bg-primary-700 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            Semua
          </a>
          {catList.map((cat) => (
            <a
              key={cat.id}
              href={`/galeri?kategori=${cat.id}`}
              className={`px-4 py-2 rounded-lg text-sm ${
                categoryId === cat.id ? "bg-primary-700 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {cat.name}
            </a>
          ))}
        </div>
      </AnimatedSection>

      <GaleriClient photos={photos} />

      {totalPages > 1 && (
        <AnimatedSection variant="fadeInUp" delay={0.15}>
          <nav
            className="flex justify-center items-center gap-2 mt-10"
            aria-label="Navigasi halaman galeri"
          >
            {currentPage > 1 && (
              <a
                href={pageHref(currentPage - 1, categoryId)}
                className="px-4 py-2 rounded-lg text-sm bg-gray-100 text-gray-600 hover:bg-gray-200"
              >
                Sebelumnya
              </a>
            )}
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <a
                key={p}
                href={pageHref(p, categoryId)}
                aria-current={p === currentPage ? "page" : undefined}
                className={`px-4 py-2 rounded-lg text-sm ${
                  p === currentPage
                    ? "bg-primary-700 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {p}
              </a>
            ))}
            {currentPage < totalPages && (
              <a
                href={pageHref(currentPage + 1, categoryId)}
                className="px-4 py-2 rounded-lg text-sm bg-gray-100 text-gray-600 hover:bg-gray-200"
              >
                Berikutnya
              </a>
            )}
          </nav>
        </AnimatedSection>
      )}
    </div>
  );
}