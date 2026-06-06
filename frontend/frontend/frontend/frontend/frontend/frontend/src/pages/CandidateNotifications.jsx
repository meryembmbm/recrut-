import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { candidatePublicAPI } from '../services/api';
import { CandidateNav } from './CandidateOffers';

const NOTIF_CONFIG = {
  interview_scheduled: {
    icon: '📅',
    accent: '#1d4ed8',
    bg: '#eff6ff',
    border: '#bfdbfe',
    badge: { bg: '#dbeafe', color: '#1d4ed8', label: 'Entretien planifié' },
  },
  accepted: {
    icon: '🎉',
    accent: '#15803d',
    bg: '#f0fdf4',
    border: '#bbf7d0',
    badge: { bg: '#dcfce7', color: '#15803d', label: 'Sélectionné(e)' },
  },
  rejected: {
    icon: '📋',
    accent: '#b45309',
    bg: '#fffbeb',
    border: '#fde68a',
    badge: { bg: '#fef9c3', color: '#a16207', label: 'Non retenu(e)' },
  },
  default: {
    icon: '🔔',
    accent: '#475569',
    bg: '#f8fafc',
    border: '#e2e8f0',
    badge: { bg: '#f1f5f9', color: '#475569', label: 'Notification' },
  },
};

export default function CandidateNotifications() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const onLogout = () => {
    localStorage.removeItem('candidate_token');
    localStorage.removeItem('candidate_user');
    navigate('/candidate/login');
  };

  useEffect(() => {
    candidatePublicAPI.getMyNotifications()
      .then(r => setNotifications(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleMarkRead = async (notifId) => {
    try {
      await candidatePublicAPI.markNotificationRead(notifId);
      setNotifications(ns => ns.map(n => n.id === notifId ? { ...n, is_read: true } : n));
    } catch {}
  };

  const handleMarkAllRead = async () => {
    const unread = notifications.filter(n => !n.is_read);
    await Promise.all(unread.map(n => candidatePublicAPI.markNotificationRead(n.id).catch(() => {})));
    setNotifications(ns => ns.map(n => ({ ...n, is_read: true })));
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: "'Georgia', serif" }}>
      <CandidateNav onLogout={onLogout} unreadCount={unreadCount} />

      {/* Hero */}
      <div style={{
        background: 'linear-gradient(180deg, #0f2847 0%, #0a1e36 60%, #071120 100%)',
        padding: '40px 32px 36px',
        marginTop: '-1px',
      }}>
        <div style={{ maxWidth: '760px', margin: '0 auto', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <p style={{ fontSize: '11px', fontWeight: 600, color: '#60a5fa', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '10px' }}>
              ✦ Espace Candidat
            </p>
            <h1 style={{ fontSize: '1.9rem', fontWeight: 700, color: '#ffffff', margin: 0, letterSpacing: '-0.02em' }}>
              Notifications
            </h1>
            <p style={{ color: '#93c5fd', fontSize: '0.85rem', marginTop: '6px', marginBottom: 0 }}>
              {unreadCount > 0
                ? `${unreadCount} non lue${unreadCount > 1 ? 's' : ''}`
                : 'Tout est lu ✓'}
            </p>
          </div>
          {unreadCount > 0 && (
            <button onClick={handleMarkAllRead} style={{
              fontSize: '13px', fontWeight: 600, color: '#ffffff',
              background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '10px', padding: '8px 16px', cursor: 'pointer',
              backdropFilter: 'blur(8px)',
            }}>
              ✓ Tout marquer comme lu
            </button>
          )}
        </div>
      </div>

      <div style={{ maxWidth: '760px', margin: '0 auto', padding: '32px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '80px 0', color: '#94a3b8', fontSize: '14px' }}>
            Chargement...
          </div>
        ) : notifications.length === 0 ? (
          <div style={{
            textAlign: 'center', padding: '60px 32px',
            background: '#ffffff', borderRadius: '20px',
            border: '1px solid #f1f5f9',
            boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
          }}>
            <div style={{
              width: '64px', height: '64px', background: '#f1f5f9', borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 16px', fontSize: '28px',
            }}>🔔</div>
            <p style={{ fontSize: '15px', fontWeight: 600, color: '#334155', margin: '0 0 6px' }}>Aucune notification</p>
            <p style={{ fontSize: '13px', color: '#94a3b8', margin: 0 }}>
              Vous serez notifié ici dès qu'un recruteur prend une décision.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {notifications.map(notif => {
              const cfg = NOTIF_CONFIG[notif.type] || NOTIF_CONFIG.default;
              return (
                <div key={notif.id} style={{
                  background: notif.is_read ? '#ffffff' : cfg.bg,
                  border: `1px solid ${notif.is_read ? '#f1f5f9' : cfg.border}`,
                  borderRadius: '16px',
                  padding: '20px 24px',
                  boxShadow: notif.is_read ? '0 1px 4px rgba(0,0,0,0.04)' : '0 2px 12px rgba(0,0,0,0.06)',
                  transition: 'all 0.2s',
                  position: 'relative',
                  overflow: 'hidden',
                }}>
                  {/* Barre colorée gauche si non lu */}
                  {!notif.is_read && (
                    <div style={{
                      position: 'absolute', left: 0, top: 0, bottom: 0, width: '4px',
                      background: cfg.accent, borderRadius: '4px 0 0 4px',
                    }} />
                  )}

                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '16px' }}>
                    <div style={{ flex: 1 }}>
                      {/* Header : icône + titre + badge */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '18px' }}>{cfg.icon}</span>
                        <p style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                          {notif.title}
                        </p>
                        <span style={{
                          fontSize: '11px', fontWeight: 600,
                          padding: '2px 10px', borderRadius: '20px',
                          background: cfg.badge.bg, color: cfg.badge.color,
                        }}>{cfg.badge.label}</span>
                        {!notif.is_read && (
                          <span style={{
                            width: '7px', height: '7px', borderRadius: '50%',
                            background: cfg.accent, display: 'inline-block', flexShrink: 0,
                          }} />
                        )}
                      </div>

                      {/* Message */}
                      <p style={{
                        fontSize: '13px', color: '#475569', lineHeight: 1.7,
                        whiteSpace: 'pre-line', margin: '0 0 10px',
                      }}>
                        {notif.message}
                      </p>

                      {/* Date */}
                      <p style={{ fontSize: '11px', color: '#94a3b8', margin: 0 }}>
                        {new Date(notif.created_at).toLocaleDateString('fr-FR', {
                          day: 'numeric', month: 'long', year: 'numeric',
                          hour: '2-digit', minute: '2-digit',
                        })}
                      </p>
                    </div>

                    {/* Bouton marquer lu */}
                    {!notif.is_read && (
                      <button onClick={() => handleMarkRead(notif.id)} style={{
                        fontSize: '11px', fontWeight: 600,
                        color: cfg.accent, background: 'none', border: `1px solid ${cfg.border}`,
                        borderRadius: '8px', padding: '5px 12px', cursor: 'pointer',
                        whiteSpace: 'nowrap', flexShrink: 0,
                        transition: 'background 0.15s',
                      }}
                        onMouseEnter={e => e.currentTarget.style.background = cfg.bg}
                        onMouseLeave={e => e.currentTarget.style.background = 'none'}
                      >
                        ✓ Marquer lu
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}