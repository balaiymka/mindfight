import React from 'react';
import Card from '../components/Card';

function Contact() {
  return (
    <div className="page-grid info-grid">
      <Card eyebrow="Байланыс" title="Бізбен хабарласыңыз">
        <div className="summary-stack">
          <p>
            <strong>Email:</strong> support@mindfight.kz
          </p>
          <p>
            <strong>Телефон:</strong> +7 700 123 45 67
          </p>
          <p>
            <strong>Telegram:</strong> @mindfight_help
          </p>
        </div>
      </Card>

      <Card eyebrow="Қолдау" title="Көмек керек болса">
        <p className="lead-text">
          Тіркелу, кіру немесе ойын барысына қатысты сұрақтар туындаса, біздің қолдау
          қызметіне жазыңыз. Біз пайдаланушыларға жылдам жауап беруге тырысамыз.
        </p>
      </Card>
    </div>
  );
}

export default Contact;
