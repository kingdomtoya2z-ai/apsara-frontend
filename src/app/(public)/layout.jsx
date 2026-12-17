import { getAllCities } from "@/lib/api";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { AgeGate } from "@/components/layout/AgeGate";

/**
 * Public site chrome.
 *
 * Split out of the root layout so the member dashboard and admin panel can
 * render without the marketing header, footer and bottom nav — and so those
 * routes do not pay for the footer city fetch.
 */
export default async function PublicLayout({ children }) {
  // Server-rendered so the footer city links are in the first paint.
  const cities = await getAllCities().catch(() => []);

  return (
    <>
      <Header />
      <main id="main-content">{children}</main>
      <Footer cities={cities} />
      <MobileBottomNav />
      <AgeGate />
    </>
  );
}
