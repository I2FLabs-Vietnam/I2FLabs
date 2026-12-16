import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { Facebook, Github, Linkedin, Mail, Twitter } from 'lucide-react';
import { teamMembers, type TeamMember } from '../data/teamData';

gsap.registerPlugin(ScrollTrigger);

interface FactItem {
  label: string;
  value: string;
}

const SOCIAL_ICON_ITEMS: Array<{
  key: keyof TeamMember['social'];
  label: string;
  Icon: typeof Github;
  isEmail?: boolean;
}> = [
  { key: 'github', label: 'GitHub', Icon: Github },
  { key: 'linkedin', label: 'LinkedIn', Icon: Linkedin },
  { key: 'twitter', label: 'Twitter', Icon: Twitter },
  { key: 'facebook', label: 'Facebook', Icon: Facebook },
  { key: 'email', label: 'Email', Icon: Mail, isEmail: true },
];

function PortraitCard({
  member,
  aspectClass,
}: {
  member: TeamMember;
  aspectClass: string;
}) {
  const isAn = member.name === 'An';
  const isHai = member.name === 'Hai Nguyen';

  return (
    <article data-convex className="group will-change-transform">
      <div className={`${aspectClass} w-full overflow-hidden rounded-md bg-surface mb-4`}>
        <img
          src={member.image}
          alt={member.name}
          loading="lazy"
          decoding="async"
          className={`masonry-img w-full h-full object-cover grayscale opacity-90 group-hover:grayscale-0 group-hover:opacity-100 transition-[filter,opacity] duration-500 will-change-transform ${
            isAn
              ? 'object-top scale-[1.12] origin-top'
              : isHai
                ? 'object-top scale-[1.06] origin-top'
                : 'scale-[1.06]'
          }`}
        />
      </div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-[15px] font-medium text-ink-primary">{member.name}</h3>
          <p className="mt-1 text-sm text-ink-secondary leading-snug">{member.role}</p>
        </div>

        <div className="flex items-center gap-3 pt-0.5 shrink-0">
          {SOCIAL_ICON_ITEMS.map(({ key, label, Icon, isEmail }) => {
            const raw = member.social[key]?.trim();
            if (!raw) return null;
            return (
              <a
                key={key}
                href={isEmail ? `mailto:${raw}` : raw}
                target={isEmail ? undefined : '_blank'}
                rel={isEmail ? undefined : 'noreferrer'}
                className="text-ink-muted hover:text-ink-primary transition-colors"
                aria-label={`${member.name} ${label}`}
              >
                <Icon className="w-4 h-4" strokeWidth={1.5} />
              </a>
            );
          })}
        </div>
      </div>
    </article>
  );
}

export default function WhoWeAreSection() {
  const { t } = useTranslation();
  const sectionRef = useRef<HTMLElement | null>(null);
  const masonryRef = useRef<HTMLDivElement | null>(null);
  const paragraphs = t('whoWeAre.paragraphs', { returnObjects: true }) as string[];
  const facts = t('whoWeAre.facts', { returnObjects: true }) as FactItem[];

  // Distribute 5 members into 3 staggered masonry columns (Hai Nguyen centered)
  const col1 = [teamMembers[1], teamMembers[3]].filter(Boolean); // Chau Quoc Alin, Hao Pham
  const col2 = [teamMembers[0], teamMembers[4]].filter(Boolean); // Hai Nguyen, An
  const col3 = [teamMembers[2]].filter(Boolean); // Anh Tuan

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.who-head-reveal',
          { opacity: 0, x: -18 },
          {
            opacity: 1,
            x: 0,
            duration: 0.75,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 80%',
              once: true,
            },
          }
        );

        gsap.fromTo(
          '.who-story-stagger',
          { opacity: 0, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.65,
            stagger: 0.08,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: '.who-story-wrap',
              start: 'top 84%',
              once: true,
            },
          }
        );

        const cardReveals = gsap.utils.toArray<HTMLElement>('.masonry-card-reveal');
        cardReveals.forEach((card, idx) => {
          gsap.fromTo(
            card,
            { opacity: 0, y: 26 },
            {
              opacity: 1,
              y: 0,
              duration: 0.7,
              delay: (idx % 3) * 0.06,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: card,
                start: 'top 90%',
                once: true,
              },
            }
          );
        });
      });

      mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
        const trigger = masonryRef.current;
        if (!trigger) return;

        // Column parallax differential speeds (GPU transform only)
        gsap.fromTo(
          '.masonry-col-1',
          { y: 28 },
          {
            y: -28,
            ease: 'none',
            force3D: true,
            scrollTrigger: {
              trigger,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.7,
            },
          }
        );

        gsap.fromTo(
          '.masonry-col-2',
          { y: 74 },
          {
            y: -58,
            ease: 'none',
            force3D: true,
            scrollTrigger: {
              trigger,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.85,
            },
          }
        );

        gsap.fromTo(
          '.masonry-col-3',
          { y: 16 },
          {
            y: -44,
            ease: 'none',
            force3D: true,
            scrollTrigger: {
              trigger,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.75,
            },
          }
        );

        // Subtle inner-frame image glide
        const imgs = gsap.utils.toArray<HTMLElement>('.masonry-img');
        imgs.forEach((img) => {
          gsap.fromTo(
            img,
            { yPercent: -3 },
            {
              yPercent: 3,
              ease: 'none',
              force3D: true,
              scrollTrigger: {
                trigger: img,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.6,
              },
            }
          );
        });
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section ref={sectionRef} id="who-we-are" className="bg-subtle py-28 sm:py-36 overflow-x-clip">
      <div className="max-w-[1200px] mx-auto px-6 sm:px-10">
        {/* Balanced Asymmetric Editorial Split (45/55): Headline Left + Story Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <div className="who-head-reveal">
              <div data-convex="subtle" className="will-change-transform">
                <p className="text-sm font-medium text-ink-secondary mb-4">
                  {t('whoWeAre.label')}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-normal tracking-[-0.025em] leading-[1.14] text-ink-primary">
                  {t('whoWeAre.title')}
                </h2>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 lg:pt-8 who-story-wrap">
            <div data-convex className="will-change-transform">
              <div className="space-y-6 text-base sm:text-[17px] text-ink-secondary leading-[1.75] max-w-[58ch]">
                {Array.isArray(paragraphs) &&
                  paragraphs.map((p, idx) => (
                    <p key={idx} className="who-story-stagger">
                      {p}
                    </p>
                  ))}
              </div>

              {/* Quiet Unboxed Facts */}
              <dl className="mt-12 pt-8 border-t border-hairline space-y-4">
                {Array.isArray(facts) &&
                  facts.map((fact) => (
                    <div
                      key={fact.label}
                      className="who-story-stagger grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 text-sm sm:text-[15px]"
                    >
                      <dt className="sm:col-span-4 text-ink-muted">{fact.label}</dt>
                      <dd className="sm:col-span-8 text-ink-primary">{fact.value}</dd>
                    </div>
                  ))}
              </dl>
            </div>
          </div>
        </div>

        {/* 3-Column Editorial Masonry Grid with Scroll Parallax */}
        <div ref={masonryRef} className="mt-28 pt-14 border-t border-hairline">
          <p className="text-sm font-medium text-ink-secondary mb-12">
            {t('whoWeAre.teamLabel')}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10 items-start">
            {/* Column 1 (Left: Chau Quoc Alin, Hao Pham) */}
            <div className="masonry-col-1 space-y-12 lg:space-y-16 md:pt-14">
              {col1.map((member, idx) => (
                <div key={member.name} className="masonry-card-reveal">
                  <PortraitCard
                    member={member}
                    aspectClass={idx === 0 ? 'aspect-[4/5]' : 'aspect-[3/4]'}
                  />
                </div>
              ))}
            </div>

            {/* Column 2 (Center: Hai Nguyen focal centerpiece, An) */}
            <div className="masonry-col-2 space-y-12 lg:space-y-16">
              {col2.map((member, idx) => (
                <div key={member.name} className="masonry-card-reveal">
                  <PortraitCard
                    member={member}
                    aspectClass={idx === 0 ? 'aspect-[3/4]' : 'aspect-[4/5]'}
                  />
                </div>
              ))}
            </div>

            {/* Column 3 (Staggered mid-offset + quiet editorial note) */}
            <div className="masonry-col-3 space-y-12 lg:space-y-16 md:pt-8">
              {col3.map((member) => (
                <div key={member.name} className="masonry-card-reveal">
                  <PortraitCard
                    member={member}
                    aspectClass="aspect-[3/4]"
                  />
                </div>
              ))}

              <div className="pt-6 border-t border-hairline max-w-[30ch]">
                <p className="font-display text-lg font-normal leading-relaxed text-ink-secondary">
                  I2FLabs Vietnam
                </p>
                <p className="mt-2 text-sm text-ink-muted leading-relaxed">
                  {t('hero.eyebrow')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
