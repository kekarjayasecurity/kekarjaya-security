import type { Metadata } from "next";
import { queryOne } from "@/lib/db";
import type { Page } from "@/types";
import KontakClient from "./KontakClient";
import { getContactInfo } from "@/lib/seo";

export const revalidate = 3600;

interface ContactSection {
  address?: string;
  phone?: string;
  email?: string;
  map_url?: string;
}

export async function generateMetadata(): Promise<Metadata> {
  const contact = await getContactInfo();
  const details = [contact.address, contact.phone, contact.email]
    .filter(Boolean)
    .join(" · ");

  return {
    title: "Kontak Kami",
    description: `Hubungi PT Kekar Jaya Security untuk konsultasi dan penawaran jasa security profesional${details ? ` — ${details}` : ""}.`,
    alternates: { canonical: "/kontak" },
  };
}

async function getKontakPage() {
  try {
    const page = await queryOne<Page>("SELECT * FROM pages WHERE slug = ?", ["kontak"]);
    if (page && typeof page.sections === "string") {
      page.sections = JSON.parse(page.sections);
    }
    return page;
  } catch {
    return null;
  }
}

export default async function KontakPage() {
  const page = await getKontakPage();
  const contact = (page?.sections as { contact?: ContactSection } | null)?.contact || {};

  return <KontakClient contact={contact} />;
}
