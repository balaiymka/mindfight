import bcrypt from 'bcryptjs';
import { pool } from './db.js';

export async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(120) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'user',
      wins INTEGER DEFAULT 0,
      games_played INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await pool.query(`ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;`);
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS wins INTEGER DEFAULT 0;`);
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS games_played INTEGER DEFAULT 0;`);
  await pool.query(`UPDATE users SET role = 'user' WHERE role IN ('student', 'teacher', 'player');`);
  await pool.query(`
    ALTER TABLE users
    ADD CONSTRAINT users_role_check CHECK (role IN ('user', 'admin'));
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS questions (
      id SERIAL PRIMARY KEY,
      question_text TEXT NOT NULL,
      option_a VARCHAR(255) NOT NULL,
      option_b VARCHAR(255) NOT NULL,
      option_c VARCHAR(255) NOT NULL,
      option_d VARCHAR(255) NOT NULL,
      correct_answer VARCHAR(255) NOT NULL,
      category VARCHAR(100) NOT NULL DEFAULT 'Жалпы',
      difficulty VARCHAR(20) NOT NULL DEFAULT 'Орташа',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS game_attempts (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      category VARCHAR(100) NOT NULL DEFAULT 'Жалпы',
      score INTEGER NOT NULL,
      total INTEGER NOT NULL,
      is_win BOOLEAN NOT NULL DEFAULT FALSE,
      played_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await pool.query(`
    ALTER TABLE game_attempts
    ADD COLUMN IF NOT EXISTS category VARCHAR(100) NOT NULL DEFAULT 'Жалпы';
  `);
  await pool.query(`
    ALTER TABLE game_attempts
    ADD COLUMN IF NOT EXISTS is_win BOOLEAN NOT NULL DEFAULT FALSE;
  `);
  await pool.query(`
    ALTER TABLE game_attempts
    ADD COLUMN IF NOT EXISTS played_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
  `);
  await pool.query(`
    UPDATE game_attempts
    SET played_at = COALESCE(played_at, created_at, CURRENT_TIMESTAMP)
    WHERE played_at IS NULL;
  `);
  await pool.query(`
    UPDATE game_attempts
    SET is_win = CASE
      WHEN result_label IS NOT NULL AND LOWER(result_label) IN ('win', 'жеңіс', 'winner') THEN TRUE
      ELSE is_win
    END
    WHERE result_label IS NOT NULL;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS notifications (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title VARCHAR(150) NOT NULL,
      message TEXT NOT NULL,
      is_read BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS messages (
      id SERIAL PRIMARY KEY,
      sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      receiver_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      message_text VARCHAR(500) NOT NULL,
      is_read BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await pool.query(`
    CREATE OR REPLACE FUNCTION enforce_admin_inbox_messages()
    RETURNS TRIGGER AS $$
    DECLARE
      sender_role VARCHAR(20);
      receiver_role VARCHAR(20);
    BEGIN
      SELECT role INTO sender_role FROM users WHERE id = NEW.sender_id;
      SELECT role INTO receiver_role FROM users WHERE id = NEW.receiver_id;

      IF sender_role IS DISTINCT FROM 'user' OR receiver_role IS DISTINCT FROM 'admin' THEN
        RAISE EXCEPTION 'messages кестесіне тек user -> admin хабарламалары ғана сақталады';
      END IF;

      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
  `);

  await pool.query(`DROP TRIGGER IF EXISTS messages_admin_inbox_only ON messages;`);
  await pool.query(`
    CREATE TRIGGER messages_admin_inbox_only
    BEFORE INSERT OR UPDATE ON messages
    FOR EACH ROW
    EXECUTE FUNCTION enforce_admin_inbox_messages();
  `);

  await pool.query(`
    DELETE FROM messages m
    USING users sender, users receiver
    WHERE m.sender_id = sender.id
      AND m.receiver_id = receiver.id
      AND (sender.role <> 'user' OR receiver.role <> 'admin');
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id SERIAL PRIMARY KEY,
      action VARCHAR(100) NOT NULL,
      details TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const existingUsers = await pool.query('SELECT id, password FROM users');

  for (const user of existingUsers.rows) {
    if (!user.password.startsWith('$2')) {
      const hashedPassword = await bcrypt.hash(user.password, 10);
      await pool.query('UPDATE users SET password = $1 WHERE id = $2', [
        hashedPassword,
        user.id,
      ]);
    }
  }

  const hashedAdminPassword = await bcrypt.hash('admin123', 10);
  await pool.query(
    `
      INSERT INTO users (name, email, password, role)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (email)
      DO UPDATE SET
        name = EXCLUDED.name,
        password = EXCLUDED.password,
        role = EXCLUDED.role
    `,
    ['Әкімші', 'admin@mindfight.kz', hashedAdminPassword, 'admin']
  );

  const questionCount = await pool.query('SELECT COUNT(*)::int AS count FROM questions');

  if (questionCount.rows[0].count === 0) {
    await pool.query(`
      INSERT INTO questions (
        question_text,
        option_a,
        option_b,
        option_c,
        option_d,
        correct_answer,
        category,
        difficulty
      ) VALUES
      (
        'React қосымшасында маршруттарды басқару үшін қай кітапхана қолданылады?',
        'Redux',
        'React Router',
        'Axios',
        'Jest',
        'React Router',
        'IT',
        'Орташа'
      ),
      (
        'Quiz Battle жүйесінде дұрыс жауапты тексеретін өріс қалай аталады?',
        'winner_id',
        'question_text',
        'correct_answer',
        'player1_id',
        'correct_answer',
        'Жалпы білім',
        'Жеңіл'
      ),
      (
        'Ойын мен сұрақтардың байланысын сақтау үшін қай кесте тиімді?',
        'Users',
        'Games',
        'GameRounds',
        'ResultsOnly',
        'GameRounds',
        'Логика',
        'Күрделі'
      );
    `);
  }
}
