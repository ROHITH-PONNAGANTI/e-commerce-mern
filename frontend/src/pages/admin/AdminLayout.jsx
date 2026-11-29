import { NavLink, Outlet } from 'react-router-dom';

const LINKS = [
  ['/admin', 'bi-speedometer2', 'Dashboard', true],
  ['/admin/products', 'bi-box-seam', 'Products', false],
  ['/admin/orders', 'bi-receipt', 'Orders', false],
  ['/admin/inventory', 'bi-clipboard-data', 'Inventory', false],
];

export default function AdminLayout() {
  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <div className="row g-4">
        <aside className="col-lg-2">
          <div className="card border-0 shadow-sm">
            <div className="card-body p-2">
              <div className="small text-uppercase text-muted fw-semibold px-2 pt-1 pb-2 d-none d-lg-block">Admin panel</div>
              <nav className="nav admin-nav flex-row flex-lg-column flex-nowrap overflow-auto gap-1">
                {LINKS.map(([to, icon, label, end]) => (
                  <NavLink key={to} to={to} end={end} className="nav-link text-nowrap">
                    <i className={`bi ${icon}`}></i>{label}
                  </NavLink>
                ))}
              </nav>
            </div>
          </div>
        </aside>
        <section className="col-lg-10"><Outlet /></section>
      </div>
    </div>
  );
}
