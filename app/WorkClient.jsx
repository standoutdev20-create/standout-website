'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import {ArrowUpRight,ArrowRight,Layers,MonitorSmartphone,Sparkles,Code2,Megaphone,Laptop,ChartNoAxesCombined,Instagram,Target,Check,Braces,Atom,} from 'lucide-react';
import { projects, filters } from '@/components/work/projectsData';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BrowserFrame, ButtonLink, Container, CTABand, Eyebrow, HeroBackdrop, Section, SectionHeader, cx } from '@/components/site/ui';
import MarketingSection from "@/components/work/MarketingSection";

const stats = [
  { value: String(projects.length).padStart(2, '0'), label: 'Live projects' },
  { value: String(new Set(projects.map((p) => p.tag)).size).padStart(2, '0'), label: 'Industries' },
  { value: '100%', label: 'Responsive builds' },
];


function WorkCategoryShowcase({ onSelect }) {
  const categories = [
    {
      id: 'development',
      title: 'Development',
      description: 'Build modern, scalable and high-performing web solutions.',
      color: 'blue',
      features: [
        'Web & Mobile Applications',
        'Custom Web Development',
        'UI/UX Focused Development',
        'API Integration & Backend Solutions',
      ],
    },
    {
      id: 'marketing',
      title: 'Marketing',
      description: 'Grow your brand and reach your audience effectively.',
      color: 'purple',
      features: [
        'Digital Marketing Strategy',
        'SEO & Content Marketing',
        'Social Media Management',
        'Brand Growth & Engagement',
      ],
    },
  ];

  return (
    <section className="bg-white px-5 pb-16 pt-16 sm:pt-20">
      <div className="mx-auto max-w-7xl">

        {/* Heading */}
        <div className="mb-10 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-5 py-2 text-xs font-bold uppercase tracking-wider text-slate-600 shadow-sm">
            <span className="h-2 w-2 rounded-full bg-blue-600" />
            Our Work
          </span>

          <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight text-[#0B1530] sm:text-5xl lg:text-6xl">
            Development & Marketing
            <span className="block text-blue-600">
              Solutions
            </span>
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-500 sm:text-lg">
            Two powerful services to grow your business — build amazing products
            and get them in front of the right audience.
          </p>
        </div>

        {/* Two Cards */}
        <div className="grid gap-6 lg:grid-cols-2">

          {/* Development Card */}
          <div className="group relative min-h-[440px] overflow-hidden rounded-[28px] border border-slate-100 bg-white p-7 shadow-[0_10px_40px_rgba(15,23,42,0.06)] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-9">

            <div className="relative z-10 max-w-[55%]">

              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
                <Code2 size={43} strokeWidth={2.2} />
              </div>

              <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-[#0B1530] sm:text-4xl">
                Development
              </h2>

              <p className="mt-4 text-base leading-relaxed text-slate-600">
                Build modern, scalable and high-performing web solutions.
              </p>

              <ul className="mt-6 space-y-3">
                {categories[0].features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5 text-sm font-medium text-slate-700">
                    <Check className="mt-0.5 h-5 w-5 shrink-0 rounded-full bg-blue-600 p-1 text-white" />
                    {feature}
                  </li>
                ))}
              </ul>

              <button
                onClick={() => onSelect('development')}
                className="mt-8 inline-flex items-center gap-4 rounded-full bg-[#0B1530] py-1.5 pl-5 pr-1.5 text-sm font-semibold text-white shadow-lg transition-all hover:bg-blue-700"
              >
                Explore Development
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 transition-transform group-hover:translate-x-0.5">
                  <ArrowRight size={21} />
                </span>
              </button>
            </div>

            {/* Development Illustration */}
            <div className="pointer-events-none absolute -right-5 top-10 flex h-[330px] w-[55%] items-center justify-center rounded-full bg-blue-50/80 sm:-right-3">

              <div className="absolute right-8 top-4 rounded-2xl bg-white p-4 text-cyan-500 shadow-lg">
                <Atom size={38} />
              </div>

              <div className="absolute right-12 top-24 rounded-xl bg-yellow-100 p-3 font-bold text-yellow-700 shadow-md">
                JS
              </div>

              <div className="absolute bottom-14 right-5 rounded-xl bg-white p-3 text-blue-600 shadow-lg">
                <Braces size={35} />
              </div>

              <div className="absolute bottom-7 left-8 rounded-xl bg-white p-3 text-blue-500 shadow-lg">
                <Code2 size={30} />
              </div>

              <div className="relative z-10 w-[85%] -rotate-6 rounded-2xl border-[7px] border-slate-700 bg-slate-800 p-2 shadow-2xl transition-transform duration-500 group-hover:rotate-0">
                <div className="rounded-lg bg-[#101827] p-4">
                  <div className="mb-4 flex gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-red-400" />
                    <span className="h-2 w-2 rounded-full bg-yellow-400" />
                    <span className="h-2 w-2 rounded-full bg-green-400" />
                  </div>
                  <div className="space-y-3">
                    <div className="h-2 w-2/3 rounded bg-blue-400" />
                    <div className="h-2 w-4/5 rounded bg-purple-400" />
                    <div className="h-2 w-1/2 rounded bg-green-400" />
                    <div className="h-2 w-3/4 rounded bg-yellow-400" />
                    <div className="h-2 w-2/5 rounded bg-pink-400" />
                    <div className="h-2 w-3/5 rounded bg-blue-300" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Marketing Card */}
          <div className="group relative min-h-[440px] overflow-hidden rounded-[28px] border border-slate-100 bg-white p-7 shadow-[0_10px_40px_rgba(15,23,42,0.06)] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-9">

            <div className="relative z-10 max-w-[55%]">

              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-purple-100 text-purple-600">
                <Megaphone size={43} strokeWidth={2.2} />
              </div>

              <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-[#0B1530] sm:text-4xl">
                Marketing
              </h2>

              <p className="mt-4 text-base leading-relaxed text-slate-600">
                Grow your brand and reach your audience effectively.
              </p>

              <ul className="mt-6 space-y-3">
                {categories[1].features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5 text-sm font-medium text-slate-700">
                    <Check className="mt-0.5 h-5 w-5 shrink-0 rounded-full bg-purple-600 p-1 text-white" />
                    {feature}
                  </li>
                ))}
              </ul>

              <button
                onClick={() => onSelect('marketing')}
                className="mt-8 inline-flex items-center gap-4 rounded-full bg-[#0B1530] py-1.5 pl-5 pr-1.5 text-sm font-semibold text-white shadow-lg transition-all hover:bg-purple-700"
              >
                Explore Marketing
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 transition-transform group-hover:translate-x-0.5">
                  <ArrowRight size={21} />
                </span>
              </button>
            </div>

            {/* Marketing Illustration */}
            <div className="pointer-events-none absolute -right-5 top-10 flex h-[330px] w-[55%] items-center justify-center rounded-full bg-purple-50/80 sm:-right-3">

              <div className="absolute right-9 top-5 rotate-6 rounded-2xl bg-white p-4 text-blue-600 shadow-lg">
                <ChartNoAxesCombined size={43} />
              </div>

              <div className="absolute right-8 top-32 rounded-2xl bg-white p-3 text-pink-500 shadow-lg">
                <Instagram size={35} />
              </div>

              <div className="absolute bottom-8 right-10 rounded-full bg-red-100 p-4 text-red-500 shadow-md">
                <Target size={43} />
              </div>

              <div className="relative z-10 -rotate-12 text-purple-600 transition-transform duration-500 group-hover:rotate-0">
                <Megaphone size={150} strokeWidth={1.5} />
              </div>

            </div>
          </div>

        </div>
      </div>
    </section>
  );
}


function ProjectCard({ project, featured }) {
  return (
    <article
      className={cx(
        'card-lift group overflow-hidden rounded-[2rem] border border-slate-200 bg-white',
        featured && 'lg:col-span-2'
      )}
    >
      {/* Decorative duplicate of the case-study button below; hidden from keyboard and screen readers. */}
      <Link href={`/work/${project.id}`} className="block w-full text-left" tabIndex={-1} aria-hidden="true">
        <div className={cx('relative bg-gradient-to-br from-slate-100 via-blue-50 to-indigo-100', featured ? 'p-4 sm:p-8 lg:p-12' : 'p-4 sm:p-6')}>
          <BrowserFrame
            src={project.thumbnail}
            alt={`${project.title} website`}
            url={project.url}
            sizes={featured ? '(min-width: 1024px) 80vw, 100vw' : '(min-width: 1024px) 40vw, 100vw'}
          />
          <span className="absolute right-6 top-6 flex h-11 w-11 items-center justify-center rounded-full bg-[#0B0F19] text-white opacity-0 shadow-lg transition-all duration-300 group-hover:rotate-45 group-hover:opacity-100 sm:right-8 sm:top-8">
            <ArrowUpRight className="h-5 w-5" />
          </span>
        </div>
      </Link>

      <div className={cx('p-6 sm:p-8', featured && 'lg:grid lg:grid-cols-12 lg:items-end lg:gap-10')}>
        <div className={featured ? 'lg:col-span-8' : ''}>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            {project.delivers && <span className="rounded-full bg-blue-50 px-3 py-1 text-blue-700 ring-1 ring-blue-100">{project.delivers}</span>}
            <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">{project.tag}</span>
            {project.isNew && <span className="rounded-full bg-[#0B0F19] px-3 py-1 text-white">New</span>}
            {project.duration && <span className="text-slate-400">· {project.duration}</span>}
          </div>
          <h3 className={cx('mt-4 font-bold tracking-tight text-slate-900', featured ? 'text-2xl sm:text-4xl' : 'text-2xl')}>{project.title}</h3>
          <p className="mt-1 text-sm font-medium text-slate-500">{project.subtitle}</p>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-slate-600">{project.description}</p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {project.technologies.map((t) => (
              <li key={t} className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600">
                {t}
              </li>
            ))}
          </ul>
        </div>
        <div className={cx('mt-7 flex flex-wrap items-center gap-3', featured && 'lg:col-span-4 lg:mt-0 lg:justify-end')}>
          <Link
            href={`/work/${project.id}`}
            aria-label={`View the ${project.title} case study`}
            className="btn-shine group/btn relative inline-flex items-center gap-3 overflow-hidden rounded-full bg-[#0B0F19] py-1.5 pl-5 pr-1.5 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition-all hover:-translate-y-0.5 hover:bg-slate-800"
          >
            View case study
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 transition-transform duration-300 group-hover/btn:rotate-45">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </Link>
          <a
            href={project.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-2 py-2 text-sm font-semibold text-slate-700 transition-colors hover:text-blue-600"
          >
            Live site <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      </div>
    </article>
  );
}

function Projects() {
  const [filter, setFilter] = useState('All');
  const tabRefs = useRef([]);
  const list = useMemo(() => (filter === 'All' ? projects : projects.filter((p) => p.category === filter)), [filter]);

  // Arrow keys move between tabs (wrapping), Home/End jump to the ends. Focus follows selection.
  const onTabKeyDown = (event, index) => {
    let next = null;
    if (event.key === 'ArrowRight') next = (index + 1) % filters.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + filters.length) % filters.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = filters.length - 1;
    if (next === null) return;
    event.preventDefault();
    setFilter(filters[next]);
    tabRefs.current[next]?.focus();
  };

  return (
    <Section tone="white" id="projects" className="scroll-mt-20">
      <Container>
        <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
          <SectionHeader align="left" eyebrow="Selected portfolio" title="Work worth" accent="exploring." description="Click any project to see the full case study." />
          <div className="flex gap-1 rounded-full border border-slate-200 bg-slate-50 p-1" role="tablist" aria-label="Filter projects">
            {filters.map((f, index) => (
              <button
                key={f}
                ref={(el) => { tabRefs.current[index] = el; }}
                id={`work-tab-${index}`}
                type="button"
                role="tab"
                aria-selected={filter === f}
                aria-controls="work-projects"
                tabIndex={filter === f ? 0 : -1}
                onClick={() => setFilter(f)}
                onKeyDown={(event) => onTabKeyDown(event, index)}
                className={cx(
                  'relative rounded-full px-5 py-2 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-600/30',
                  filter === f ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                )}
              >
                {filter === f && <motion.span layoutId="work-filter" className="absolute inset-0 rounded-full bg-[#0B0F19]" transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }} />}
                <span className="relative">{f}</span>
              </button>
            ))}
          </div>
        </div>

        <motion.div layout id="work-projects" role="tabpanel" aria-labelledby={`work-tab-${filters.indexOf(filter)}`} className="mt-14 grid gap-6 lg:grid-cols-2">
          <AnimatePresence mode="popLayout">
            {list.map((p, i) => (
              <motion.div
                key={p.id}
                layout
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.35 }}
                className={i === 0 && list.length > 1 ? 'lg:col-span-2' : ''}
              >
                <ProjectCard project={p} featured={i === 0 && list.length > 1} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      </Container>
    </Section>
  );
}

const approach = [
  { icon: Sparkles, title: 'Purposeful design', text: 'Every screen is designed around a real user or business goal, not decoration.' },
  { icon: MonitorSmartphone, title: 'Responsive by default', text: 'Layouts adapted and tested for mobile, tablet and desktop before launch.' },
  { icon: Layers, title: 'Built to grow', text: 'Clean, maintainable code on a modern stack, ready for the next feature.' },
];

function Industries() {
  return (
    <Section tone="muted">
      <Container>
        <SectionHeader
          eyebrow="Across industries"
          title="Different needs."
          accent="Thoughtful digital work."
          description="Our portfolio spans architecture, manufacturing, education and digital services. The approach stays the same."
        />
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {projects.map((p) => (
            <div key={p.id} className="card-lift group relative overflow-hidden rounded-3xl bg-[#0B0F19]">
              <div className="media-zoom relative aspect-[4/3]">
                <Image src={p.screenshots?.[1] || p.thumbnail} alt={`${p.title} screen`} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover object-top opacity-80" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F19] via-[#0B0F19]/40 to-transparent" />
              </div>
              <div className="absolute inset-x-0 bottom-0 p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-400">{p.tag}</p>
                <p className="mt-1 text-lg font-bold text-white">{p.title}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-5 grid gap-5 md:grid-cols-3">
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


export default function WorkClient({
  showDevelopmentOnly = false,
  showMarketingOnly = false,
}) {
  const router = useRouter();

  // Old deep links like /work?project=uma-metals
  useEffect(() => {
    if (showDevelopmentOnly || showMarketingOnly) return;

    const id = new URLSearchParams(window.location.search).get('project');

    if (id && projects.some((p) => p.id === id)) {
      router.replace(`/work/${id}`);
    }
  }, [router, showDevelopmentOnly, showMarketingOnly]);

  // Development page
  if (showDevelopmentOnly) {
    return (
      <>
        <Projects />
        <Industries />

        <CTABand
          title="Have a project in mind?"
          accent="Let's build it."
          secondary={{ href: "/services", label: "Our services" }}
        />
      </>
    );
  }

  // Marketing page
  if (showMarketingOnly) {
    return (
      <>
        <MarketingSection />

        <CTABand
          title="Have a project in mind?"
          accent="Let's build it."
          secondary={{ href: "/services", label: "Our services" }}
        />
      </>
    );
  }

  // Main Work page
  return (
    <>
      <WorkCategoryShowcase
        onSelect={(category) => router.push(`/work/${category}`)}
      />

      <CTABand
        title="Have a project in mind?"
        accent="Let's build it."
        secondary={{ href: "/services", label: "Our services" }}
      />
    </>
  );
}
