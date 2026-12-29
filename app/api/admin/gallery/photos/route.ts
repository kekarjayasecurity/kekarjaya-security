import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import type { GalleryPhoto } from "@/types";
import { revalidateContentType } from "@/lib/revalidation";
import { parseYouTubeId } from "@/lib/youtube";

export async function GET() {
  try {
    const photos = await query<GalleryPhoto & { category_name: string }>(
      `SELECT gp.*, gc.name as category_name 
       FROM gallery_photos gp 
       LEFT JOIN gallery_categories gc ON gp.category_id = gc.id 
       ORDER BY gp.sort_order, gp.created_at DESC`
    );
    return NextResponse.json(Array.isArray(photos) ? photos : []);
  } catch {
    return NextResponse.json([]);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { title, filename, category_id, sort_order, youtube_url } = await request.json();

    const youtubeId = youtube_url ? parseYouTubeId(String(youtube_url)) : null;

    if (!filename && !youtubeId) {
      return NextResponse.json(
        { error: "File wajib diupload atau isi URL YouTube yang valid" },
        { status: 400 }
      );
    }
    if (youtube_url && !youtubeId) {
      return NextResponse.json({ error: "URL YouTube tidak valid" }, { status: 400 });
    }

    await query(
      "INSERT INTO gallery_photos (title, filename, youtube_id, category_id, sort_order) VALUES (?, ?, ?, ?, ?)",
      [title || null, filename || null, youtubeId, category_id || null, sort_order || 0]
    );

    await revalidateContentType("gallery_photos");

    return NextResponse.json({ success: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}