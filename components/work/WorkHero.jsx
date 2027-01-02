import Phone from '@/components/work/Phone';
import SocialPhone from '@/components/work/SocialPhone';
import { siteScreens } from '@/components/work/phoneShots';
import { ButtonLink, Container, Eyebrow, cx } from '@/components/site/ui';

// Left to right; the middle phone sits in front.
const fan = [
  { social: 'homique', alt: 'Homique Guide', wrap: 'hidden md:block z-10 translate-y-24 -rotate-[14deg] w-[190px] lg:w-[220px]' },
  { src: siteScreens['uma-metals'], alt: 'Uma Metal Craft website on a phone', wrap: 'z-20 -mr-10 translate-y-10 -rotate-[7deg] w-[38vw] max-w-[240px] md:-ml-8 md:-mr-6' },
  { src: siteScreens.meteoroid, alt: 'Meteoroid website on a phone', wrap: 'z-30 w-[48vw] max-w-[285px]' },
  { social: 'lemce', alt: 'LEMCE Wholesale', wrap: 'z-20 -ml-10 translate-y-10 rotate-[7deg] w-[38vw] max-w-[240px] md:-ml-6 md:-mr-8' },
  { src: siteScreens['siddhanath-physics'], alt: 'Siddhanath Krupa Physics website on a phone', wrap: 'hidden md:block z-10 translate-y-24 rotate-[14deg] w-[190px] lg:w-[220px]' },
];

export default function WorkHero() {
  return (
    <section data-no-reveal className="relative overflow-hidden bg-[#0B0F19] pt-28 text-white lg:pt-28">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="hero-grid-dark absolute inset-0 bg-[length:56px_56px] [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_70%)]" />
        <div className="absolute -left-32 top-1/3 h-[460px] w-[460px] rounded-full bg-blue-600/35 blur-[140px]" />
        <div className="absolute -right-32 top-1/4 h-[460px] w-[460px] rounded-full bg-violet-600/30 blur-[140px]" />
        <div className="absolute bottom-0 left-1/2 h-[380px] w-[760px] -translate-x-1/2 rounded-full bg-indigo-500/30 blur-[120px]" />
      </div>

      <Container className="relative text-center">
        <Eyebrow dark>Our work</Eyebrow>
        <h1 className="mx-auto mt-5 max-w-4xl text-[2.6rem] font-extrabold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
          Products we build.
          <span className="block bg-gradient-to-r from-blue-400 via-indigo-300 to-fuchsia-400 bg-clip-text pb-2 text-transparent">
            Brands we grow.
          </span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-400 sm:text-lg">
          Websites that win enquiries and social campaigns that get noticed, all designed for the screen in your customer&apos;s hand.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink href="#development" variant="blue">Development work</ButtonLink>
          <ButtonLink href="#marketing" variant="light">Marketing work</ButtonLink>
        </div>
      </Container>

      {/* The phones run off the bottom edge of the hero. */}
      <div className="relative mx-auto mt-12 flex h-[340px] max-w-6xl items-start justify-center sm:h-[430px] md:h-[480px]">
        {fan.map(({ src, social, alt, wrap }, i) => (
          <div key={alt} className={cx('relative shrink-0', wrap)}>
            <div className={i % 2 ? 'hero-float-slow' : 'hero-float'}>
              {social ? (
                <SocialPhone id={social} title={alt} className="w-full" />
              ) : (
                <Phone src={src} alt={alt} statusBar priority className="w-full" />
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
