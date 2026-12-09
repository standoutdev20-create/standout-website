
import WorkClient from "../WorkClient";
import { defaultOgImages, defaultTwitterImages } from "@/lib/seo";

const TITLE = "Web Development & Design Case Studies";
const DESCRIPTION =
  "Live websites and digital products StandoutDev has designed and built for businesses in manufacturing, architecture, education and digital agencies.";

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/work" },
  openGraph: {
    title: `${TITLE} — StandoutDev`,
    description: DESCRIPTION,
    url: "/work",
    images: defaultOgImages,
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} — StandoutDev`,
    description: DESCRIPTION,
    images: defaultTwitterImages,
  },
};

export default function WorkPage() {
  return <WorkClient />;
}
