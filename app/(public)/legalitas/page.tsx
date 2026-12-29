import type { Metadata } from "next";
import { queryOne } from "@/lib/db";

export const revalidate = 3600;
import type { Page } from "@/types";
import LegalitasClient from "./LegalitasClient";

export const metadata: Metadata = {
  title: "Legalitas & Izin Usaha",
  description:
    "Legalitas dan izin usaha resmi PT Kekar Jaya Security — bukti bahwa kami adalah perusahaan jasa keamanan profesional yang beroperasi secara legal dan terpercaya.",
  alternates: { canonical: "/legalitas" },
};

async function getPage() {
  try {
    const page = await queryOne<Page>("SELECT * FROM pages WHERE slug = 'legalitas'");
    if (!page) return null;
    return { ...page, sections: typeof page.sections === "string" ? JSON.parse(page.sections) : page.sections };
  } catch {
    return null;
  }
}

export default async function LegalitasPage() {
  const page = await getPage();

  return <LegalitasClient page={page} />;
}