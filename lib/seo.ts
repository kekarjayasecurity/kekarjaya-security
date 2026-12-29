import { cache } from "react";
import { queryOne } from "@/lib/db";
import type { Page } from "@/types";

export const SITE_NAME = "PT Kekar Jaya Security";
export const SITE_TAGLINE = "Jasa Keamanan Profesional & Terpercaya";
export const SITE_DESCRIPTION =
  "PT Kekar Jaya Security (Kekarjaya Security) menyediakan jasa security profesional — satpam terlatih dan bersertifikat, pengamanan gedung, kawasan, dan aset bisnis Anda. Berpengalaman sejak 2006 melayani berbagai klien di Jakarta dan seluruh Indonesia.";

export const SITE_KEYWORDS = [
  "Kekar Jaya",
  "Kekarjaya",
  "Kekar Jaya Security",
  "Kekarjaya Security",
  "PT Kekar Jaya",
  "PT Kekar Jaya Security",
  "Kekar Jaya Security Indonesia",
  "KJS",
  "jasa security",
  "jasa keamanan",
  "jasa security Jakarta",
  "jasa keamanan Jakarta",
  "jasa satpam",
  "satpam profesional",
  "security guard",
  "perusahaan jasa keamanan",
  "outsourcing security",
  "pengamanan gedung",
];

export function getSiteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000")
    .trim()
    .replace(/\/+$/, "");
  // Accept scheme-less values like "kekarjaya-security.co.id" so a
  // misconfigured env var cannot crash the build (new URL metadataBase).
  return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
}

/** Resolve a possibly-relative path (e.g. `/api/uploads/x.jpg`) to an absolute URL. */
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${getSiteUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

export interface ContactInfo {
  address?: string;
  phone?: string;
  email?: string;
  map_url?: string;
}

/**
 * Contact info from the "kontak" page sections (managed via admin).
 * Cached per request so Footer and JSON-LD share a single DB query.
 */
export const getContactInfo = cache(async (): Promise<ContactInfo> => {
  try {
    const page = await queryOne<Page>("SELECT * FROM pages WHERE slug = ?", [
      "kontak",
    ]);
    if (page && typeof page.sections === "string") {
      page.sections = JSON.parse(page.sections);
    }
    return (
      (page?.sections as { contact?: ContactInfo } | null)?.contact || {}
    );
  } catch {
    return {};
  }
});

/** Convert common Indonesian phone formats to an international tel: value. */
function normalizePhone(raw?: string): string | undefined {
  if (!raw) return undefined;
  const digits = raw.replace(/[^\d+]/g, "");
  if (!digits) return undefined;
  if (digits.startsWith("+")) return digits;
  if (digits.startsWith("62")) return `+${digits}`;
  if (digits.startsWith("0")) return `+62${digits.slice(1)}`;
  return `+${digits}`;
}

/**
 * JSON-LD for the whole site: Organization/LocalBusiness + WebSite.
 * Rendered in the public layout so every public page carries it.
 */
export function buildSiteJsonLd(contact: ContactInfo): string {
  const siteUrl = getSiteUrl();
  const organization: Record<string, unknown> = {
    "@type": ["Organization", "LocalBusiness"],
    "@id": `${siteUrl}/#organization`,
    name: SITE_NAME,
    alternateName: [
      "Kekar Jaya Security",
      "Kekarjaya Security",
      "Kekar Jaya",
      "Kekarjaya",
    ],
    url: siteUrl,
    logo: absoluteUrl("/images/logo.png"),
    image: absoluteUrl("/images/logo.png"),
    description: SITE_DESCRIPTION,
    slogan: "Ultimate Assets Protection",
    foundingDate: "2006",
    areaServed: "Indonesia",
    knowsLanguage: "id",
  };

  const phone = normalizePhone(contact.phone);
  if (phone) organization.telephone = phone;
  if (contact.email) organization.email = contact.email;
  if (contact.address) {
    organization.address = {
      "@type": "PostalAddress",
      streetAddress: contact.address,
      addressCountry: "ID",
    };
  }

  const website = {
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    name: SITE_NAME,
    alternateName: "Kekarjaya",
    url: siteUrl,
    inLanguage: "id-ID",
    publisher: { "@id": `${siteUrl}/#organization` },
  };

  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [organization, website],
  });
}
