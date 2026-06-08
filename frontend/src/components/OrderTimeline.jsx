import StatusBadge from "./StatusBadge.jsx";

function formatDateTime(value) {
  if (!value) {
    return "-";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function OrderTimeline({ histories = [] }) {
  if (!histories.length) {
    return (
      <div className="state-box compact-state">
        <p>Order timeline is not available yet.</p>
      </div>
    );
  }

  return (
    <ol className="order-timeline">
      {histories.map((history, index) => (
        <li key={history.id || `${history.status}-${index}`}>
          <div className="timeline-marker" />
          <div>
            <StatusBadge
              status={
                history.status ||
                history.order_status ||
                history.new_status ||
                history.to_status ||
                history.current_status
              }
            />
            <p>
              {history.note ||
                history.description ||
                history.message ||
                "Order status was updated."}
            </p>
            <time>{formatDateTime(history.created_at)}</time>
          </div>
        </li>
      ))}
    </ol>
  );
}

export default OrderTimeline;
export { formatDateTime };
