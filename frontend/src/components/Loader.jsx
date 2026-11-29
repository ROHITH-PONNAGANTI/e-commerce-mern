export default function Loader({ text = 'Loading...', className = 'py-5' }) {
  return (
    <div className={`d-flex flex-column align-items-center justify-content-center text-muted ${className}`}>
      <div className="spinner-border text-primary mb-2" role="status" aria-hidden="true"></div>
      <span>{text}</span>
    </div>
  );
}
