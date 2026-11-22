/**
 * Icons an editor can pick for each strength on the Company page (Company Info → Strengths).
 * The value is stored in the CMS; the matching drawing lives in views/CompanyPage.tsx.
 */
export const STRENGTH_ICONS = [
  { value: 'layers', label: 'Rubber layers (products)' },
  { value: 'train', label: 'Train (Indian Railways)' },
  { value: 'flask', label: 'Flask (laboratory, testing)' },
  { value: 'factory', label: 'Factory (production)' },
  { value: 'truck', label: 'Truck (supply, delivery)' },
  { value: 'shield', label: 'Shield (quality, certification)' },
  { value: 'gauge', label: 'Gauge (pressure, performance)' },
  { value: 'wrench', label: 'Wrench (assembly, service)' },
  { value: 'award', label: 'Award (recognition)' },
  { value: 'globe', label: 'Globe (export)' },
  { value: 'clock', label: 'Clock (on-time)' },
  { value: 'handshake', label: 'Handshake (partnership)' },
] as const

export type StrengthIcon = (typeof STRENGTH_ICONS)[number]['value']
