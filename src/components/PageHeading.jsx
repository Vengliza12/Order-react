import { Plus } from "lucide-react";

export default function PageHeading({
  title,
  subtitle,
  actionLabel,
  onAction,
}) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">STORE MANAGEMENT</div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {actionLabel && (
        <button className="primary-button" onClick={onAction} aria-label={actionLabel}>
          <Plus size={17} />
          {actionLabel}
        </button>
      )}
    </div>
  );
}
