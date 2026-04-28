import React from 'react';
import Card from '../components/Card';

function Profile({ currentAccount }) {
  return (
    <div className="page-grid">
      <Card eyebrow="Жеке кабинет" title={`${currentAccount.name} аккаунты`}>
        <p className="lead-text">
          Бұл бет тек сіздің жеке аккаунтыңызға тиесілі. Мұнда атыңыз, логиніңіз және ойын
          бойынша жеке статистикаңыз көрсетіледі.
        </p>
      </Card>

      <div className="info-grid">
        <Card eyebrow="Аккаунт" title="Жеке мәліметтер">
          <div className="summary-stack">
            <p>
              <strong>Аты:</strong> {currentAccount.name}
            </p>
            <p>
              <strong>Email:</strong> {currentAccount.email}
            </p>
            <p>
              <strong>Рөл:</strong> пайдаланушы
            </p>
          </div>
        </Card>

        <Card eyebrow="Статистика" title="Ойын нәтижелері">
          <div className="summary-stack">
            <p>
              <strong>Ойнаған ойындары:</strong> {currentAccount.gamesPlayed}
            </p>
            <p>
              <strong>Жеңісті ойындары:</strong> {currentAccount.wins}
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default Profile;
