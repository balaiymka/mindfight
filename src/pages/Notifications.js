import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../utils/api';

const LOCAL_CHAT_KEY = 'mindfight_local_user_chats';

function formatDate(value) {
  return new Date(value).toLocaleString('kk-KZ', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getInitials(name) {
  return String(name || '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

function readLocalChats() {
  try {
    return JSON.parse(window.localStorage.getItem(LOCAL_CHAT_KEY) || '{}');
  } catch (_error) {
    return {};
  }
}

function buildLocalChatKey(userA, userB) {
  return [Number(userA), Number(userB)].sort((a, b) => a - b).join(':');
}

function Notifications({ currentAccount, onUnreadChange }) {
  const isAdmin = currentAccount?.role === 'admin';
  const [notifications, setNotifications] = useState([]);
  const [chatUsers, setChatUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [pageMessage, setPageMessage] = useState('');
  const [loadingNotifications, setLoadingNotifications] = useState(true);
  const [loadingChatUsers, setLoadingChatUsers] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);

  const selectedUser = useMemo(
    () => chatUsers.find((user) => String(user.id) === String(selectedUserId)) || null,
    [chatUsers, selectedUserId]
  );

  const isDatabaseConversation = useMemo(() => {
    if (!selectedUser) {
      return false;
    }

    return isAdmin || selectedUser.role === 'admin';
  }, [isAdmin, selectedUser]);

  const loadNotifications = useCallback(async () => {
    setLoadingNotifications(true);

    try {
      const data = await apiRequest('/api/notifications');
      setNotifications(data.notifications || []);
      onUnreadChange?.(data.unreadCount || 0);
    } catch (error) {
      setPageMessage(error.message);
    } finally {
      setLoadingNotifications(false);
    }
  }, [onUnreadChange]);

  const loadChatUsers = useCallback(async () => {
    setLoadingChatUsers(true);

    try {
      const data = await apiRequest('/api/chat-users');
      const nextUsers = data.users || [];
      setChatUsers(nextUsers);

      if (nextUsers.length > 0) {
        setSelectedUserId((prev) => prev || String(nextUsers[0].id));
      }
    } catch (error) {
      setPageMessage(error.message);
    } finally {
      setLoadingChatUsers(false);
    }
  }, []);

  const loadMessages = useCallback(
    async (targetUserId) => {
      if (!targetUserId) {
        setMessages([]);
        return;
      }

      setLoadingMessages(true);

      try {
        if (!isAdmin) {
          const targetUser = chatUsers.find((user) => String(user.id) === String(targetUserId));

          if (targetUser && targetUser.role !== 'admin') {
            const localChats = readLocalChats();
            const localKey = buildLocalChatKey(currentAccount.id, targetUserId);
            setMessages(localChats[localKey] || []);
            return;
          }
        }

        const data = await apiRequest(`/api/messages/${targetUserId}`);
        setMessages(data.messages || []);
        if (typeof data.unreadCount === 'number') {
          onUnreadChange?.(data.unreadCount);
        }
      } catch (error) {
        setPageMessage(error.message);
      } finally {
        setLoadingMessages(false);
      }
    },
    [chatUsers, currentAccount?.id, isAdmin, onUnreadChange]
  );

  useEffect(() => {
    if (!currentAccount) {
      return;
    }

    loadNotifications();
    loadChatUsers();
  }, [currentAccount, loadChatUsers, loadNotifications]);

  useEffect(() => {
    if (!currentAccount || !selectedUserId) {
      return;
    }

    loadMessages(selectedUserId);
  }, [currentAccount, selectedUserId, loadMessages]);

  const unreadNotifications = useMemo(
    () => notifications.filter((item) => !item.isRead),
    [notifications]
  );

  const latestNotificationPreview = notifications.slice(0, 3);

  const handleMarkRead = async (notificationId) => {
    setPageMessage('');

    try {
      const data = await apiRequest(`/api/notifications/${notificationId}/read`, {
        method: 'PATCH',
      });

      setNotifications((prev) =>
        prev.map((item) => (item.id === notificationId ? { ...item, isRead: true } : item))
      );
      onUnreadChange?.(data.unreadCount || 0);
    } catch (error) {
      setPageMessage(error.message);
    }
  };

  const handleSendMessage = async (event) => {
    event.preventDefault();
    setPageMessage('');
    setSendingMessage(true);

    try {
      if (!isDatabaseConversation) {
        const now = new Date().toISOString();
        const localMessage = {
          id: `local-${Date.now()}`,
          senderId: currentAccount.id,
          senderName: currentAccount.name,
          receiverId: Number(selectedUserId),
          receiverName: selectedUser?.name || 'Пайдаланушы',
          messageText,
          isRead: true,
          createdAt: now,
        };

        const localChats = readLocalChats();
        const localKey = buildLocalChatKey(currentAccount.id, selectedUserId);
        const nextConversation = [...(localChats[localKey] || []), localMessage];
        window.localStorage.setItem(
          LOCAL_CHAT_KEY,
          JSON.stringify({ ...localChats, [localKey]: nextConversation })
        );
        setMessages(nextConversation);
        setMessageText('');
        return;
      }

      const data = await apiRequest('/api/messages', {
        method: 'POST',
        body: JSON.stringify({
          receiverId: Number(selectedUserId),
          messageText,
        }),
      });

      setMessages((prev) => [...prev, data.message]);
      setMessageText('');
    } catch (error) {
      setPageMessage(error.message);
    } finally {
      setSendingMessage(false);
    }
  };

  return (
    <section className="chat-app-shell">
      <aside className="chat-sidebar">
        <div className="chat-sidebar-top">
          <div>
            <p className="card-eyebrow">Хабарламалар</p>
            <h2>MindFight Chat</h2>
          </div>
          <span className="chat-counter">{chatUsers.length}</span>
        </div>

        <div className="chat-sidebar-block">
          <div className="chat-block-head">
            <strong>Жаңа хабарлар</strong>
            <span>{unreadNotifications.length}</span>
          </div>

          {loadingNotifications ? (
            <p className="lead-text">Жүктелуде...</p>
          ) : latestNotificationPreview.length === 0 ? (
            <p className="lead-text">Жаңа хабарлама жоқ.</p>
          ) : (
            <div className="chat-notification-stack">
              {latestNotificationPreview.map((notification) => (
                <button
                  key={notification.id}
                  type="button"
                  className={`chat-mini-notice ${
                    notification.isRead ? '' : 'chat-mini-notice-unread'
                  }`}
                  onClick={() => !notification.isRead && handleMarkRead(notification.id)}
                >
                  <strong>{notification.title}</strong>
                  <span>{notification.message}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="chat-sidebar-block">
          <div className="chat-block-head">
            <strong>{isAdmin ? 'Пайдаланушылар хабарлары' : 'Чаттар'}</strong>
            <span>{chatUsers.length}</span>
          </div>

          {loadingChatUsers ? (
            <p className="lead-text">Пайдаланушылар жүктелуде...</p>
          ) : chatUsers.length === 0 ? (
            <p className="lead-text">Сөйлесетін адам әзірге жоқ.</p>
          ) : (
            <div className="chat-user-list">
              {chatUsers.map((user) => {
                const isActive = String(user.id) === String(selectedUserId);
                const previewMessage = messages
                  .filter(
                    (message) =>
                      String(message.senderId) === String(user.id) ||
                      String(message.receiverId) === String(user.id)
                  )
                  .slice(-1)[0];

                return (
                  <button
                    key={user.id}
                    type="button"
                    className={`chat-user-card ${isActive ? 'chat-user-card-active' : ''}`}
                    onClick={() => setSelectedUserId(String(user.id))}
                  >
                    <div className="chat-avatar">{getInitials(user.name)}</div>
                    <div className="chat-user-copy">
                      <div className="chat-user-headline">
                        <strong>{user.name}</strong>
                        <span>{user.role === 'admin' ? 'әкімші' : 'user'}</span>
                      </div>
                      <p>{previewMessage?.messageText || 'Хабарламаны ашыңыз'}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </aside>

      <div className="chat-stage">
        <div className="chat-stage-head">
          <div>
            <p className="card-eyebrow">{isAdmin ? 'From:' : 'To:'}</p>
            <h3>{selectedUser ? selectedUser.name : 'Сөйлесетін адамды таңдаңыз'}</h3>
          </div>
          <div className="chat-stage-meta">
            <span>{selectedUser?.role === 'admin' ? 'Әкімші аккаунты' : 'Пайдаланушы аккаунты'}</span>
            <span>{currentAccount.name}</span>
          </div>
        </div>

        {pageMessage ? <p className="form-message">{pageMessage}</p> : null}

        <div className="chat-ribbon">
          {loadingNotifications ? (
            <span className="chat-day-pill">Жүктелуде...</span>
          ) : unreadNotifications.length === 0 ? (
            <span className="chat-day-pill">Барлық system хабарламалар оқылған</span>
          ) : (
            unreadNotifications.slice(0, 2).map((item) => (
              <button
                key={item.id}
                type="button"
                className="chat-day-pill chat-day-pill-alert"
                onClick={() => handleMarkRead(item.id)}
              >
                {item.title}
              </button>
            ))
          )}
        </div>

        <div className="chat-thread-modern">
          {loadingMessages ? (
            <p className="lead-text">Chat тарихы жүктелуде...</p>
          ) : selectedUser && messages.length === 0 ? (
            <p className="lead-text">Бұл адаммен әлі хабарлама алмасқан жоқсыз.</p>
          ) : (
            messages.map((message) => {
              const isOwn = message.senderId === currentAccount.id;

              return (
                <div
                  key={message.id}
                  className={`chat-row-modern ${isOwn ? 'chat-row-modern-own' : ''}`}
                >
                  {!isOwn ? (
                    <div className="chat-avatar chat-avatar-inline">
                      {getInitials(message.senderName)}
                    </div>
                  ) : null}

                  <div
                    className={`chat-bubble-modern ${
                      isOwn ? 'chat-bubble-modern-own' : 'chat-bubble-modern-other'
                    }`}
                  >
                    <strong>{isOwn ? 'Сіз' : message.senderName}</strong>
                    <p>{message.messageText}</p>
                    <span>{formatDate(message.createdAt)}</span>
                  </div>

                  {isOwn ? (
                    <div className="chat-avatar chat-avatar-inline">
                      {getInitials(currentAccount.name)}
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </div>

        <form className="chat-compose" onSubmit={handleSendMessage}>
          <textarea
            rows="2"
            value={messageText}
            onChange={(event) => setMessageText(event.target.value)}
            placeholder={
              isAdmin
                ? 'Әкімші бұл бөлімде хабарлама жібермейді'
                : isDatabaseConversation
                  ? 'Әкімшіге хабарлама жазыңыз...'
                  : 'Пайдаланушыға хабарлама жазыңыз...'
            }
            maxLength={500}
            required
            disabled={isAdmin}
          />
          <button
            type="submit"
            className="chat-send-button"
            disabled={isAdmin || sendingMessage || !selectedUserId}
          >
            {sendingMessage ? 'Жіберілуде...' : 'Жіберу'}
          </button>
        </form>
      </div>
    </section>
  );
}

export default Notifications;
