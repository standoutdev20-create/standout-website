
"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Instagram, CheckCircle2 } from "lucide-react";

import marketingProjects from "./marketingData";

export default function MarketingSection() {
  return (
    <section id="marketing" className="py-20 px-5 md:px-10">
      <div className="max-w-7xl mx-auto">

        {/* Section Heading */}
        <div className="text-center mb-14">
          <span className="text-blue-600 font-semibold text-sm tracking-widest uppercase">
            Our Marketing Work
          </span>

          <h2 className="text-4xl md:text-5xl font-bold text-slate-900 mt-4">
            Marketing Projects
            <span className="text-blue-600"> That Grow Brands.</span>
          </h2>

          <p className="text-slate-500 mt-5 max-w-2xl mx-auto text-lg">
            Creative campaigns, engaging content and strategic marketing
            solutions that help businesses build their digital presence.
          </p>
        </div>

        {/* Project Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {marketingProjects.map((project, index) => (
            <motion.article
              key={project.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="group bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300"
            >

              {/* Project Image */}
              {/* Project Image */}
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-t-3xl bg-slate-50">
                <Image
                  src={project.image}
                  alt={project.title}
                  fill
                  className="object-contain transition-transform duration-500 group-hover:scale-[1.02]"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />

                <span className="absolute left-4 top-4 rounded-full bg-white/90 px-4 py-2 text-xs font-semibold text-slate-900 shadow-sm backdrop-blur-md">
                  Marketing Project
                </span>
              </div>

              {/* Project Details */}
              <div className="p-7">

                <p className="text-blue-600 text-sm font-semibold mb-2">
                  {project.category}
                </p>

                <h3 className="text-2xl font-bold text-slate-900 mb-3">
                  {project.title}
                </h3>

                <p className="text-slate-600 leading-relaxed mb-6">
                  {project.description}
                </p>

                {/* Services */}
                <div className="flex flex-wrap gap-2 mb-7">
                  {project.services.map((service) => (
                    <span
                      key={service}
                      className="flex items-center gap-1.5 text-xs text-slate-600 bg-slate-100 px-3 py-2 rounded-full"
                    >
                      <CheckCircle2 size={13} className="text-blue-600" />
                      {service}
                    </span>
                  ))}
                </div>

                {/* Buttons */}
                <div className="flex flex-wrap items-center gap-3">

                  <Link
                    href={`/work/marketing/${project.id}`}
                    className="inline-flex items-center gap-2 bg-slate-950 text-white px-5 py-3 rounded-full text-sm font-semibold hover:bg-blue-600 transition-colors"
                  >
                    View Case Study
                    <ArrowUpRight size={17} />
                  </Link>

                  <a
                    href={project.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 border border-slate-300 text-slate-800 px-5 py-3 rounded-full text-sm font-semibold hover:border-blue-600 hover:text-blue-600 transition-colors"
                  >
                    <Instagram size={17} />
                    Instagram
                  </a>

                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
