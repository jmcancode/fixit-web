// Stroke icons. Category icons are named in the checklist content
// (checklist.categories[].icon), so new categories can reuse these.
const PATHS = {
  drop: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z',
  roller: 'M4 4h13v5H4zM17 6.5h3v5h-8v2.5M10.5 14h3v7h-3z',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7l1-8z',
  house: 'M3 11l9-7 9 7M5 9.5V20h14V9.5M10 20v-5h4v5',
  door: 'M6 3h12v18H6zM14.5 12h.01M3 21h18',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  arrowLeft: 'M19 12H5M11 6l-6 6 6 6',
  arrowUpRight: 'M7 17L17 7M9 7h8v8',
  plus: 'M12 5v14M5 12h14',
  pin: 'M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  shield: 'M12 3l7 3v5.5c0 4.4-3 8.3-7 9.5-4-1.2-7-5.1-7-9.5V6l7-3zM9 12l2 2 4-4',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  phone:
    'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  instagram:
    'M7.5 3h9A4.5 4.5 0 0 1 21 7.5v9a4.5 4.5 0 0 1-4.5 4.5h-9A4.5 4.5 0 0 1 3 16.5v-9A4.5 4.5 0 0 1 7.5 3zM12 8.3a3.7 3.7 0 1 0 0 7.4 3.7 3.7 0 0 0 0-7.4zM17.2 6.9h.01',
  linkedin:
    'M4.5 9H7v11H4.5zM5.75 4.6a1.45 1.45 0 1 0 0 2.9 1.45 1.45 0 0 0 0-2.9zM10 20V9h2.4v1.5A3.3 3.3 0 0 1 15.4 9C18 9 19 10.7 19 13.4V20h-2.5v-5.9c0-1.6-.6-2.6-2-2.6s-2 1-2 2.6V20z',
  youtube:
    'M21.5 7.9a2.6 2.6 0 0 0-1.8-1.8C18 5.6 12 5.6 12 5.6s-6 0-7.7.5A2.6 2.6 0 0 0 2.5 7.9 27 27 0 0 0 2 12a27 27 0 0 0 .5 4.1 2.6 2.6 0 0 0 1.8 1.8c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.6 2.6 0 0 0 1.8-1.8A27 27 0 0 0 22 12a27 27 0 0 0-.5-4.1zM10.2 14.9V9.1l5 2.9z',
};

export default function Icon({ name, size = 18, strokeWidth = 2, className }) {
  const d = PATHS[name] || PATHS.check;
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}
