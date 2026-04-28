import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Card from '../components/Card';
import { apiRequest } from '../utils/api';

function Home({ currentAccount }) {
  const [leaderboard, setLeaderboard] = useState([]);

  useEffect(() => {
    if (!currentAccount) {
      setLeaderboard([]);
      return;
    }

    apiRequest('/api/leaderboard/categories')
      .then((data) => setLeaderboard(data.categories || []))
      .catch(() => setLeaderboard([]));
  }, [currentAccount]);

  return (
    <div className="page-grid">
      <section className="hero-surface">
        <div className="hero-copy">
          <p className="card-eyebrow">Интеллектуалды жарыс алаңы</p>
          <h2>MindFight Quiz Battle білімді жарысқа айналдыратын онлайн платформа</h2>
          <p className="lead-text">
            Мұнда пайдаланушылар тіркеліп, жеке кабинетін ашады, категория бойынша quiz
            ойнайды, ал әкімші сұрақтар қорын, нәтижелерді және жүйелік журналды басқарады.
          </p>
          <div className="hero-actions">
            <Link to={currentAccount?.role === 'user' ? '/play' : '/auth'} className="nav-link active">
              {currentAccount?.role === 'user' ? 'Ойынды бастау' : 'Тіркелу / Кіру'}
            </Link>
            <Link to="/about" className="nav-link">
              Біз туралы
            </Link>
          </div>
        </div>

        <div className="hero-panel">
          <div className="status-badge">Тікелей ойын форматы</div>
          <div className="summary-stack">
            <p>
              <strong>Пайдаланушы:</strong> тіркелу - кіру - категория таңдау - ойын - жеке
              кабинет
            </p>
            <p>
              <strong>Әкімші:</strong> сұрақтар, пайдаланушылар, нәтижелер және журналды басқарады
            </p>
            <p>
              <strong>Хабарламалар:</strong> ойын нәтижесі мен chat бір бөлімде жиналады
            </p>
          </div>
        </div>
      </section>

      <div className="info-grid">
        <Card eyebrow="Негізгі мүмкіндіктер" title="Платформа не ұсынады">
          <ul className="feature-list">
            <li>тіркелмеген пайдаланушы жүйеге кіре алмайды;</li>
            <li>әр аккаунттың жеке кабинеті мен жеке статистикасы бар;</li>
            <li>ойын сұрақтары категория бойынша бөлінген;</li>
            <li>әкімші сұрақтарды, пайдаланушыларды және нәтижелерді бөлек басқарады;</li>
            <li>хабарламалар мен қысқа chat енді бөлек бетте қолжетімді.</li>
          </ul>
        </Card>

        <Card eyebrow="Қалай жұмыс істейді" title="Бастау үшін 3 қадам">
          <div className="steps-list">
            <div className="step-item">
              <strong>1</strong>
              <span>Аккаунт ашып, ортақ `Тіркелу / Кіру` беті арқылы жүйеге кіріңіз.</span>
            </div>
            <div className="step-item">
              <strong>2</strong>
              <span>`Ойын` бөліміне өтіп, алдымен категорияны таңдаңыз.</span>
            </div>
            <div className="step-item">
              <strong>3</strong>
              <span>Нәтижені сақтап, рейтинг пен хабарламалардан жаңартуларды көріңіз.</span>
            </div>
          </div>
        </Card>
      </div>

      {currentAccount ? (
        <Card eyebrow="Рейтинг" title="Әр категория бойынша Top 5 ойыншы">
          {leaderboard.length === 0 ? (
            <p className="lead-text">
              Әзірге рейтингке шығатын ойын нәтижелері жоқ. Бірнеше ойын ойнап көріңіз.
            </p>
          ) : (
            <div className="leaderboard-grid">
              {leaderboard.map((group) => (
                <article key={group.category} className="leaderboard-card">
                  <div className="leaderboard-head">
                    <strong>{group.category}</strong>
                    <span>Top 5</span>
                  </div>
                  <div className="leaderboard-list">
                    {group.leaders.map((leader) => (
                      <div key={`${group.category}-${leader.userId}`} className="leaderboard-row">
                        <div className="leaderboard-rank">{leader.position}</div>
                        <div className="leaderboard-player">
                          <strong>{leader.userName}</strong>
                          <span>
                            Ұпай: {leader.totalPoints} | Ойын: {leader.gamesPlayed} | Жеңіс:{' '}
                            {leader.wins}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </Card>
      ) : null}
    </div>
  );
}

export default Home;
