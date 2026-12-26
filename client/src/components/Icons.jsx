export function BrandIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="2" y="2.5" width="4.5" height="11" rx="1" fill="currentColor" />
      <rect x="8.5" y="2.5" width="5.5" height="4.5" rx="1" fill="currentColor" opacity="0.82" />
      <rect x="8.5" y="8.5" width="5.5" height="5" rx="1" fill="currentColor" opacity="0.58" />
    </svg>
  );
}

export function DashboardIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="1.75" y="1.75" width="5.25" height="5.25" rx="1" stroke="currentColor" strokeWidth="1.4" />
      <rect x="9" y="1.75" width="5.25" height="3.25" rx="1" stroke="currentColor" strokeWidth="1.4" />
      <rect x="9" y="7" width="5.25" height="7.25" rx="1" stroke="currentColor" strokeWidth="1.4" />
      <rect x="1.75" y="9" width="5.25" height="5.25" rx="1" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

export function BoardIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="1.75" y="2.25" width="3.5" height="11.5" rx="0.8" stroke="currentColor" strokeWidth="1.4" />
      <rect x="6.25" y="2.25" width="3.5" height="8" rx="0.8" stroke="currentColor" strokeWidth="1.4" />
      <rect x="10.75" y="2.25" width="3.5" height="10" rx="0.8" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

export function ListIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.5 4h11M2.5 8h11M2.5 12h11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function PlusIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

export function SearchIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function EditIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M11.3 2.5a1.5 1.5 0 0 1 2.1 2.1L5.2 12.8 2 14l1.2-3.2 8.1-8.3Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TrashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M2.5 4.25h11M6 4.25V2.75a.75.75 0 0 1 .75-.75h2.5a.75.75 0 0 1 .75.75v1.5M4.25 4.25l.6 9a1 1 0 0 0 1 .95h4.3a1 1 0 0 0 1-.95l.6-9"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function InboxIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M3 11.5L5.2 4.5a1 1 0 0 1 .96-.7h7.68a1 1 0 0 1 .96.7l2.2 7v4a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-4Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M3 11.5h4.2l1.2 2h3.2l1.2-2H17"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SortArrowIcon({ order }) {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      {order === "asc" ? (
        <path d="M8 13V3M4.5 6.5L8 3l3.5 3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="M8 3v10M4.5 9.5L8 13l3.5-3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}
