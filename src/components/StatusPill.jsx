import { CheckCircle2, CircleX, Clock3 } from "lucide-react";

export default function StatusPill({ status }) {
  const className = status.toLowerCase().replaceAll(" ", "-");
  return (
    <span className={`status-pill ${className}`}>
      {status === "Completed" ? (
        <CheckCircle2 size={13} />
      ) : status === "Cancelled" || status === "Out of stock" ? (
        <CircleX size={13} />
      ) : (
        <Clock3 size={13} />
      )}
      {status}
    </span>
  );
}
