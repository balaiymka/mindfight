# MindFight Quiz Battle

MindFight Quiz Battle — React + Node.js + PostgreSQL негізінде жасалған quiz платформасы. Жүйеде пайдаланушы тіркелуі, кіруі, рөлдік басқару, admin панелі, сұрақтар CRUD-ы, ойын нәтижелері, рейтинг және хабарламалар/chat мүмкіндіктері бар.

## Жоба құрылымы

```text
mindfight-react/
├── public/                    # статикалық frontend файлдар
├── src/                       # React frontend
├── server/                    # Express backend
├── database/
│   ├── migrations/            # миграция файлдары
│   └── quiz_battle_postgres.sql
├── .env.example               # environment variables үлгісі
├── .gitignore
├── package.json
├── render.yaml                # Render deploy конфигі
└── README.md
```

## Қолданылатын технологиялар

- React
- React Router
- Express
- PostgreSQL
- bcryptjs
- Render-ready configuration

## Рөлдер

- `admin`
- `user`

## Негізгі мүмкіндіктер

- пайдаланушының тіркелуі және кіруі
- admin арқылы сұрақтарды басқару
- категория бойынша quiz ойыны
- ойын нәтижесін базаға сақтау
- рейтингті автоматты есептеу
- хабарламалар жүйесі
- chat:
  - `user -> admin` хабарламалары базаға сақталады
  - `user -> user` чаттары тек localStorage ішінде сақталады

## Local іске қосу

### 1. Frontend

```bash
cd /Users/balaiymzhamaukul/Desktop/MindFight/mindfight-react
npm install
npm start
```

### 2. Backend

```bash
cd /Users/balaiymzhamaukul/Desktop/MindFight/mindfight-react/server
npm install
node server.js
```

### 3. PostgreSQL

Әдепкі local конфигурация:

- `PGHOST=localhost`
- `PGPORT=5433`
- `PGDATABASE=mindfight_quiz_battle`
- `PGUSER=postgres`
- `PGPASSWORD=...`

## Environment Variables

`.env.example` файлын көшіріп, `.env` етіп толтырыңыз.

Маңызды айнымалылар:

- `NODE_ENV`
- `PORT`
- `ALLOWED_ORIGINS`
- `DATABASE_URL`
- `PGHOST`
- `PGPORT`
- `PGDATABASE`
- `PGUSER`
- `PGPASSWORD`
- `PGSSL`
- `REACT_APP_API_URL`

## Deploy (Render мысалы)

Жоба Render-ге бейімделген. Репозиторий түбіндегі `render.yaml` қолдануға болады.

### Render орналастыру қадамдары

1. Жобаны Git репозиторийіне жүктеу.
2. Render ішінде жаңа Blueprint немесе Web Service ашу.
3. Репозиторийді қосу.
4. `render.yaml` арқылы web service және PostgreSQL базасын құру.
5. `ALLOWED_ORIGINS`, `DATABASE_URL`, `PGSSL=true` мәндерін тексеру.
6. Build аяқталғаннан кейін URL арқылы жобаны ашу.

### Build және Start

- Build command:
  `npm install && cd server && npm install && cd .. && npm run deploy:build`
- Start command:
  `npm run deploy:start`

## Серверлік жұмыс принципі

- Production режимде Express `build/` папкасын static ретінде таратады.
- API маршруттары `/api/*` ішінде қалады.
- SPA маршруттары `index.html` арқылы ашылады.
- `.env` оқылуы үшін backend ішінде custom env loader бар.

## Мәліметтер базасы

### Негізгі кестелер

- `users`
- `questions`
- `game_attempts`
- `notifications`
- `messages`
- `audit_logs`

### Миграциялар

- [001_initial_schema.sql](/Users/balaiymzhamaukul/Desktop/MindFight/mindfight-react/database/migrations/001_initial_schema.sql)
- [002_message_rules.sql](/Users/balaiymzhamaukul/Desktop/MindFight/mindfight-react/database/migrations/002_message_rules.sql)

### Инициализация

Backend қосылған кезде:

- кестелер тексеріледі/құрылады
- admin аккаунты жасалады
- seed сұрақтар енгізіледі
- хабарламалар trigger ережесі тексеріледі

## REST API

### Auth

- `POST /api/auth/register`
- `POST /api/auth/login`

### Users

- `GET /api/users/:id`
- `PATCH /api/users/:id/stats`

### Questions

- `GET /api/questions`
  - query support: `category`, `difficulty`, `page`, `limit`

### Leaderboard

- `GET /api/leaderboard/categories`

### Notifications / Chat

- `GET /api/notifications`
- `PATCH /api/notifications/:id/read`
- `GET /api/chat-users`
- `GET /api/messages/:userId`
- `POST /api/messages`

### Admin

- `GET /api/admin/users`
  - query support: `search`, `role`, `page`, `limit`
- `POST /api/admin/users`
- `PATCH /api/admin/users/:id`
- `DELETE /api/admin/users/:id`
- `GET /api/admin/questions`
  - query support: `search`, `category`, `difficulty`, `page`, `limit`
- `POST /api/admin/questions`
- `PATCH /api/admin/questions/:id`
- `DELETE /api/admin/questions/:id`
- `GET /api/admin/game-attempts`
- `GET /api/admin/logs`

## Қауіпсіздік

- парольдер `bcryptjs` арқылы hash түрінде сақталады
- қорғалған беттерге `role` тексерісі қойылған
- admin endpoint-тері `requireAdmin` арқылы қорғалған
- басқа пайдаланушының статистикасын өзгертуге тыйым салынған
- CORS `ALLOWED_ORIGINS` арқылы бапталады
- production режимде `NODE_ENV=production`
- құпия мәндер `.env.example` арқылы бөлек шығарылған

## Тестілеу

Орындалған тексерістер:

- `npm run build`
- `npm test -- --watchAll=false`
- auth flow
- admin CRUD
- рөлдік шектеулер
- leaderboard API
- notifications/chat API
- filter/pagination query support

## Қате журналы

| № | Қате сипаттамасы | Себебі | Шешімі | Күйі |
|---|---|---|---|---|
| 1 | CSS жүктелмеді | production static serve жоқ болды | Express ішінде `build/` static config қосылды | Түзетілді |
| 2 | Login server deploy-де бұзылуы мүмкін еді | env мәндері кодқа байланған | `.env.example` және env loader қосылды | Түзетілді |
| 3 | Backend тек local базаға тәуелді еді | `DATABASE_URL` қолдауы болмады | `db.js` ішінде production db config қосылды | Түзетілді |
| 4 | Search/filter/pagination API жоқ еді | тек толық тізім қайтатын | admin/questions/users endpoint-теріне query support қосылды | Түзетілді |
| 5 | Құпия мән кодта тұрды | `PGPASSWORD` default ашық болды | env-ке көшірілді | Түзетілді |

## Сынақ серверінде тексерілетін сценарийлер

- пайдаланушы тіркелуі
- пайдаланушы кіруі
- admin кіруі
- сұрақ қосу/өңдеу/жою
- quiz ойынын бастау
- нәтижені автоматты есептеу
- рейтингтің жаңаруы
- notifications/chat жұмысы
- protected route тексерісі

## Ескерту

Бұл репозиторий deploy-ready күйге келтірілді. Бірақ нақты сыртқы серверге push/deploy жасау үшін Git remote және Render/Railway аккаунты қажет.
