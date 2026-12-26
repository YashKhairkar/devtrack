import { InboxIcon } from "./Icons.jsx";

export function EmptyState({ title, description, actions }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon" aria-hidden="true">
        <InboxIcon />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      {actions && <div className="empty-state-actions">{actions}</div>}
    </div>
  );
}
