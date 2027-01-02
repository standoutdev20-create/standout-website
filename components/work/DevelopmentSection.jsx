import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { projects } from '@/components/work/projectsData';
import { BrowserFrame, Container, Section, SectionHeader } from '@/components/site/ui';

function ProjectCard({ project }) {
  return (
    <article className="card-lift group overflow-hidden rounded-[2rem] border border-slate-200 bg-white">
      {/* Decorative duplicate of the case-study button below; hidden from keyboard and screen readers. */}
      <Link href={`/work/${project.id}`} className="block w-full text-left" tabIndex={-1} aria-hidden="true">
        <div className="relative bg-gradient-to-br from-slate-100 via-blue-50 to-indigo-100 p-4 sm:p-6">
          <BrowserFrame
            src={project.thumbnail}
            alt={`${project.title} website`}
            url={project.url}
            sizes="(min-width: 1024px) 40vw, 100vw"
          />
          <span className="absolute right-6 top-6 flex h-11 w-11 items-center justify-center rounded-full bg-[#0B0F19] text-white opacity-0 shadow-lg transition-all duration-300 group-hover:rotate-45 group-hover:opacity-100 sm:right-8 sm:top-8">
            <ArrowUpRight className="h-5 w-5" />
          </span>
        </div>
      </Link>

      <div className="p-6 sm:p-8">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            {project.delivers && <span className="rounded-full bg-blue-50 px-3 py-1 text-blue-700 ring-1 ring-blue-100">{project.delivers}</span>}
            <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">{project.tag}</span>
            {project.isNew && <span className="rounded-full bg-[#0B0F19] px-3 py-1 text-white">New</span>}
            {project.duration && <span className="text-slate-400">· {project.duration}</span>}
          </div>
          <h3 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">{project.title}</h3>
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
        <div className="mt-7 flex flex-wrap items-center gap-3">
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

export default function DevelopmentSection() {
  return (
    <Section tone="white" id="development" className="scroll-mt-20">
      <Container>
        <SectionHeader
          eyebrow="Development"
          title="Websites and platforms"
          accent="we've shipped."
          description="Click any project to see the full case study."
        />
        <div className="mt-14 grid gap-6 lg:grid-cols-2">
          {projects.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      </Container>
    </Section>
  );
}
