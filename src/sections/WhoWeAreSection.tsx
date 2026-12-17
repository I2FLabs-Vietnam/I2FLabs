import { useRef, useState } from 'react';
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
    <article data-convex className="group md:will-change-transform">
      <div className={`${aspectClass} w-full overflow-hidden rounded-md bg-surface mb-2.5 sm:mb-4`}>
        <img
          src={member.image}
          alt={member.name}
          loading="lazy"
          decoding="async"
          className={`masonry-img w-full h-full object-cover md:grayscale md:opacity-90 md:group-hover:grayscale-0 md:group-hover:opacity-100 transition-[filter,opacity] duration-500 md:will-change-transform ${isAn
            ? 'object-top scale-[1.08] md:scale-[1.12] origin-top'
            : isHai
              ? 'object-top md:scale-[1.06] origin-top'
              : 'md:scale-[1.06]'
            }`}
        />
      </div>
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 sm:gap-3">
        <div className="min-w-0">
          <h3 className="text-[14px] sm:text-[15px] font-medium text-ink-primary truncate">{member.name}</h3>
          <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-ink-secondary leading-snug">{member.role}</p>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 sm:pt-0.5 shrink-0">
          {SOCIAL_ICON_ITEMS.map(({ key, label, Icon, isEmail }) => {
            const raw = member.social[key]?.trim();
            if (!raw) return null;
            return (
              <a
                key={key}
                href={isEmail ? `mailto:${raw}` : raw}
                target={isEmail ? undefined : '_blank'}
                rel={isEmail ? undefined : 'noreferrer'}
                className="inline-flex h-8 w-8 sm:h-auto sm:w-auto items-center justify-center rounded-md bg-white/[0.04] sm:bg-transparent text-ink-muted hover:text-ink-primary active:bg-white/[0.08] transition-colors"
                aria-label={`${member.name} ${label}`}
              >
                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.5} />
              </a>
            );
          })}
        </div>
      </div>
    </article>
  );
}

interface GtaPolygonPlacement {
  left: string;
  top: string;
  width: string;
  height: string;
  clipPath: string;
  imgPositionClass?: string;
  labelPaddingClass?: string;
  isFeatured?: boolean;
}

function MobileGtaTile({
  member,
  placement,
  isSelected,
  onSelect,
}: {
  member: TeamMember;
  placement: GtaPolygonPlacement;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const isFeatured = Boolean(placement.isFeatured);

  return (
    <button
      type="button"
      onClick={onSelect}
      style={{
        left: placement.left,
        top: placement.top,
        width: placement.width,
        height: placement.height,
        clipPath: placement.clipPath,
        WebkitClipPath: placement.clipPath,
      }}
      className="absolute block overflow-hidden bg-surface text-left select-none focus:outline-none"
      aria-pressed={isSelected}
      aria-label={`${member.name} — ${member.role}`}
    >
      <img
        src={member.image}
        alt={member.name}
        loading="lazy"
        decoding="async"
        className={`h-full w-full object-cover transition-[filter,opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isSelected
            ? 'grayscale-0 brightness-110 contrast-[1.05] opacity-100 scale-[1.03]'
            : 'grayscale brightness-[0.8] opacity-85'
        } ${placement.imgPositionClass ?? 'object-top'}`}
      />

      {/* Subtle crimson aura when active, quiet dark vignette at rest */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          background:
            isFeatured && isSelected
              ? 'linear-gradient(180deg, rgba(185,28,28,0.16) 0%, rgba(9,10,13,0) 32%, rgba(9,10,13,0.66) 78%, rgba(9,10,13,0.92) 100%)'
              : 'linear-gradient(180deg, rgba(9,10,13,0) 44%, rgba(9,10,13,0.74) 80%, rgba(9,10,13,0.95) 100%)',
        }}
      />

      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 pt-3 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isSelected ? '-translate-y-0.5' : 'translate-y-0'
        } ${placement.labelPaddingClass ?? 'px-2 pb-2'}`}
      >
        <p
          className={`font-display leading-tight tracking-[-0.015em] truncate transition-colors duration-300 ${
            isFeatured
              ? isSelected
                ? 'text-[13.5px] font-semibold text-white'
                : 'text-[13.5px] font-semibold text-white/90'
              : isSelected
                ? 'text-[11px] font-medium text-white'
                : 'text-[11px] font-medium text-white/85'
          }`}
        >
          {member.name}
        </p>
        <p
          className={`leading-tight truncate transition-colors duration-300 ${
            isFeatured
              ? isSelected
                ? 'mt-0.5 text-[10px] text-white/85'
                : 'mt-0.5 text-[10px] text-white/70'
              : isSelected
                ? 'text-[9px] text-white/80'
                : 'text-[9px] text-white/60'
          }`}
        >
          {member.role}
        </p>
      </div>
    </button>
  );
}

// Seamless exact-tiling polygons; uniform 2.5px diagonal gutters are rendered by the SVG overlay below
const GTA_PANEL_PLACEMENTS: Record<
  'hai' | 'alin' | 'tuan' | 'hao' | 'kiet' | 'viet' | 'an',
  GtaPolygonPlacement
> = {
  // Row 1 (37% height -> ~195px): Featured Hero Leadership Stage — Founder & Co-Founder
  hai: {
    left: '0%',
    top: '0%',
    width: '52%',
    height: '37%',
    clipPath: 'polygon(0% 0%, 100% 0%, 96.15% 100%, 0% 94.59%)',
    imgPositionClass: 'object-[50%_10%]',
    labelPaddingClass: 'pl-2.5 pr-4 pb-3',
    isFeatured: true,
  },
  alin: {
    left: '50%',
    top: '0%',
    width: '50%',
    height: '37%',
    clipPath: 'polygon(4% 0%, 100% 0%, 100% 94.59%, 0% 100%)',
    imgPositionClass: 'object-[50%_14%]',
    labelPaddingClass: 'pl-3 pr-2.5 pb-3',
    isFeatured: true,
  },
  // Row 2 (32% outer / 29.36% center -> ~169px): 3-panel slanted middle row — An centered
  tuan: {
    left: '0%',
    top: '35%',
    width: '34%',
    height: '32%',
    clipPath: 'polygon(0% 0%, 100% 4.25%, 94.12% 96%, 0% 100%)',
    imgPositionClass: 'object-[50%_16%]',
    labelPaddingClass: 'pl-2 pr-2.5 pb-2.5',
  },
  an: {
    left: '32%',
    top: '36.36%',
    width: '36%',
    height: '29.36%',
    clipPath: 'polygon(5.56% 0%, 50% 2.18%, 94.44% 0%, 100% 100%, 50% 97.55%, 0% 100%)',
    imgPositionClass: 'object-[50%_6%]',
    labelPaddingClass: 'px-2.5 pb-2',
  },
  kiet: {
    left: '66%',
    top: '35%',
    width: '34%',
    height: '32%',
    clipPath: 'polygon(0% 4.25%, 100% 0%, 100% 100%, 5.88% 96%)',
    imgPositionClass: 'object-[50%_18%]',
    labelPaddingClass: 'pl-2.5 pr-2 pb-2.5',
  },
  // Row 3 (35% height -> ~185px): 2 taller slanted portrait panels — Hao Pham & Viet Pham
  hao: {
    left: '0%',
    top: '65%',
    width: '52%',
    height: '35%',
    clipPath: 'polygon(0% 5.71%, 96.15% 0%, 100% 100%, 0% 100%)',
    imgPositionClass: 'object-[50%_15%]',
    labelPaddingClass: 'pl-2.5 pr-4 pb-2.5',
  },
  viet: {
    left: '50%',
    top: '65%',
    width: '50%',
    height: '35%',
    clipPath: 'polygon(0% 0%, 100% 5.71%, 100% 100%, 4% 100%)',
    imgPositionClass: 'object-[50%_14%]',
    labelPaddingClass: 'pl-4 pr-2.5 pb-2.5',
  },
};

function MobileGtaPoster({ members }: { members: TeamMember[] }) {
  const [selectedName, setSelectedName] = useState<string>('');
  const [displayedMember, setDisplayedMember] = useState<TeamMember | null>(null);
  const selected = members.find((m) => m.name === selectedName) ?? null;

  const toggleSelect = (member: TeamMember) => {
    setSelectedName((prev) => {
      if (prev === member.name) {
        return '';
      }
      setDisplayedMember(member);
      return member.name;
    });
  };

  const hai = members[0];
  const alin = members[1];
  const tuan = members[2];
  const hao = members[3];
  const kiet = members[4];
  const viet = members[5];
  const an = members[6];
  const extras = members.slice(7);

  const activeDetails = selected ?? displayedMember;
  const activeSocials = activeDetails
    ? SOCIAL_ICON_ITEMS.filter(({ key }) => Boolean(activeDetails.social[key]?.trim()))
    : [];

  return (
    <div className="md:hidden">
      {/* Borderless 2-3-2 GTA Slanted Mosaic Poster with mathematically uniform 2.5px gutters */}
      <div className="relative w-full h-[528px] bg-subtle">
        {hai && (
          <MobileGtaTile
            member={hai}
            placement={GTA_PANEL_PLACEMENTS.hai}
            isSelected={selected?.name === hai.name}
            onSelect={() => toggleSelect(hai)}
          />
        )}
        {alin && (
          <MobileGtaTile
            member={alin}
            placement={GTA_PANEL_PLACEMENTS.alin}
            isSelected={selected?.name === alin.name}
            onSelect={() => toggleSelect(alin)}
          />
        )}
        {tuan && (
          <MobileGtaTile
            member={tuan}
            placement={GTA_PANEL_PLACEMENTS.tuan}
            isSelected={selected?.name === tuan.name}
            onSelect={() => toggleSelect(tuan)}
          />
        )}
        {hao && (
          <MobileGtaTile
            member={hao}
            placement={GTA_PANEL_PLACEMENTS.hao}
            isSelected={selected?.name === hao.name}
            onSelect={() => toggleSelect(hao)}
          />
        )}
        {kiet && (
          <MobileGtaTile
            member={kiet}
            placement={GTA_PANEL_PLACEMENTS.kiet}
            isSelected={selected?.name === kiet.name}
            onSelect={() => toggleSelect(kiet)}
          />
        )}
        {viet && (
          <MobileGtaTile
            member={viet}
            placement={GTA_PANEL_PLACEMENTS.viet}
            isSelected={selected?.name === viet.name}
            onSelect={() => toggleSelect(viet)}
          />
        )}
        {an && (
          <MobileGtaTile
            member={an}
            placement={GTA_PANEL_PLACEMENTS.an}
            isSelected={selected?.name === an.name}
            onSelect={() => toggleSelect(an)}
          />
        )}

        {/* Razor-thin, pixel-uniform 2.5px gutter overlay across all horizontal & diagonal cuts */}
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full text-subtle"
        >
          <g
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinejoin="miter"
            strokeLinecap="butt"
          >
            <polyline points="0,35 50,37 100,35" vectorEffect="non-scaling-stroke" />
            <polyline points="0,67 50,65 100,67" vectorEffect="non-scaling-stroke" />
            <line x1="52" y1="0" x2="50" y2="37" vectorEffect="non-scaling-stroke" />
            <line x1="34" y1="36.36" x2="32" y2="65.72" vectorEffect="non-scaling-stroke" />
            <line x1="66" y1="36.36" x2="68" y2="65.72" vectorEffect="non-scaling-stroke" />
            <line x1="50" y1="65" x2="52" y2="100" vectorEffect="non-scaling-stroke" />
          </g>
        </svg>
      </div>

      {/* Future members beyond 7 auto-append cleanly underneath */}
      {extras.length > 0 && (
        <div className="mt-[2.5px] grid grid-cols-2 gap-[2.5px]">
          {extras.map((member) => {
            const isSelected = selected?.name === member.name;
            return (
              <button
                key={member.name}
                type="button"
                onClick={() => toggleSelect(member)}
                className="relative h-[132px] overflow-hidden bg-surface text-left select-none focus:outline-none"
              >
                <img
                  src={member.image}
                  alt={member.name}
                  loading="lazy"
                  decoding="async"
                  className={`h-full w-full object-cover object-[50%_18%] transition-[filter,opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isSelected
                      ? 'grayscale-0 brightness-110 opacity-100 scale-[1.03]'
                      : 'grayscale brightness-[0.8] opacity-85'
                  }`}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(9,10,13,0) 48%, rgba(9,10,13,0.92) 100%)',
                  }}
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 px-2 pb-1.5">
                  <p className="font-display text-[11px] font-medium text-white truncate">
                    {member.name}
                  </p>
                  <p className="text-[9px] text-white/65 truncate">{member.role}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Selected Member Inspector Strip — smooth height expand + fade-up reveal on tap */}
      <div
        aria-hidden={!selected}
        className={`grid transition-[grid-template-rows,opacity,margin] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          selected
            ? 'mt-3 grid-rows-[1fr] opacity-100'
            : 'mt-0 grid-rows-[0fr] opacity-0 pointer-events-none'
        }`}
      >
        <div className="overflow-hidden">
          {activeDetails && (
            <div
              key={activeDetails.name}
              className="member-detail-enter rounded-md bg-canvas/80 px-3.5 py-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-display text-[14px] font-medium text-ink-primary truncate">
                    {activeDetails.name}
                  </p>
                  <p className="text-xs text-ink-secondary truncate">{activeDetails.role}</p>
                </div>
                {activeSocials.length > 0 && (
                  <div className="flex shrink-0 items-center gap-1.5">
                    {activeSocials.map(({ key, label, Icon, isEmail }) => {
                      const raw = activeDetails.social[key]!.trim();
                      return (
                        <a
                          key={key}
                          href={isEmail ? `mailto:${raw}` : raw}
                          target={isEmail ? undefined : '_blank'}
                          rel={isEmail ? undefined : 'noreferrer'}
                          tabIndex={selected ? 0 : -1}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-white/[0.05] text-ink-secondary active:bg-white/[0.12] hover:text-ink-primary transition-colors"
                          aria-label={`${activeDetails.name} ${label}`}
                        >
                          <Icon className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>
              {activeDetails.bio && (
                <p className="mt-2 text-xs text-ink-muted leading-relaxed">
                  {activeDetails.bio}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function WhoWeAreSection() {
  const { t } = useTranslation();
  const sectionRef = useRef<HTMLElement | null>(null);
  const masonryRef = useRef<HTMLDivElement | null>(null);
  const paragraphs = t('whoWeAre.paragraphs', { returnObjects: true }) as string[];
  const facts = t('whoWeAre.facts', { returnObjects: true }) as FactItem[];

  // Distribute all members dynamically into 3 staggered masonry columns (Hai Nguyen centered)
  const col1: TeamMember[] = teamMembers[1] ? [teamMembers[1]] : [];
  const col2: TeamMember[] = teamMembers[0] ? [teamMembers[0]] : [];
  const col3: TeamMember[] = teamMembers[2] ? [teamMembers[2]] : [];
  const extraColumnOrder = [col2, col1, col3];
  teamMembers.slice(3).forEach((member, idx) => {
    extraColumnOrder[idx % extraColumnOrder.length].push(member);
  });

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add('(min-width: 768px) and (hover: hover) and (prefers-reduced-motion: no-preference)', () => {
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

      mm.add('(min-width: 768px) and (hover: hover) and (prefers-reduced-motion: no-preference)', () => {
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
    <section ref={sectionRef} id="who-we-are" className="bg-subtle py-14 sm:py-28 lg:py-36 overflow-x-clip">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-10">
        {/* Balanced Asymmetric Editorial Split (45/55): Headline Left + Story Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-10 lg:gap-16 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <div className="who-head-reveal">
              <div data-convex="subtle" className="md:will-change-transform">
                <p className="text-xs sm:text-sm font-medium text-ink-secondary mb-2.5 sm:mb-4">
                  {t('whoWeAre.label')}
                </p>
                <h2 className="font-display text-2xl sm:text-4xl lg:text-[42px] font-normal tracking-[-0.025em] leading-[1.16] sm:leading-[1.14] text-ink-primary">
                  {t('whoWeAre.title')}
                </h2>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 lg:pt-8 who-story-wrap">
            <div data-convex className="md:will-change-transform">
              <div className="space-y-4 sm:space-y-6 text-[15px] sm:text-[17px] text-ink-secondary leading-[1.68] sm:leading-[1.75] max-w-[58ch]">
                {Array.isArray(paragraphs) &&
                  paragraphs.map((p, idx) => (
                    <p key={idx} className="who-story-stagger">
                      {p}
                    </p>
                  ))}
              </div>

              {/* Quiet Unboxed Facts */}
              <dl className="mt-8 sm:mt-12 pt-6 sm:pt-8 border-t border-hairline space-y-3 sm:space-y-4">
                {Array.isArray(facts) &&
                  facts.map((fact) => (
                    <div
                      key={fact.label}
                      className="who-story-stagger grid grid-cols-1 sm:grid-cols-12 gap-0.5 sm:gap-4 text-[13px] sm:text-[15px]"
                    >
                      <dt className="sm:col-span-4 text-ink-muted">{fact.label}</dt>
                      <dd className="sm:col-span-8 text-ink-primary">{fact.value}</dd>
                    </div>
                  ))}
              </dl>
            </div>
          </div>
        </div>

        {/* Team Showcase: GTA Slanted Mosaic on Mobile + 3-Column Editorial Masonry on Desktop */}
        <div ref={masonryRef} className="mt-14 sm:mt-24 lg:mt-28 pt-8 sm:pt-14 border-t border-hairline">
          <div className="max-w-xl mb-5 sm:mb-12">
            <p className="text-xs sm:text-sm font-medium text-ink-secondary mb-2 sm:mb-3">
              {t('whoWeAre.teamLabel')}
            </p>
            <h3 className="font-display text-2xl sm:text-3xl lg:text-[36px] font-normal tracking-[-0.025em] leading-[1.16] text-ink-primary">
              {t('whoWeAre.teamTitle')}
            </h3>
          </div>

          {/* Mobile GTA Cover-Art Poster (3x3 comic-gutter mosaic with center I2FLabs crest + 1-tap detail bar) */}
          <MobileGtaPoster members={teamMembers} />

          {/* Desktop 3-Column Staggered Parallax Masonry */}
          <div className="hidden md:grid md:grid-cols-3 gap-8 lg:gap-10 items-start">
            {/* Column 1 (Left staggered) */}
            <div className="masonry-col-1 space-y-12 lg:space-y-16 md:pt-14">
              {col1.map((member, idx) => (
                <div key={member.name} className="masonry-card-reveal">
                  <PortraitCard
                    member={member}
                    aspectClass={idx % 2 === 0 ? 'aspect-[4/5]' : 'aspect-[3/4]'}
                  />
                </div>
              ))}
            </div>

            {/* Column 2 (Center: Hai Nguyen focal centerpiece) */}
            <div className="masonry-col-2 space-y-12 lg:space-y-16">
              {col2.map((member, idx) => (
                <div key={member.name} className="masonry-card-reveal">
                  <PortraitCard
                    member={member}
                    aspectClass={idx % 2 === 0 ? 'aspect-[3/4]' : 'aspect-[4/5]'}
                  />
                </div>
              ))}
            </div>

            {/* Column 3 (Staggered mid-offset + quiet editorial note) */}
            <div className="masonry-col-3 space-y-12 lg:space-y-16 md:pt-8">
              {col3.map((member, idx) => (
                <div key={member.name} className="masonry-card-reveal">
                  <PortraitCard
                    member={member}
                    aspectClass={idx % 2 === 0 ? 'aspect-[3/4]' : 'aspect-[4/5]'}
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
