export type PartnerLogo = {
  id: string;
  name: string;
  alt: string;
  src: string;
  url?: string;
  imgClassName?: string;
};

export const partnerLogos: PartnerLogo[] = [
  {
    id: 'p1',
    name: 'Unikorn',
    alt: 'Unikorn',
    src: '/partners/p1.png',
    imgClassName: 'h-7',
  },
  {
    id: 'p2',
    name: 'Google DeepMind',
    alt: 'Google DeepMind',
    src: '/partners/deepmind.svg',
    imgClassName: 'h-6',
  },
  {
    id: 'p4',
    name: 'Lá Chắn Số',
    alt: 'Lá Chắn Số',
    src: '/partners/lachanso.png',
    imgClassName: 'h-6 brightness-150',
  },
];
