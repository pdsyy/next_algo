import type { Metadata } from "next";

import HydroClientComponent from "./HydroClientComponent";
import { hydroTranslations } from "./translations";

const { title, description } = hydroTranslations.EN.seo;
const canonical = "https://algo-world.com/hydro";
export const metadata: Metadata = {
  metadataBase: new URL("https://algo-world.com"),
  title,
  description,
  keywords: ["Hydro EA", "Algo World", "XAUUSD", "MT5"],
  robots: { index: false, follow: false }, // Preview only until the client confirms the data.
  openGraph: { title, description, url: canonical, images: [{ url: "/hydro/img/film.jpg" }] },
  twitter: { card: "summary_large_image", title, description, images: ["/hydro/img/film.jpg"] },
  alternates: { canonical },
};
export default function HydroPage() {
  return <HydroClientComponent />;
}
