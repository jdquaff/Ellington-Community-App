import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <section className="card pad center">
      <h2>That page wandered off</h2>
      <p className="muted">It may have moved. Try the home screen.</p>
      <Link className="btn" to="/">
        Back home
      </Link>
    </section>
  );
}
