import React from 'react';
import { Link, NavLink } from 'react-router-dom';

const userNavigationItems = [
  { to: '/', label: 'Басты бет', end: true },
  { to: '/about', label: 'Біз туралы' },
  { to: '/contact', label: 'Байланыс' },
  { to: '/play', label: 'Ойын' },
  { to: '/profile', label: 'Жеке кабинет' },
];

const adminNavigationItems = [
  { to: '/admin/users', label: 'Пайдаланушылар' },
  { to: '/admin/questions', label: 'Сұрақтар' },
  { to: '/admin/results', label: 'Нәтижелер' },
  { to: '/admin/logs', label: 'Бақылау журналы' },
];

function Header({ currentAccount, onLogout, unreadCount = 0 }) {
  const isAdmin = currentAccount?.role === 'admin';
  const isUser = currentAccount?.role === 'user';
  const navigationItems = isAdmin ? adminNavigationItems : userNavigationItems;

  return (
    <header
      className={`site-header ${isAdmin ? 'site-header-admin' : ''} ${
        isUser ? 'site-header-user' : ''
      }`.trim()}
    >
      <Link
        to={isAdmin ? '/admin/users' : '/'}
        className={`brand-block brand-link ${isAdmin ? 'brand-block-admin' : ''} ${
          isUser ? 'brand-block-user' : ''
        }`.trim()}
      >
        <div className="brand-copy">
          <p className="brand-tag">Онлайн Quiz Платформасы</p>
          <h1>MindFight Quiz Battle</h1>
        </div>
      </Link>

      <nav
        className={`${isAdmin ? 'site-nav site-nav-admin' : 'site-nav'} ${
          isUser ? 'site-nav-user' : ''
        }`.trim()}
        aria-label="Негізгі навигация"
      >
        {navigationItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              isActive
                ? `nav-link ${isAdmin ? 'nav-link-compact' : ''} active`.trim()
                : `nav-link ${isAdmin ? 'nav-link-compact' : ''}`.trim()
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div
        className={`header-actions ${isAdmin ? 'header-actions-admin' : ''} ${
          isUser ? 'header-actions-user' : ''
        }`.trim()}
      >
        {currentAccount ? (
          <>
            <Link
              to="/notifications"
              className={`nav-link nav-link-with-badge ${
                isAdmin || isUser ? 'nav-link-compact' : ''
              }`.trim()}
            >
              {isAdmin ? 'Хабарламалар' : isUser ? 'Хабарламалар' : 'Хабарламалар'}
              {unreadCount > 0 ? <span className="nav-badge">{unreadCount}</span> : null}
            </Link>
            <span
              className={`header-user ${isAdmin ? 'header-user-admin' : ''} ${
                isUser ? 'header-user-user' : ''
              }`.trim()}
            >
              {isAdmin ? `Admin: ${currentAccount.name}` : currentAccount.name}
            </span>
            <button type="button" className="nav-link nav-button nav-link-accent" onClick={onLogout}>
              Шығу
            </button>
          </>
        ) : (
          <Link to="/auth" className="nav-link nav-link-accent active">
            Тіркелу / Кіру
          </Link>
        )}
      </div>
    </header>
  );
}

export default Header;
