import React from 'react';
import Card from '../components/Card';

function About() {
  return (
    <div className="page-grid info-grid">
      <Card eyebrow="Біз туралы" title="MindFight қандай платформа?">
        <p className="lead-text">
          MindFight - бұл quiz форматындағы зияткерлік ойындарды онлайн өткізуге арналған
          веб-платформа. Пайдаланушы өз аккаунтымен кіріп, ойынға қатыса алады, ал әкімші
          бөлек панель арқылы платформаны басқарады.
        </p>
      </Card>

      <Card eyebrow="Мақсат" title="Неге MindFight ыңғайлы">
        <ul className="feature-list">
          <li>пайдаланушы ағыны түсінікті және қарапайым;</li>
          <li>әр аккаунт тек өз деректерін көреді;</li>
          <li>ойын логикасы жүйеге кірумен қорғалған;</li>
          <li>әкімші мен қарапайым пайдаланушы интерфейсі бөлек ұйымдастырылған.</li>
        </ul>
      </Card>
    </div>
  );
}

export default About;
