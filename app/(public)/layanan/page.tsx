import type { Metadata } from "next";
import { query } from "@/lib/db";

export const revalidate = 3600;
import type { Service } from "@/types";
import LayananClient from "./LayananClient";

export const metadata: Metadata = {
  title: "Layanan Jasa Security & Keamanan",
  description:
    "Layanan jasa security dan keamanan dari PT Kekar Jaya Security: satpam profesional, pengamanan gedung dan kawasan, serta solusi keamanan terpadu untuk melindungi aset bisnis Anda.",
  alternates: { canonical: "/layanan" },
};

async function getServices() {
  try {
    return await query<Service>("SELECT * FROM services ORDER BY sort_order");
  } catch {
    return [];
  }
}

export default async function LayananPage() {
  const services = await getServices();
  const list = Array.isArray(services) ? services : [];

  return <LayananClient services={list} />;
}