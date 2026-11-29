export default function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;
  const nums = [];
  for (let i = 1; i <= pages; i += 1) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i);
    else if (nums[nums.length - 1] !== '...') nums.push('...');
  }
  return (
    <nav aria-label="Pagination" className="d-flex justify-content-center mt-4">
      <ul className="pagination flex-wrap mb-0">
        <li className={`page-item ${page === 1 ? 'disabled' : ''}`}>
          <button className="page-link" onClick={() => onChange(page - 1)} aria-label="Previous"><i className="bi bi-chevron-left"></i></button>
        </li>
        {nums.map((n, idx) =>
          n === '...' ? (
            <li key={`gap-${idx}`} className="page-item disabled"><span className="page-link">…</span></li>
          ) : (
            <li key={n} className={`page-item ${n === page ? 'active' : ''}`}>
              <button className="page-link" onClick={() => onChange(n)}>{n}</button>
            </li>
          )
        )}
        <li className={`page-item ${page === pages ? 'disabled' : ''}`}>
          <button className="page-link" onClick={() => onChange(page + 1)} aria-label="Next"><i className="bi bi-chevron-right"></i></button>
        </li>
      </ul>
    </nav>
  );
}
