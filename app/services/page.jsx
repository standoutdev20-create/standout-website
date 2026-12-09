
import ServiceClient from '../ServiceClient';
import { defaultOgImages, defaultTwitterImages } from '@/lib/seo';

const TITLE = 'IT Services & Digital Marketing';
const DESCRIPTION =
  'Websites, mobile apps, e-commerce, custom software, SEO and digital marketing from StandoutDev, a Pune-based IT solutions company. Discuss your project with us.';

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/services' },
  openGraph: {
    title: `${TITLE} — StandoutDev`,
    description: DESCRIPTION,
    url: '/services',
    images: defaultOgImages,
  },
  twitter: {
    card: 'summary_large_image',
    title: `${TITLE} — StandoutDev`,
    description: DESCRIPTION,
    images: defaultTwitterImages,
  },
};

export default function ServicesPage() {
  return <ServiceClient />;
}
