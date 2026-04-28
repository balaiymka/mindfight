import bcrypt from 'bcryptjs';
import cors from 'cors';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from './db.js';
import { initDb } from './initDb.js';

const app = express();
const PORT = Number(process.env.PORT || 5001);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const buildPath = path.resolve(__dirname, '../build');

const allowedOrigins = String(process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error('CORS blocked'));
    },
  })
);

app.use(express.json());

function mapUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    wins: row.wins,
    gamesPlayed: row.games_played,
  };
}

function mapQuestion(row) {
  return {
    id: row.id,
    questionText: row.question_text,
    options: [row.option_a, row.option_b, row.option_c, row.option_d],
    correctAnswer: row.correct_answer,
    category: row.category || 'Жалпы',
    difficulty: row.difficulty,
  };
}

async function writeLog(action, details, actorUserId = null, targetType = 'system', targetId = null) {
  await pool.query(
    `INSERT INTO audit_logs (actor_user_id, action, target_type, target_id, details)
     VALUES ($1, $2, $3, $4, $5)`,
    [actorUserId, action, targetType, targetId, details]
  );
}

async function createNotification(userId, title, message) {
  await pool.query(
    `INSERT INTO notifications (user_id, title, message)
     VALUES ($1, $2, $3)`,
    [userId, title, message]
  );
}

async function getUnreadCount(userId) {
  const result = await pool.query(
    `
      SELECT
        (SELECT COUNT(*)::int FROM notifications WHERE user_id = $1 AND is_read = FALSE) AS notifications_unread,
        (SELECT COUNT(*)::int FROM messages WHERE receiver_id = $1 AND is_read = FALSE) AS messages_unread
    `,
    [userId]
  );

  const row = result.rows[0] || { notifications_unread: 0, messages_unread: 0 };
  return Number(row.notifications_unread) + Number(row.messages_unread);
}

async function attachCurrentUser(req, _res, next) {
  const userId = Number(req.header('x-user-id'));

  if (!userId) {
    req.currentUser = null;
    next();
    return;
  }

  const result = await pool.query(
    `SELECT id, name, email, role, wins, games_played
     FROM users
     WHERE id = $1
     LIMIT 1`,
    [userId]
  );

  req.currentUser = result.rowCount > 0 ? mapUser(result.rows[0]) : null;
  next();
}

function requireAuth(req, res, next) {
  if (!req.currentUser) {
    return res.status(401).json({ message: 'Алдымен жүйеге кіріңіз.' });
  }

  next();
}

function requireAdmin(req, res, next) {
  if (!req.currentUser || req.currentUser.role !== 'admin') {
    return res.status(403).json({ message: 'Access denied' });
  }

  next();
}

function validatePassword(password) {
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(password);
}

app.use(attachCurrentUser);

app.get('/api/health', async (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ ok: false, message: 'Барлық өрістерді толтырыңыз.' });
  }

  if (!validatePassword(password)) {
    return res.status(400).json({
      ok: false,
      message: 'Құпиясөз кемінде 8 таңба, 1 бас әріп, 1 кіші әріп және 1 саннан тұруы керек.',
    });
  }

  const existingUser = await pool.query('SELECT id FROM users WHERE email = $1 LIMIT 1', [
    String(email).trim().toLowerCase(),
  ]);

  if (existingUser.rowCount > 0) {
    return res
      .status(409)
      .json({ ok: false, message: 'Бұл email бойынша аккаунт бұрыннан тіркелген.' });
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, 'user')`,
    [name.trim(), String(email).trim().toLowerCase(), hashedPassword]
  );

  await writeLog('user_registered', `${email} жаңа аккаунт ашты`, null, 'user');

  return res.json({
    ok: true,
    message: 'Тіркелу сәтті аяқталды. Енді жүйеге кіре аласыз.',
  });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const result = await pool.query(
    `SELECT id, name, email, password, role, wins, games_played
     FROM users
     WHERE email = $1
     LIMIT 1`,
    [String(email || '').trim().toLowerCase()]
  );

  if (result.rowCount === 0) {
    return res.status(401).json({
      ok: false,
      message: 'Мұндай пайдаланушы табылмады немесе алдымен тіркелу керек.',
    });
  }

  const user = result.rows[0];
  const isValidPassword = await bcrypt.compare(password || '', user.password);

  if (!isValidPassword) {
    return res.status(401).json({ ok: false, message: 'Құпиясөз қате.' });
  }

  await writeLog('user_login', `${user.email} жүйеге кірді`, user.id, 'user', user.id);

  return res.json({
    ok: true,
    message:
      user.role === 'admin'
        ? 'Әкімші панеліне кіру сәтті орындалды.'
        : 'Жүйеге сәтті кірдіңіз.',
    user: mapUser(user),
  });
});

app.get('/api/users/:id', async (req, res) => {
  const { id } = req.params;
  const result = await pool.query(
    `SELECT id, name, email, role, wins, games_played
     FROM users
     WHERE id = $1
     LIMIT 1`,
    [id]
  );

  if (result.rowCount === 0) {
    return res.status(404).json({ message: 'Пайдаланушы табылмады.' });
  }

  return res.json({ user: mapUser(result.rows[0]) });
});

app.get('/api/questions', requireAuth, async (req, res) => {
  const { category, difficulty, page = '1', limit = '100' } = req.query;
  const params = [];
  const conditions = [];

  if (category) {
    params.push(category);
    conditions.push(`category = $${params.length}`);
  }

  if (difficulty) {
    params.push(difficulty);
    conditions.push(`difficulty = $${params.length}`);
  }

  const pageNumber = Math.max(Number(page) || 1, 1);
  const limitNumber = Math.min(Math.max(Number(limit) || 100, 1), 100);
  const offset = (pageNumber - 1) * limitNumber;

  params.push(limitNumber);
  params.push(offset);

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await pool.query(
    `SELECT id, question_text, option_a, option_b, option_c, option_d, correct_answer, category, difficulty
     FROM questions
     ${whereClause}
     ORDER BY id DESC
     LIMIT $${params.length - 1}
     OFFSET $${params.length}`,
    params
  );

  return res.json({
    questions: result.rows.map(mapQuestion),
    pagination: {
      page: pageNumber,
      limit: limitNumber,
    },
  });
});

app.patch('/api/users/:id/stats', requireAuth, async (req, res) => {
  const { id } = req.params;
  const { score, total, category } = req.body;

  if (Number(id) !== Number(req.currentUser.id)) {
    return res.status(403).json({ message: 'Access denied' });
  }

  const numericScore = Number(score);
  const numericTotal = Number(total);
  const isWin = numericScore >= Math.ceil(numericTotal / 2);

  const result = await pool.query(
    `UPDATE users
     SET games_played = games_played + 1,
         wins = wins + $1
     WHERE id = $2
     RETURNING id, name, email, role, wins, games_played`,
    [isWin ? 1 : 0, id]
  );

  if (result.rowCount === 0) {
    return res.status(404).json({ message: 'Пайдаланушы табылмады.' });
  }

  await pool.query(
    `INSERT INTO game_attempts (user_id, category, score, total, is_win, result_label)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [id, category || 'Жалпы', numericScore, numericTotal, isWin, isWin ? 'Жеңіс' : 'Жеңіліс']
  );

  await createNotification(
    req.currentUser.id,
    'Ойын нәтижесі',
    `${category || 'Жалпы'} категориясы бойынша нәтиже: ${numericScore}/${numericTotal}. ${
      isWin ? 'Жеңіс құтты болсын.' : 'Келесі ойында сәттілік.'
    }`
  );

  await writeLog(
    'game_finished',
    `${req.currentUser.email} ${category || 'Жалпы'} категориясында ${numericScore}/${numericTotal} нәтиже көрсетті`,
    req.currentUser.id,
    'game_attempt'
  );

  return res.json({ user: mapUser(result.rows[0]) });
});

app.get('/api/leaderboard/categories', requireAuth, async (_req, res) => {
  const result = await pool.query(
    `
      WITH ranked AS (
        SELECT
          ga.category,
          u.id AS user_id,
          u.name AS user_name,
          SUM(ga.score) AS total_points,
          COUNT(ga.id) AS games_played,
          SUM(CASE WHEN ga.is_win THEN 1 ELSE 0 END) AS wins,
          ROW_NUMBER() OVER (
            PARTITION BY ga.category
            ORDER BY SUM(ga.score) DESC, SUM(CASE WHEN ga.is_win THEN 1 ELSE 0 END) DESC, COUNT(ga.id) ASC, u.name ASC
          ) AS position
        FROM game_attempts ga
        JOIN users u ON u.id = ga.user_id
        GROUP BY ga.category, u.id, u.name
      )
      SELECT * FROM ranked WHERE position <= 5
      ORDER BY category ASC, position ASC
    `
  );

  const grouped = result.rows.reduce((acc, row) => {
    const existing = acc.find((item) => item.category === row.category);
    const leader = {
      position: row.position,
      userId: row.user_id,
      userName: row.user_name,
      totalPoints: Number(row.total_points),
      gamesPlayed: Number(row.games_played),
      wins: Number(row.wins),
    };

    if (existing) {
      existing.leaders.push(leader);
    } else {
      acc.push({ category: row.category, leaders: [leader] });
    }

    return acc;
  }, []);

  return res.json({ categories: grouped });
});

app.get('/api/notifications', requireAuth, async (req, res) => {
  const result = await pool.query(
    `SELECT id, title, message, is_read, created_at
     FROM notifications
     WHERE user_id = $1
     ORDER BY created_at DESC, id DESC`,
    [req.currentUser.id]
  );

  return res.json({
    notifications: result.rows.map((row) => ({
      id: row.id,
      title: row.title,
      message: row.message,
      isRead: row.is_read,
      createdAt: row.created_at,
    })),
    unreadCount: await getUnreadCount(req.currentUser.id),
  });
});

app.patch('/api/notifications/:id/read', requireAuth, async (req, res) => {
  const { id } = req.params;

  const result = await pool.query(
    `UPDATE notifications
     SET is_read = TRUE
     WHERE id = $1 AND user_id = $2
     RETURNING id`,
    [id, req.currentUser.id]
  );

  if (result.rowCount === 0) {
    return res.status(404).json({ message: 'Хабарлама табылмады.' });
  }

  return res.json({
    ok: true,
    unreadCount: await getUnreadCount(req.currentUser.id),
  });
});

app.get('/api/chat-users', requireAuth, async (req, res) => {
  const isAdmin = req.currentUser.role === 'admin';
  const result = await pool.query(
    `SELECT id, name, email, role
     FROM users
     WHERE id <> $1
       ${isAdmin ? "AND role <> 'admin'" : ''}
     ORDER BY name ASC`,
    [req.currentUser.id]
  );

  return res.json({
    users: result.rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
    })),
  });
});

app.get('/api/messages/:userId', requireAuth, async (req, res) => {
  const targetUserId = Number(req.params.userId);

  if (!targetUserId || targetUserId === req.currentUser.id) {
    return res.status(400).json({ message: 'Қате chat пайдаланушысы таңдалды.' });
  }

  const targetUser = await pool.query(
    `SELECT id, name, role FROM users WHERE id = $1 LIMIT 1`,
    [targetUserId]
  );

  if (targetUser.rowCount === 0) {
    return res.status(404).json({ message: 'Пайдаланушы табылмады.' });
  }

  if (req.currentUser.role === 'user' && targetUser.rows[0].role !== 'admin') {
    return res.status(403).json({ message: 'Қолданушы тек әкімшіге ғана жаза алады.' });
  }

  if (req.currentUser.role === 'admin' && targetUser.rows[0].role === 'admin') {
    return res.status(403).json({ message: 'Әкімші тек пайдаланушылардың хабарларын көреді.' });
  }

  await pool.query(
    `UPDATE messages
     SET is_read = TRUE
     WHERE sender_id = $1 AND receiver_id = $2 AND is_read = FALSE`,
    [targetUserId, req.currentUser.id]
  );

  const result = await pool.query(
    `SELECT
       m.id,
       m.sender_id,
       sender.name AS sender_name,
       m.receiver_id,
       receiver.name AS receiver_name,
       m.message_text,
       m.is_read,
       m.created_at
     FROM messages m
     JOIN users sender ON sender.id = m.sender_id
     JOIN users receiver ON receiver.id = m.receiver_id
     WHERE (m.sender_id = $1 AND m.receiver_id = $2)
        OR (m.sender_id = $2 AND m.receiver_id = $1)
     ORDER BY m.created_at ASC, m.id ASC`,
    [req.currentUser.id, targetUserId]
  );

  return res.json({
    messages: result.rows.map((row) => ({
      id: row.id,
      senderId: row.sender_id,
      senderName: row.sender_name,
      receiverId: row.receiver_id,
      receiverName: row.receiver_name,
      messageText: row.message_text,
      isRead: row.is_read,
      createdAt: row.created_at,
    })),
    unreadCount: await getUnreadCount(req.currentUser.id),
  });
});

app.post('/api/messages', requireAuth, async (req, res) => {
  const receiverId = Number(req.body.receiverId);
  const messageText = String(req.body.messageText || '').trim();

  if (!receiverId || receiverId === req.currentUser.id) {
    return res.status(400).json({ message: 'Хабарламаны өзіңізге жіберуге болмайды.' });
  }

  if (!messageText) {
    return res.status(400).json({ message: 'Бос хабарлама жіберуге болмайды.' });
  }

  if (messageText.length > 500) {
    return res.status(400).json({ message: 'Хабарлама 500 таңбадан аспауы керек.' });
  }

  const receiver = await pool.query(
    `SELECT id, name, email, role FROM users WHERE id = $1 LIMIT 1`,
    [receiverId]
  );

  if (receiver.rowCount === 0) {
    return res.status(404).json({ message: 'Қабылдаушы пайдаланушы табылмады.' });
  }

  if (req.currentUser.role === 'user' && receiver.rows[0].role !== 'admin') {
    return res.status(403).json({ message: 'Қолданушы тек әкімшіге ғана хабарлама жібере алады.' });
  }

  const inserted = await pool.query(
    `INSERT INTO messages (sender_id, receiver_id, message_text)
     VALUES ($1, $2, $3)
     RETURNING id, sender_id, receiver_id, message_text, is_read, created_at`,
    [req.currentUser.id, receiverId, messageText]
  );

  await createNotification(
    receiverId,
    'Жаңа хабарлама',
    `${req.currentUser.name} сізге жаңа хабарлама жіберді.`
  );

  await writeLog(
    'message_sent',
    `${req.currentUser.email} пайдаланушы #${receiverId} адресатына хабарлама жіберді`,
    req.currentUser.id,
    'message',
    inserted.rows[0].id
  );

  return res.json({
    ok: true,
    message: {
      id: inserted.rows[0].id,
      senderId: inserted.rows[0].sender_id,
      senderName: req.currentUser.name,
      receiverId: inserted.rows[0].receiver_id,
      receiverName: receiver.rows[0].name,
      messageText: inserted.rows[0].message_text,
      isRead: inserted.rows[0].is_read,
      createdAt: inserted.rows[0].created_at,
    },
  });
});

app.get('/api/admin/users', requireAuth, requireAdmin, async (req, res) => {
  const { search = '', role = '', page = '1', limit = '100' } = req.query;
  const params = [];
  const conditions = [];

  if (search) {
    params.push(`%${String(search).trim()}%`);
    conditions.push(`(name ILIKE $${params.length} OR email ILIKE $${params.length})`);
  }

  if (role) {
    params.push(role);
    conditions.push(`role = $${params.length}`);
  }

  const pageNumber = Math.max(Number(page) || 1, 1);
  const limitNumber = Math.min(Math.max(Number(limit) || 100, 1), 100);
  const offset = (pageNumber - 1) * limitNumber;
  params.push(limitNumber);
  params.push(offset);

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await pool.query(
    `SELECT id, name, email, role, wins, games_played
     FROM users
     ${whereClause}
     ORDER BY id DESC
     LIMIT $${params.length - 1}
     OFFSET $${params.length}`,
    params
  );

  return res.json({
    users: result.rows.map(mapUser),
    pagination: {
      page: pageNumber,
      limit: limitNumber,
    },
  });
});

app.post('/api/admin/users', requireAuth, requireAdmin, async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Аты, email және құпиясөз міндетті.' });
  }

  if (!validatePassword(password)) {
    return res.status(400).json({
      message: 'Құпиясөз кемінде 8 таңба, 1 бас әріп, 1 кіші әріп және 1 саннан тұруы керек.',
    });
  }

  const existingUser = await pool.query('SELECT id FROM users WHERE email = $1 LIMIT 1', [
    String(email).trim().toLowerCase(),
  ]);

  if (existingUser.rowCount > 0) {
    return res.status(409).json({ message: 'Бұл email бар.' });
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)`,
    [name.trim(), String(email).trim().toLowerCase(), hashedPassword, role || 'user']
  );

  await writeLog(
    'admin_created_user',
    `${req.currentUser.email} ${email} аккаунтын қосты`,
    req.currentUser.id,
    'user'
  );

  return res.json({ ok: true, message: 'Пайдаланушы сәтті қосылды.' });
});

app.patch('/api/admin/users/:id', requireAuth, requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { name, email, password, role } = req.body;

  const current = await pool.query('SELECT id FROM users WHERE id = $1 LIMIT 1', [id]);

  if (current.rowCount === 0) {
    return res.status(404).json({ message: 'Пайдаланушы табылмады.' });
  }

  if (password) {
    if (!validatePassword(password)) {
      return res.status(400).json({
        message: 'Құпиясөз кемінде 8 таңба, 1 бас әріп, 1 кіші әріп және 1 саннан тұруы керек.',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await pool.query(
      `UPDATE users
       SET name = $1, email = $2, role = $3, password = $4
       WHERE id = $5`,
      [name.trim(), String(email).trim().toLowerCase(), role || 'user', hashedPassword, id]
    );
  } else {
    await pool.query(
      `UPDATE users
       SET name = $1, email = $2, role = $3
       WHERE id = $4`,
      [name.trim(), String(email).trim().toLowerCase(), role || 'user', id]
    );
  }

  await writeLog(
    'admin_updated_user',
    `${req.currentUser.email} пайдаланушы #${id} жаңартты`,
    req.currentUser.id,
    'user',
    Number(id)
  );

  return res.json({ ok: true, message: 'Пайдаланушы жаңартылды.' });
});

app.delete('/api/admin/users/:id', requireAuth, requireAdmin, async (req, res) => {
  const { id } = req.params;

  if (Number(id) === Number(req.currentUser.id)) {
    return res.status(400).json({ message: 'Өзіңізді жоя алмайсыз.' });
  }

  await pool.query('DELETE FROM users WHERE id = $1', [id]);
  await writeLog(
    'admin_deleted_user',
    `${req.currentUser.email} пайдаланушы #${id} жойды`,
    req.currentUser.id,
    'user',
    Number(id)
  );

  return res.json({ ok: true, message: 'Пайдаланушы жойылды.' });
});

app.get('/api/admin/questions', requireAuth, requireAdmin, async (req, res) => {
  const { search = '', category = '', difficulty = '', page = '1', limit = '100' } = req.query;
  const params = [];
  const conditions = [];

  if (search) {
    params.push(`%${String(search).trim()}%`);
    conditions.push(`question_text ILIKE $${params.length}`);
  }

  if (category) {
    params.push(category);
    conditions.push(`category = $${params.length}`);
  }

  if (difficulty) {
    params.push(difficulty);
    conditions.push(`difficulty = $${params.length}`);
  }

  const pageNumber = Math.max(Number(page) || 1, 1);
  const limitNumber = Math.min(Math.max(Number(limit) || 100, 1), 100);
  const offset = (pageNumber - 1) * limitNumber;
  params.push(limitNumber);
  params.push(offset);

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await pool.query(
    `SELECT id, question_text, option_a, option_b, option_c, option_d, correct_answer, category, difficulty
     FROM questions
     ${whereClause}
     ORDER BY id DESC
     LIMIT $${params.length - 1}
     OFFSET $${params.length}`,
    params
  );

  return res.json({
    questions: result.rows.map(mapQuestion),
    pagination: {
      page: pageNumber,
      limit: limitNumber,
    },
  });
});

app.post('/api/admin/questions', requireAuth, requireAdmin, async (req, res) => {
  const {
    questionText,
    optionA,
    optionB,
    optionC,
    optionD,
    correctAnswer,
    category,
    difficulty,
  } = req.body;

  await pool.query(
    `INSERT INTO questions (
      question_text, option_a, option_b, option_c, option_d, correct_answer, category, difficulty
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [questionText, optionA, optionB, optionC, optionD, correctAnswer, category, difficulty]
  );

  await writeLog(
    'admin_created_question',
    `${req.currentUser.email} жаңа сұрақ қосты`,
    req.currentUser.id,
    'question'
  );

  return res.json({ ok: true, message: 'Сұрақ сәтті қосылды.' });
});

app.patch('/api/admin/questions/:id', requireAuth, requireAdmin, async (req, res) => {
  const { id } = req.params;
  const {
    questionText,
    optionA,
    optionB,
    optionC,
    optionD,
    correctAnswer,
    category,
    difficulty,
  } = req.body;

  await pool.query(
    `UPDATE questions
     SET question_text = $1,
         option_a = $2,
         option_b = $3,
         option_c = $4,
         option_d = $5,
         correct_answer = $6,
         category = $7,
         difficulty = $8
     WHERE id = $9`,
    [questionText, optionA, optionB, optionC, optionD, correctAnswer, category, difficulty, id]
  );

  await writeLog(
    'admin_updated_question',
    `${req.currentUser.email} сұрақ #${id} жаңартты`,
    req.currentUser.id,
    'question',
    Number(id)
  );

  return res.json({ ok: true, message: 'Сұрақ жаңартылды.' });
});

app.delete('/api/admin/questions/:id', requireAuth, requireAdmin, async (req, res) => {
  const { id } = req.params;
  await pool.query('DELETE FROM questions WHERE id = $1', [id]);
  await writeLog(
    'admin_deleted_question',
    `${req.currentUser.email} сұрақ #${id} жойды`,
    req.currentUser.id,
    'question',
    Number(id)
  );

  return res.json({ ok: true, message: 'Сұрақ жойылды.' });
});

app.get('/api/admin/game-attempts', requireAuth, requireAdmin, async (_req, res) => {
  const result = await pool.query(
    `SELECT
       ga.id,
       u.name AS user_name,
       ga.category,
       ga.score,
       ga.total,
       ga.is_win,
       TO_CHAR(ga.played_at, 'YYYY-MM-DD HH24:MI') AS played_at
     FROM game_attempts ga
     JOIN users u ON u.id = ga.user_id
     ORDER BY ga.played_at DESC, ga.id DESC`
  );

  return res.json({
    attempts: result.rows.map((row) => ({
      id: row.id,
      userName: row.user_name,
      category: row.category,
      score: row.score,
      total: row.total,
      isWin: row.is_win,
      playedAt: row.played_at,
    })),
  });
});

app.get('/api/admin/logs', requireAuth, requireAdmin, async (_req, res) => {
  const result = await pool.query(
    `SELECT id, action, details, TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI') AS created_at
     FROM audit_logs
     ORDER BY created_at DESC, id DESC`
  );

  return res.json({
    logs: result.rows.map((row) => ({
      id: row.id,
      action: row.action,
      details: row.details,
      createdAt: row.created_at,
    })),
  });
});

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(buildPath));

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) {
      next();
      return;
    }

    res.sendFile(path.join(buildPath, 'index.html'));
  });
}

initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`MindFight server is running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Server startup failed:', error);
    process.exit(1);
  });
