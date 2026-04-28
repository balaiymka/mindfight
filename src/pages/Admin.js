import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Card from '../components/Card';
import Button from '../components/Button';
import { apiRequest } from '../utils/api';

const emptyUserForm = {
  name: '',
  email: '',
  password: '',
  role: 'user',
};

const emptyQuestionForm = {
  questionText: '',
  optionA: '',
  optionB: '',
  optionC: '',
  optionD: '',
  correctAnswer: '',
  category: 'Жалпы',
  difficulty: 'Орташа',
};

function Admin({
  currentAccount,
  section = 'users',
  onCreateUser,
  onUpdateUser,
  onDeleteUser,
  onCreateQuestion,
  onUpdateQuestion,
  onDeleteQuestion,
}) {
  const [users, setUsers] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [results, setResults] = useState([]);
  const [logs, setLogs] = useState([]);
  const [userForm, setUserForm] = useState(emptyUserForm);
  const [questionForm, setQuestionForm] = useState(emptyQuestionForm);
  const [editingUserId, setEditingUserId] = useState(null);
  const [editingQuestionId, setEditingQuestionId] = useState(null);
  const [message, setMessage] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  const loadDashboardData = useCallback(async () => {
    setMessage('');

    try {
      if (section === 'users') {
        const data = await apiRequest('/api/admin/users');
        setUsers(data.users || []);
      }

      if (section === 'questions') {
        const data = await apiRequest('/api/admin/questions');
        setQuestions(data.questions || []);
      }

      if (section === 'results') {
        const data = await apiRequest('/api/admin/game-attempts');
        setResults(data.attempts || []);
      }

      if (section === 'logs') {
        const data = await apiRequest('/api/admin/logs');
        setLogs(data.logs || []);
      }
    } catch (error) {
      setMessage(error.message);
    }
  }, [section]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesSearch =
        user.name.toLowerCase().includes(userSearch.toLowerCase()) ||
        user.email.toLowerCase().includes(userSearch.toLowerCase());
      const matchesRole = roleFilter === 'all' ? true : user.role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [users, userSearch, roleFilter]);

  const handleUserSubmit = async (event) => {
    event.preventDefault();
    setMessage('');

    try {
      if (editingUserId) {
        await onUpdateUser(editingUserId, userForm);
        setMessage('Пайдаланушы жаңартылды.');
      } else {
        await onCreateUser(userForm);
        setMessage('Пайдаланушы сәтті қосылды.');
      }

      setUserForm(emptyUserForm);
      setEditingUserId(null);
      loadDashboardData();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const handleQuestionSubmit = async (event) => {
    event.preventDefault();
    setMessage('');

    try {
      if (editingQuestionId) {
        await onUpdateQuestion(editingQuestionId, questionForm);
        setMessage('Сұрақ жаңартылды.');
      } else {
        await onCreateQuestion(questionForm);
        setMessage('Сұрақ сәтті қосылды.');
      }

      setQuestionForm(emptyQuestionForm);
      setEditingQuestionId(null);
      loadDashboardData();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const startEditUser = (user) => {
    setEditingUserId(user.id);
    setUserForm({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role,
    });
  };

  const startEditQuestion = (question) => {
    setEditingQuestionId(question.id);
    setQuestionForm({
      questionText: question.questionText,
      optionA: question.options[0],
      optionB: question.options[1],
      optionC: question.options[2],
      optionD: question.options[3],
      correctAnswer: question.correctAnswer,
      category: question.category,
      difficulty: question.difficulty,
    });
  };

  const renderUsersSection = () => (
    <>
      <Card className="admin-dark-card admin-form-card" eyebrow="Пайдаланушылар" title="Қосу және рөлін басқару">
        <div className="admin-card-head">
          <div>
            <strong>{editingUserId ? 'Пайдаланушыны өңдеу' : 'Қолданушы жасау'}</strong>
            <p>Жаңа пайдаланушы құрып, қажет болса рөлін бірден өзгерте аласыз.</p>
          </div>
          <span className="admin-pill-badge">
            {editingUserId ? 'Пайдаланушыны жаңарту' : 'Қолданушы жасау'}
          </span>
        </div>
        <form className="demo-form" onSubmit={handleUserSubmit}>
          <div className="field-grid admin-user-grid">
            <label className="field">
              <span>Аты</span>
              <input
                type="text"
                value={userForm.name}
                onChange={(event) => setUserForm((prev) => ({ ...prev, name: event.target.value }))}
                required
              />
            </label>
            <label className="field">
              <span>Email</span>
              <input
                type="email"
                value={userForm.email}
                onChange={(event) => setUserForm((prev) => ({ ...prev, email: event.target.value }))}
                required
              />
            </label>
            <label className="field">
              <span>Құпиясөз</span>
              <input
                type="text"
                value={userForm.password}
                onChange={(event) =>
                  setUserForm((prev) => ({ ...prev, password: event.target.value }))
                }
                placeholder={editingUserId ? 'Өзгерту үшін ғана енгізіңіз' : 'Strong123'}
              />
            </label>
            <label className="field">
              <span>Рөл</span>
              <select
                value={userForm.role}
                onChange={(event) => setUserForm((prev) => ({ ...prev, role: event.target.value }))}
              >
                <option value="user">Қолданушы</option>
                <option value="admin">Әкімші</option>
              </select>
            </label>
          </div>
          <p className="input-helper">
            Құпиясөз кемінде 8 таңбадан тұруы керек және ішінде бас әріп, кіші әріп, сан болуы тиіс.
          </p>
          <div className="hero-actions">
            <Button type="submit">
              {editingUserId ? 'Пайдаланушыны жаңарту' : 'Пайдаланушы қосу'}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="admin-dark-card admin-hero-card" eyebrow="Каталог" title="Пайдаланушылар тізімі">
        <div className="admin-card-head">
          <div>
            <strong>Іздеу және рөл бойынша сұрыптау</strong>
            <p>Тіркелген аккаунттарды іздеуге, сүзуге және өңдеуге болады.</p>
          </div>
          <span className="admin-pill-badge">{filteredUsers.length} қолданушы</span>
        </div>
        <div className="admin-search-grid">
          <label className="field search-field">
            <input
              type="text"
              value={userSearch}
              onChange={(event) => setUserSearch(event.target.value)}
              placeholder="Пайдаланушыны іздеу..."
            />
          </label>
          <label className="field search-field">
            <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
              <option value="all">Барлық рөл</option>
              <option value="user">Қолданушы</option>
              <option value="admin">Әкімші</option>
            </select>
          </label>
        </div>
        <div className="table-shell">
          <table className="data-table admin-data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Аты</th>
                <th>Электрондық пошта</th>
                <th>Рөл</th>
                <th>Ойын</th>
                <th>Жеңіс</th>
                <th>Әрекет</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => (
                <tr key={user.id}>
                  <td>{user.id}</td>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td>{user.role}</td>
                  <td>{user.gamesPlayed}</td>
                  <td>{user.wins}</td>
                  <td className="table-actions">
                    <button type="button" className="table-link" onClick={() => startEditUser(user)}>
                      Өңдеу
                    </button>
                    <button
                      type="button"
                      className="table-link danger"
                      onClick={async () => {
                        try {
                          await onDeleteUser(user.id);
                          loadDashboardData();
                        } catch (error) {
                          setMessage(error.message);
                        }
                      }}
                    >
                      Жою
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );

  const renderQuestionsSection = () => (
    <>
      <Card className="admin-dark-card admin-form-card" eyebrow="Сұрақтар қоры" title="Сұрақ енгізу және өңдеу">
        <div className="admin-card-head">
          <div>
            <strong>Әр сұраққа жауап нұсқаларын, санатын және күрделілік деңгейін бір жерден реттеуге болады.</strong>
          </div>
          <span className="admin-pill-badge">
            {editingQuestionId ? 'Сұрақты жаңарту' : 'Сұрақ құрастыру'}
          </span>
        </div>
        <form className="demo-form" onSubmit={handleQuestionSubmit}>
          <label className="field">
            <span>Сұрақ мәтіні</span>
            <textarea
              rows="4"
              value={questionForm.questionText}
              onChange={(event) =>
                setQuestionForm((prev) => ({ ...prev, questionText: event.target.value }))
              }
              required
            />
          </label>
          <div className="field-grid">
            <label className="field">
              <span>Нұсқа A</span>
              <input
                type="text"
                value={questionForm.optionA}
                onChange={(event) =>
                  setQuestionForm((prev) => ({ ...prev, optionA: event.target.value }))
                }
                required
              />
            </label>
            <label className="field">
              <span>Нұсқа B</span>
              <input
                type="text"
                value={questionForm.optionB}
                onChange={(event) =>
                  setQuestionForm((prev) => ({ ...prev, optionB: event.target.value }))
                }
                required
              />
            </label>
            <label className="field">
              <span>Нұсқа C</span>
              <input
                type="text"
                value={questionForm.optionC}
                onChange={(event) =>
                  setQuestionForm((prev) => ({ ...prev, optionC: event.target.value }))
                }
                required
              />
            </label>
            <label className="field">
              <span>Нұсқа D</span>
              <input
                type="text"
                value={questionForm.optionD}
                onChange={(event) =>
                  setQuestionForm((prev) => ({ ...prev, optionD: event.target.value }))
                }
                required
              />
            </label>
          </div>
          <div className="field-grid">
            <label className="field">
              <span>Дұрыс жауап</span>
              <input
                type="text"
                value={questionForm.correctAnswer}
                onChange={(event) =>
                  setQuestionForm((prev) => ({ ...prev, correctAnswer: event.target.value }))
                }
                required
              />
            </label>
            <label className="field">
              <span>Санат</span>
              <input
                type="text"
                value={questionForm.category}
                onChange={(event) =>
                  setQuestionForm((prev) => ({ ...prev, category: event.target.value }))
                }
                required
              />
            </label>
            <label className="field">
              <span>Деңгей</span>
              <select
                value={questionForm.difficulty}
                onChange={(event) =>
                  setQuestionForm((prev) => ({ ...prev, difficulty: event.target.value }))
                }
              >
                <option value="Жеңіл">Жеңіл</option>
                <option value="Орташа">Орташа</option>
                <option value="Күрделі">Күрделі</option>
              </select>
            </label>
          </div>
          <div className="hero-actions">
            <Button type="submit">
              {editingQuestionId ? 'Сұрақты жаңарту' : 'Сұрақ қосу'}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="admin-dark-card" eyebrow="Кесте" title="Сұрақтар кестесі">
        <div className="table-shell">
          <table className="data-table admin-data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Сұрақ</th>
                <th>Санат</th>
                <th>Деңгей</th>
                <th>Дұрыс жауап</th>
                <th>Әрекет</th>
              </tr>
            </thead>
            <tbody>
              {questions.map((question) => (
                <tr key={question.id}>
                  <td>{question.id}</td>
                  <td>{question.questionText}</td>
                  <td>{question.category}</td>
                  <td>{question.difficulty}</td>
                  <td>{question.correctAnswer}</td>
                  <td className="table-actions">
                    <button
                      type="button"
                      className="table-link"
                      onClick={() => startEditQuestion(question)}
                    >
                      Өңдеу
                    </button>
                    <button
                      type="button"
                      className="table-link danger"
                      onClick={async () => {
                        try {
                          await onDeleteQuestion(question.id);
                          loadDashboardData();
                        } catch (error) {
                          setMessage(error.message);
                        }
                      }}
                    >
                      Жою
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );

  const renderResultsSection = () => (
    <Card className="admin-dark-card" eyebrow="Ойын нәтижелері" title="Барлық ойын әрекеттері">
      <div className="table-shell">
        <table className="data-table admin-data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Пайдаланушы</th>
              <th>Категория</th>
              <th>Ұпай</th>
              <th>Нәтиже</th>
              <th>Уақыты</th>
            </tr>
          </thead>
          <tbody>
            {results.map((item) => (
              <tr key={item.id}>
                <td>{item.id}</td>
                <td>{item.userName}</td>
                <td>{item.category}</td>
                <td>
                  {item.score} / {item.total}
                </td>
                <td>{item.isWin ? 'Жеңіс' : 'Жеңіліс'}</td>
                <td>{item.playedAt}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );

  const renderLogsSection = () => (
    <Card className="admin-dark-card" eyebrow="Жүйелік бақылау журналы" title="Соңғы әрекеттер">
      <div className="table-shell">
        <table className="data-table admin-data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Action</th>
              <th>Details</th>
              <th>Уақыты</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id}>
                <td>{log.id}</td>
                <td>{log.action}</td>
                <td>{log.details}</td>
                <td>{log.createdAt}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );

  return (
    <div className="page-grid admin-workspace">
      <Card className="admin-dark-card" eyebrow="Әкімші" title={`Қош келдіңіз, ${currentAccount.name}`}>
        <div className="summary-stack">
          <p>
            <strong>Рөл:</strong> әкімші
          </p>
          <p>
            <strong>Логин:</strong> {currentAccount.email}
          </p>
          <p>
            <strong>Ағымдағы бөлім:</strong>{' '}
            {section === 'users'
              ? 'Пайдаланушылар'
              : section === 'questions'
                ? 'Сұрақтар'
                : section === 'results'
                  ? 'Нәтижелер'
                  : 'Бақылау журналы'}
          </p>
        </div>
      </Card>
      {message ? <p className="form-message">{message}</p> : null}
      {section === 'users' ? renderUsersSection() : null}
      {section === 'questions' ? renderQuestionsSection() : null}
      {section === 'results' ? renderResultsSection() : null}
      {section === 'logs' ? renderLogsSection() : null}
    </div>
  );
}

export default Admin;
