DROP TABLE IF EXISTS game_rounds;
DROP TABLE IF EXISTS games;
DROP TABLE IF EXISTS questions;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(120) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'admin')),
  wins INTEGER DEFAULT 0,
  games_played INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE questions (
  id SERIAL PRIMARY KEY,
  question_text TEXT NOT NULL,
  option_a VARCHAR(255) NOT NULL,
  option_b VARCHAR(255) NOT NULL,
  option_c VARCHAR(255) NOT NULL,
  option_d VARCHAR(255) NOT NULL,
  correct_answer CHAR(1) NOT NULL CHECK (correct_answer IN ('A', 'B', 'C', 'D')),
  difficulty VARCHAR(20) NOT NULL
);

CREATE TABLE games (
  id SERIAL PRIMARY KEY,
  player1_id INTEGER NOT NULL REFERENCES users(id),
  player2_id INTEGER NOT NULL REFERENCES users(id),
  winner_id INTEGER REFERENCES users(id),
  status VARCHAR(20) NOT NULL CHECK (status IN ('waiting', 'active', 'finished')),
  started_at TIMESTAMP,
  finished_at TIMESTAMP
);

CREATE TABLE game_rounds (
  id SERIAL PRIMARY KEY,
  game_id INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  question_id INTEGER NOT NULL REFERENCES questions(id),
  round_number INTEGER NOT NULL,
  player1_answer CHAR(1) CHECK (player1_answer IN ('A', 'B', 'C', 'D')),
  player2_answer CHAR(1) CHECK (player2_answer IN ('A', 'B', 'C', 'D')),
  player1_score INTEGER DEFAULT 0,
  player2_score INTEGER DEFAULT 0,
  UNIQUE (game_id, round_number)
);

INSERT INTO questions (
  question_text,
  option_a,
  option_b,
  option_c,
  option_d,
  correct_answer,
  difficulty
) VALUES
  (
    'React Router қандай мақсатта қолданылады?',
    'Деректер базасын баптау үшін',
    'Маршруттарды басқару үшін',
    'Суреттерді өңдеу үшін',
    'Құпиясөзді шифрлау үшін',
    'B',
    'Жеңіл'
  ),
  (
    'Quiz Battle жүйесінде ойын мен сұрақ байланысын қай кесте сақтайды?',
    'Users',
    'GameRounds',
    'Games',
    'OnlyScores',
    'B',
    'Орташа'
  );
