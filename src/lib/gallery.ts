/**
 * Categories of the Company page photo gallery. The value is stored with each photo in the CMS
 * (Pages → Company page → Photo gallery); the label is what visitors see on the filter tabs.
 * The tabs follow this order, and a category with no photos is not shown.
 */
export const GALLERY_CATEGORIES = [
  { value: 'factory', label: 'Factory & premises' },
  { value: 'production', label: 'Production line' },
  { value: 'machines', label: 'Machines & equipment' },
  { value: 'departments', label: 'Departments' },
  { value: 'lab', label: 'Laboratory & testing' },
  { value: 'store', label: 'Store & dispatch' },
  { value: 'people', label: 'Our people' },
] as const

export type GalleryCategory = (typeof GALLERY_CATEGORIES)[number]['value']
