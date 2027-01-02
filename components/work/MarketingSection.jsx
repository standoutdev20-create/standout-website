import { Instagram } from 'lucide-react';
import SocialPhone from '@/components/work/SocialPhone';
import marketingProjects from '@/components/work/marketingData';
import { Container, Section, SectionHeader, cx } from '@/components/site/ui';

const glows = ['bg-emerald-500/40', 'bg-violet-500/45', 'bg-amber-500/35', 'bg-rose-500/35'];

export default function MarketingSection() {
  return (
    <Section tone="dark" id="marketing" className="scroll-mt-20 overflow-hidden">
      <Container>
        <SectionHeader dark eyebrow="Marketing" title="Feeds that get" accent="brands noticed." description="Social media, ads and content, as your customers see them." />
        <div className="mt-16 grid gap-x-6 gap-y-16 sm:grid-cols-2 lg:grid-cols-4">
          {marketingProjects.map((project, i) => (
            <article key={project.id} className={cx('group flex flex-col items-center text-center', i % 2 === 1 && 'lg:pt-14')}>
              <div className="relative w-full max-w-[250px]">
                <div aria-hidden="true" className={cx('absolute inset-6 rounded-full blur-[70px] transition-opacity duration-500 group-hover:opacity-100 lg:opacity-70', glows[i % glows.length])} />
                <SocialPhone id={project.id} title={project.title} className="w-full transition-transform duration-500 group-hover:-translate-y-4" />
              </div>
              <p className="mt-8 text-xs font-semibold uppercase tracking-[0.14em] text-blue-400">{project.category}</p>
              <h3 className="mt-2 text-xl font-bold text-white">{project.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-400">{project.description}</p>
              <ul className="mt-4 flex flex-wrap justify-center gap-1.5">
                {project.services.map((service) => (
                  <li key={service} className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-slate-300">{service}</li>
                ))}
              </ul>
              <div className="flex-1" />
              <a href={project.instagram} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-blue-600 hover:text-white">
                <Instagram size={16} /> View on Instagram
              </a>
            </article>
          ))}
        </div>
      </Container>
    </Section>
  );
}
