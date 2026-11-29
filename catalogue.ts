export interface CatalogueItem {
  id: string;
  type: 'service' | 'package';
  name: string;
  priceZar: number;
  originalPriceZar?: number;
  durationMins: number;
  conditions: string;
  description: string;
  includedItems?: string[];
}

export const CATALOGUE: CatalogueItem[] = [
  {
    id: 'srv-hydrafacial',
    type: 'service',
    name: '24K Gold Radiance Facial',
    priceZar: 950,
    durationMins: 60,
    conditions: 'Avoid active retinoids 48 hours prior. Not suitable during active skin flare-ups.',
    description: 'Deep enzymatic cleanse, ultrasonic extraction, hyaluronic infusion, and 24K gold mask.'
  },
  {
    id: 'srv-gel-mani',
    type: 'service',
    name: 'Luxury BIAB & Gel Manicure',
    priceZar: 480,
    durationMins: 60,
    conditions: 'Includes soak-off of existing soft gel. Hard acrylic removal incurs R120 surcharge.',
    description: 'Cuticle refinement, Builder-In-A-Bottle strengthening overlay, and high-gloss finish.'
  },
  {
    id: 'srv-lash-lift',
    type: 'service',
    name: 'Keratin Lash Lift & Tint',
    priceZar: 620,
    durationMins: 60,
    conditions: 'Keep lashes completely dry for 24 hours post-treatment. Arrive eye-makeup free.',
    description: 'Semi-permanent curl and deep blue-black keratin infusion lasting 6–8 weeks.'
  },
  {
    id: 'srv-massage',
    type: 'service',
    name: 'Hot Stone Aromatherapy Massage',
    priceZar: 850,
    durationMins: 90,
    conditions: 'Please disclose pregnancy, hypertension, or recent surgeries prior to session.',
    description: 'Full-body tension release using heated basalt stones and bespoke essential oil blends.'
  },
  {
    id: 'pkg-vault-glow',
    type: 'package',
    name: 'The Vault Signature Glow',
    priceZar: 1350,
    originalPriceZar: 1570,
    durationMins: 120,
    conditions: 'Must be redeemed in a single visit. 30% non-refundable deposit required.',
    description: 'Our top-requested facial and lash combo for effortless event-ready radiance.',
    includedItems: ['24K Gold Radiance Facial (60 min)', 'Keratin Lash Lift & Tint (60 min)']
  },
  {
    id: 'pkg-bridal-prep',
    type: 'package',
    name: 'Total Sanctuary Retreat',
    priceZar: 1950,
    originalPriceZar: 2280,
    durationMins: 180,
    conditions: 'Book at least 5 days ahead. Non-transferable once confirmed.',
    description: 'Head-to-toe restoration combining massage, facial rejuvenation, and BIAB nails.',
    includedItems: [
      'Hot Stone Aromatherapy Massage (90 min)',
      '24K Gold Radiance Facial (60 min)',
      'Luxury BIAB & Gel Manicure (60 min)'
    ]
  }
];

export function getSavingsZar(item: CatalogueItem): number {
  if (item.type !== 'package' || !item.originalPriceZar) return 0;
  return Math.max(0, item.originalPriceZar - item.priceZar);
}
