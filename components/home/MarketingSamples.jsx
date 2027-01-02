import Link from 'next/link';
import SocialPhone from '@/components/work/SocialPhone';
import marketingProjects from '@/components/work/marketingData';
import { ButtonLink, Container, Section, SectionHeader, cx } from '@/components/site/ui';

export default function MarketingSamples() {
  return (
    <Section tone="dark" className="overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[900px] -translate-x-1/2 rounded-full bg-indigo-600/30 blur-[140px]" />
      <Container className="relative">
        <SectionHeader dark eyebrow="Marketing work" title="Brands we help" accent="get noticed." description="A sample of the social media campaigns we run." />
        <div className="mx-auto mt-14 grid max-w-5xl grid-cols-2 gap-5 sm:gap-8 lg:grid-cols-4">
          {marketingProjects.map((project, i) => (
            <Link key={project.id} href="/work#marketing" className={cx('group block text-center', i % 2 === 1 && 'mt-10')}>
              <SocialPhone id={project.id} title={project.title} className="w-full transition-transform duration-500 group-hover:-translate-y-3" />
              <p className="mt-5 text-sm font-bold text-white">{project.title}</p>
            </Link>
          ))}
        </div>
        <div className="mt-12 text-center">
          <ButtonLink href="/work#marketing" variant="light">View marketing work</ButtonLink>
        </div>
      </Container>
    </Section>
  );
}
