import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Navigate, Route, Routes } from 'react-router-dom';
import Header from './components/Header';
import About from './pages/About';
import Admin from './pages/Admin';
import Contact from './pages/Contact';
import Home from './pages/Home';
import NotFound from './pages/NotFound';
import Notifications from './pages/Notifications';
import Play from './pages/Play';
import Profile from './pages/Profile';
import UserAuth from './pages/UserAuth';
import { SESSION_KEY, apiRequest } from './utils/api';
import './App.css';

function App() {
  const [currentAccount, setCurrentAccount] = useState(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [quizzes, setQuizzes] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const stored = window.localStorage.getItem(SESSION_KEY);

    if (!stored) {
      setLoadingSession(false);
      return;
    }

    const parsed = JSON.parse(stored);

    apiRequest(`/api/users/${parsed.id}`)
      .then((data) => {
        setCurrentAccount(data.user);
      })
      .catch(() => {
        window.localStorage.removeItem(SESSION_KEY);
        setCurrentAccount(null);
      })
      .finally(() => {
        setLoadingSession(false);
      });
  }, []);

  useEffect(() => {
    if (!currentAccount) {
      setQuizzes([]);
      setUnreadCount(0);
      return;
    }

    apiRequest('/api/questions')
      .then((data) => setQuizzes(data.questions || []))
      .catch(() => setQuizzes([]));

    apiRequest('/api/notifications')
      .then((data) => setUnreadCount(data.unreadCount || 0))
      .catch(() => setUnreadCount(0));
  }, [currentAccount]);

  const updateSession = (user) => {
    const nextSession = { id: user.id, role: user.role };
    setCurrentAccount(user);
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
  };

  const registerUser = async (formData) => {
    return apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(formData),
    });
  };

  const loginUser = async (formData) => {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(formData),
    });

    updateSession(data.user);
    return data;
  };

  const logout = () => {
    setCurrentAccount(null);
    setUnreadCount(0);
    window.localStorage.removeItem(SESSION_KEY);
  };

  const saveGameResult = async ({ score, total, category }) => {
    if (!currentAccount || currentAccount.role !== 'user') {
      return;
    }

    const data = await apiRequest(`/api/users/${currentAccount.id}/stats`, {
      method: 'PATCH',
      body: JSON.stringify({ score, total, category }),
    });

    setCurrentAccount(data.user);
    setUnreadCount((prev) => prev + 1);
  };

  const createUser = async (payload) => {
    return apiRequest('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  };

  const updateUser = async (userId, payload) => {
    return apiRequest(`/api/admin/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  };

  const deleteUser = async (userId) => {
    return apiRequest(`/api/admin/users/${userId}`, {
      method: 'DELETE',
    });
  };

  const createQuestion = async (payload) => {
    return apiRequest('/api/admin/questions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  };

  const updateQuestion = async (questionId, payload) => {
    return apiRequest(`/api/admin/questions/${questionId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  };

  const deleteQuestion = async (questionId) => {
    return apiRequest(`/api/admin/questions/${questionId}`, {
      method: 'DELETE',
    });
  };

  if (loadingSession) {
    return <div className="page-loader">Жүктелуде...</div>;
  }

  return (
    <Router>
      <div className="App">
        <Header
          currentAccount={currentAccount}
          onLogout={logout}
          unreadCount={unreadCount}
        />
        <main className="page-shell">
          <Routes>
            <Route path="/" element={<Home currentAccount={currentAccount} />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route
              path="/play"
              element={
                currentAccount?.role === 'user' ? (
                  <Play
                    currentAccount={currentAccount}
                    quizzes={quizzes}
                    onComplete={saveGameResult}
                  />
                ) : (
                  <Navigate to="/auth" replace />
                )
              }
            />
            <Route
              path="/profile"
              element={
                currentAccount?.role === 'user' ? (
                  <Profile currentAccount={currentAccount} />
                ) : (
                  <Navigate to="/auth" replace />
                )
              }
            />
            <Route
              path="/auth"
              element={
                currentAccount ? (
                  <Navigate
                    to={currentAccount.role === 'admin' ? '/admin/users' : '/profile'}
                    replace
                  />
                ) : (
                  <UserAuth onRegister={registerUser} onLogin={loginUser} />
                )
              }
            />
            <Route
              path="/notifications"
              element={
                currentAccount ? (
                  <Notifications
                    currentAccount={currentAccount}
                    onUnreadChange={setUnreadCount}
                  />
                ) : (
                  <Navigate to="/auth" replace />
                )
              }
            />
            <Route path="/admin-login" element={<Navigate to="/auth" replace />} />
            <Route
              path="/admin"
              element={
                currentAccount?.role === 'admin' ? (
                  <Navigate to="/admin/users" replace />
                ) : (
                  <Navigate to="/auth" replace />
                )
              }
            />
            <Route
              path="/admin/users"
              element={
                currentAccount?.role === 'admin' ? (
                  <Admin
                    currentAccount={currentAccount}
                    section="users"
                    onCreateUser={createUser}
                    onUpdateUser={updateUser}
                    onDeleteUser={deleteUser}
                    onCreateQuestion={createQuestion}
                    onUpdateQuestion={updateQuestion}
                    onDeleteQuestion={deleteQuestion}
                  />
                ) : (
                  <Navigate to="/auth" replace />
                )
              }
            />
            <Route
              path="/admin/questions"
              element={
                currentAccount?.role === 'admin' ? (
                  <Admin
                    currentAccount={currentAccount}
                    section="questions"
                    onCreateUser={createUser}
                    onUpdateUser={updateUser}
                    onDeleteUser={deleteUser}
                    onCreateQuestion={createQuestion}
                    onUpdateQuestion={updateQuestion}
                    onDeleteQuestion={deleteQuestion}
                  />
                ) : (
                  <Navigate to="/auth" replace />
                )
              }
            />
            <Route
              path="/admin/results"
              element={
                currentAccount?.role === 'admin' ? (
                  <Admin
                    currentAccount={currentAccount}
                    section="results"
                    onCreateUser={createUser}
                    onUpdateUser={updateUser}
                    onDeleteUser={deleteUser}
                    onCreateQuestion={createQuestion}
                    onUpdateQuestion={updateQuestion}
                    onDeleteQuestion={deleteQuestion}
                  />
                ) : (
                  <Navigate to="/auth" replace />
                )
              }
            />
            <Route
              path="/admin/logs"
              element={
                currentAccount?.role === 'admin' ? (
                  <Admin
                    currentAccount={currentAccount}
                    section="logs"
                    onCreateUser={createUser}
                    onUpdateUser={updateUser}
                    onDeleteUser={deleteUser}
                    onCreateQuestion={createQuestion}
                    onUpdateQuestion={updateQuestion}
                    onDeleteQuestion={deleteQuestion}
                  />
                ) : (
                  <Navigate to="/auth" replace />
                )
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <footer className="site-footer">
          MindFight көпойыншылы quiz жарыстарын, жеке аккаунттарды және бөлек әкімші
          басқаруын бір жерде біріктіреді.
        </footer>
      </div>
    </Router>
  );
}

export default App;
