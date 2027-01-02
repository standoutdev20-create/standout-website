'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Layers, MonitorSmartphone, Sparkles } from 'lucide-react';
import { projects } from '@/components/work/projectsData';
import { Container, CTABand, Section } from '@/components/site/ui';
import WorkHero from '@/components/work/WorkHero';
import DevelopmentSection from '@/components/work/DevelopmentSection';
import MarketingSection from '@/components/work/MarketingSection';

const approach = [
  { icon: Sparkles, title: 'Purposeful design', text: 'Every screen is designed around a real user or business goal, not decoration.' },
  { icon: MonitorSmartphone, title: 'Responsive by default', text: 'Layouts adapted and tested for mobile, tablet and desktop before launch.' },
  { icon: Layers, title: 'Built to grow', text: 'Clean, maintainable code on a modern stack, ready for the next feature.' },
];

function Approach() {
  return (
    <Section tone="white" className="!pb-0">
      <Container>
        <div className="grid gap-5 md:grid-cols-3">
          {approach.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex gap-4 rounded-3xl border border-slate-200 bg-white p-6">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-100">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="font-bold text-slate-900">{title}</p>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}

export default function WorkClient() {
  const router = useRouter();

  // Old deep links like /work?project=uma-metals
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('project');
    if (id && projects.some((p) => p.id === id)) {
      router.replace(`/work/${id}`);
    }
  }, [router]);

  return (
    <>
      <WorkHero />
      <DevelopmentSection />
      <MarketingSection />
      <Approach />
      <CTABand
        title="Have a project in mind?"
        accent="Let's build it."
        secondary={{ href: '/services', label: 'Our services' }}
      />
    </>
  );
}
