import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/Button';
import Card from '../components/Card';

function UserAuth({ onRegister, onLogin }) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('login');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [registerForm, setRegisterForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [loginForm, setLoginForm] = useState({
    email: '',
    password: '',
  });
  const [registerMessage, setRegisterMessage] = useState('');
  const [loginMessage, setLoginMessage] = useState('');
  const [registerLoading, setRegisterLoading] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);

  const handleRegister = async (event) => {
    event.preventDefault();
    setRegisterMessage('');

    if (registerForm.password !== registerForm.confirmPassword) {
      setRegisterMessage('Құпиясөздер сәйкес келмейді.');
      return;
    }

    setRegisterLoading(true);

    try {
      const result = await onRegister({
        name: registerForm.name,
        email: registerForm.email,
        password: registerForm.password,
      });

      setRegisterMessage(result.message);

      if (result.ok) {
        setRegisterForm({ name: '', email: '', password: '', confirmPassword: '' });
        setActiveTab('login');
        setLoginMessage('Енді осы деректермен жүйеге кіре аласыз.');
      }
    } catch (error) {
      setRegisterMessage(error.message);
    } finally {
      setRegisterLoading(false);
    }
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoginLoading(true);
    setLoginMessage('');

    try {
      const result = await onLogin(loginForm);
      setLoginMessage(result.message);

      if (result.ok) {
        navigate(result.user?.role === 'admin' ? '/admin/users' : '/profile');
      }
    } catch (error) {
      setLoginMessage(error.message);
    } finally {
      setLoginLoading(false);
    }
  };

  return (
    <div className="auth-center-shell">
      <Card
        eyebrow="Қолжетімділік"
        title="Аккаунтыңызға өтіңіз"
        className="auth-center-card"
      >
        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${activeTab === 'login' ? 'active' : ''}`}
            onClick={() => setActiveTab('login')}
          >
            Кіру
          </button>
          <button
            type="button"
            className={`auth-tab ${activeTab === 'register' ? 'active' : ''}`}
            onClick={() => setActiveTab('register')}
          >
            Тіркелу
          </button>
        </div>

        {activeTab === 'login' ? (
          <>
            <p className="lead-text">Email мен құпиясөзді енгізіңіз.</p>
            <form className="demo-form" onSubmit={handleLogin}>
              <label className="field floating-field">
                <span>Email</span>
                <input
                  type="email"
                  value={loginForm.email}
                  onChange={(event) =>
                    setLoginForm((prev) => ({ ...prev, email: event.target.value }))
                  }
                  placeholder="user@mindfight.kz"
                  required
                />
              </label>
              <label className="field password-field">
                <span>Құпиясөз</span>
                <div className="password-control">
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    value={loginForm.password}
                    onChange={(event) =>
                      setLoginForm((prev) => ({ ...prev, password: event.target.value }))
                    }
                    placeholder="Құпиясөзіңіз"
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                  >
                    {showLoginPassword ? 'Жасыру' : 'Көрсету'}
                  </button>
                </div>
              </label>
              <Button type="submit" disabled={loginLoading}>
                {loginLoading ? 'Кірілуде...' : 'Аккаунтқа кіру'}
              </Button>
              {loginMessage ? <p className="form-message">{loginMessage}</p> : null}
            </form>
          </>
        ) : (
          <>
            <p className="lead-text">
              Алдымен тіркеліңіз. Тіркелмеген пайдаланушы жүйеге кіре алмайды.
            </p>
            <form className="demo-form" onSubmit={handleRegister}>
              <label className="field">
                <span>Аты-жөні</span>
                <input
                  type="text"
                  value={registerForm.name}
                  onChange={(event) =>
                    setRegisterForm((prev) => ({ ...prev, name: event.target.value }))
                  }
                  placeholder="Атыңызды енгізіңіз"
                  required
                />
              </label>
              <label className="field">
                <span>Email</span>
                <input
                  type="email"
                  value={registerForm.email}
                  onChange={(event) =>
                    setRegisterForm((prev) => ({ ...prev, email: event.target.value }))
                  }
                  placeholder="user@mindfight.kz"
                  required
                />
              </label>
              <label className="field password-field">
                <span>Құпиясөз</span>
                <div className="password-control">
                  <input
                    type={showRegisterPassword ? 'text' : 'password'}
                    value={registerForm.password}
                    onChange={(event) =>
                      setRegisterForm((prev) => ({ ...prev, password: event.target.value }))
                    }
                    placeholder="Күшті құпиясөз"
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowRegisterPassword((prev) => !prev)}
                  >
                    {showRegisterPassword ? 'Жасыру' : 'Көрсету'}
                  </button>
                </div>
              </label>
              <label className="field password-field">
                <span>Құпиясөзді растау</span>
                <div className="password-control">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={registerForm.confirmPassword}
                    onChange={(event) =>
                      setRegisterForm((prev) => ({
                        ...prev,
                        confirmPassword: event.target.value,
                      }))
                    }
                    placeholder="Қайта енгізіңіз"
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                  >
                    {showConfirmPassword ? 'Жасыру' : 'Көрсету'}
                  </button>
                </div>
              </label>
              <Button type="submit" disabled={registerLoading}>
                {registerLoading ? 'Тіркелуде...' : 'Тіркелу'}
              </Button>
              {registerMessage ? <p className="form-message">{registerMessage}</p> : null}
            </form>
          </>
        )}
      </Card>
    </div>
  );
}

export default UserAuth;
