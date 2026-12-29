import Header from "@/components/public/Header";
import Footer from "@/components/public/Footer";
import { buildSiteJsonLd, getContactInfo } from "@/lib/seo";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const contact = await getContactInfo();

  return (
    <div className="min-h-screen flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: buildSiteJsonLd(contact) }}
      />
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
