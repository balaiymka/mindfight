import React from 'react';
import { Link } from 'react-router-dom';
import Card from '../components/Card';

function NotFound() {
  return (
    <Card className="not-found-card" eyebrow="404" title="Бет табылмады">
      <p className="lead-text">
        Енгізілген маршрут қате немесе мұндай бет жоба ішінде қарастырылмаған.
      </p>
      <Link to="/" className="inline-link">
        Басты бетке қайту
      </Link>
    </Card>
  );
}

export default NotFound;