export default function EmptyState({ icon = 'bi-inbox', title, text, children }) {
  return (
    <div className="text-center py-5 px-3">
      <i className={`bi ${icon} display-3 text-secondary opacity-50`}></i>
      <h4 className="mt-3">{title}</h4>
      {text && <p className="text-muted mb-3">{text}</p>}
      {children}
    </div>
  );
}
