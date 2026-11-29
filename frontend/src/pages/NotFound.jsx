import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState.jsx';

export default function NotFound() {
  return (
    <div className="container py-5">
      <EmptyState icon="bi-compass" title="404 - Page not found" text="The page you are looking for doesn't exist or has moved.">
        <Link to="/" className="btn btn-primary">Back to home</Link>
      </EmptyState>
    </div>
  );
}
