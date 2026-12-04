import { Link } from 'react-router-dom';
import { Empty } from '../components/ui';

export default function NotFound() {
  return <div className="container"><Empty title="Page not found">The page you are looking for does not exist.<br /><br /><Link to="/" className="btn">Back to the shop</Link></Empty></div>;
}
