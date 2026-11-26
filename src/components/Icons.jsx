const base = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };

export const BagIcon = (p) => (
  <svg {...base} {...p}><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8V7a3 3 0 0 1 6 0v1" /></svg>
);
export const CloseIcon = (p) => (<svg {...base} {...p}><path d="M6 6l12 12M18 6 6 18" /></svg>);
export const FilterIcon = (p) => (<svg {...base} {...p}><path d="M4 7h16M7 12h10M10 17h4" /></svg>);
export const PlusIcon = (p) => (<svg {...base} {...p}><path d="M12 5v14M5 12h14" /></svg>);
export const MinusIcon = (p) => (<svg {...base} {...p}><path d="M5 12h14" /></svg>);
export const CheckIcon = (p) => (<svg {...base} {...p}><path d="m5 12.5 4.5 4.5L19 7" /></svg>);
export const ArrowIcon = (p) => (<svg {...base} {...p}><path d="M5 12h14M13 6l6 6-6 6" /></svg>);
export const InstagramIcon = (p) => (
  <svg {...base} {...p}><rect x="4" y="4" width="16" height="16" rx="5" /><circle cx="12" cy="12" r="3.5" /><circle cx="16.8" cy="7.2" r=".6" fill="currentColor" /></svg>
);
export const WhatsAppIcon = (p) => (
  <svg {...base} {...p}><path d="M4 20l1.2-4.2A8 8 0 1 1 8.4 19L4 20Z" /><path d="M9 9.5c.3 2 2 3.8 4.5 4.5l1.3-1.2-1.6-1-.8.6c-.8-.4-1.4-1-1.8-1.8l.6-.8-1-1.6L9 9.5Z" /></svg>
);

export const PixIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M12 3.2 20.8 12 12 20.8 3.2 12 12 3.2Z" />
    <path d="M8.1 8.1h3.1v3.1H8.1zM12.8 8.1h3.1v3.1h-3.1zM8.1 12.8h3.1v3.1H8.1zM12.8 12.8h3.1v3.1h-3.1z" fill="currentColor" stroke="none" />
  </svg>
);
export const CardIcon = (p) => (
  <svg {...base} {...p}><rect x="2.5" y="5" width="19" height="14" rx="2" /><path d="M2.5 10h19M6.5 15h4" /></svg>
);
export const BoletoIcon = (p) => (
  <svg {...base} {...p}><path d="M5 3h14v18l-3-2-4 2-4-2-3 2V3Z" /><path d="M8 8h8M8 12h8M8 16h4" /></svg>
);
export const LockIcon = (p) => (
  <svg {...base} {...p}><rect x="4.5" y="10" width="15" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /><circle cx="12" cy="15.5" r="1.2" fill="currentColor" stroke="none" /></svg>
);
export const TruckIcon = (p) => (
  <svg {...base} {...p}><path d="M2.5 6h11v11h-11zM13.5 10h4l3 3v4h-7z" /><circle cx="7" cy="18" r="2" /><circle cx="17.5" cy="18" r="2" /></svg>
);
export const RefreshIcon = (p) => (
  <svg {...base} {...p}><path d="M20 7v5h-5" /><path d="M19 12a7 7 0 1 0-1.6 4.4" /><path d="M4 17v-5h5" /><path d="M5 12a7 7 0 0 1 1.6-4.4" /></svg>
);
export const StarIcon = (p) => (
  <svg {...base} {...p} fill="currentColor" stroke="none"><path d="m12 2.8 2.9 5.9 6.5 1-4.7 4.6 1.1 6.5-5.8-3-5.8 3 1.1-6.5L2.6 9.7l6.5-1L12 2.8Z" /></svg>
);
export const HeartIcon = (p) => (
  <svg {...base} {...p}><path d="M12 20s-7.5-4.6-7.5-9.6A4.4 4.4 0 0 1 12 7.6a4.4 4.4 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20Z" /></svg>
);
export const SearchIcon = (p) => (
  <svg {...base} {...p}><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg>
);
export const UserIcon = (p) => (
  <svg {...base} {...p}><circle cx="12" cy="8" r="4" /><path d="M4.5 20c.9-3.5 3.8-5.5 7.5-5.5s6.6 2 7.5 5.5" /></svg>
);
