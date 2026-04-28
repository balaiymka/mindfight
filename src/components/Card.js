import React from 'react';

function Card({ title, eyebrow, children, className = '' }) {
  return (
    <section className={`card reusable-card ${className}`.trim()}>
      {eyebrow ? <p className="card-eyebrow">{eyebrow}</p> : null}
      {title ? <h2>{title}</h2> : null}
      {children}
    </section>
  );
}

export default Card;
