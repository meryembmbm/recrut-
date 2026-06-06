import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { candidatePublicAPI } from '../services/api';

const CONTRACT_COLORS = {
  CDI:        { bg: '#dcfce7', color: '#15803d' },
  CDD:        { bg: '#fef9c3', color: '#a16207' },
  Stage:      { bg: '#dbeafe', color: '#1d4ed8' },
  Alternance: { bg: '#f3e8ff', color: '#7e22ce' },
  Freelance:  { bg: '#ffedd5', color: '#c2410c' },
};

function CandidateNav({ onLogout, unreadCount = 0 }) {
  const user = JSON.parse(localStorage.getItem('candidate_user') || '{}');
  const initials = (user.full_name || 'C').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  const location = window.location.pathname;

  return (
    <header style={{
      background: '#52709d',
      position: 'sticky', top: 0, zIndex: 30,
      boxShadow: 'none',
    }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 32px', height: '70px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>

        {/* Logo avec fond blanc arrondi */}
        <div style={{
          background: '#ffffff',
          borderRadius: '14px',
          padding: '6px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 2px 10px rgba(0,0,0,0.2)',
        }}>
          <img src="/logo.png" alt="RecruitIA" style={{ height: '40px', width: '40px', objectFit: 'contain', display: 'block' }} />
        </div>

        <nav style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {[
            { to: '/candidate/offers', label: 'Offres' },
            { to: '/candidate/my-applications', label: 'Mes candidatures' },
          ].map(({ to, label }) => {
            const active = location === to;
            return (
              <Link key={to} to={to} style={{
                fontSize: '13px', fontWeight: active ? 600 : 400,
                color: active ? '#ffffff' : 'rgba(255,255,255,0.55)',
                textDecoration: 'none',
                padding: '7px 16px',
                borderRadius: '8px',
                background: active ? 'rgba(255,255,255,0.12)' : 'transparent',
                border: active ? '1px solid rgba(255,255,255,0.15)' : '1px solid transparent',
                transition: 'all 0.15s',
              }}>{label}</Link>
            );
          })}

          {/* Cloche */}
          <Link to="/candidate/notifications" style={{
            position: 'relative', marginLeft: '6px',
            display: 'flex', alignItems: 'center',
            padding: '7px', borderRadius: '8px',
            border: '1px solid rgba(255,255,255,0.1)',
          }}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none"
              stroke={location === '/candidate/notifications' ? '#60a5fa' : 'rgba(255,255,255,0.6)'} strokeWidth="2">
              <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0"/>
            </svg>
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute', top: '3px', right: '3px',
                width: '14px', height: '14px',
                background: '#ef4444', color: 'white',
                fontSize: '9px', fontWeight: 700,
                borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>{unreadCount > 9 ? '9+' : unreadCount}</span>
            )}
          </Link>

          {/* User */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: '10px',
            marginLeft: '8px', paddingLeft: '16px',
            borderLeft: '1px solid rgba(255,255,255,0.12)',
          }}>
            <div style={{
              width: '34px', height: '34px', borderRadius: '50%',
              background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '12px', fontWeight: 700, color: 'white',
              border: '2px solid rgba(255,255,255,0.2)',
            }}>{initials}</div>
            <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.8)', fontWeight: 500 }}>{user.full_name || 'Candidat'}</span>
            <button onClick={onLogout} title="Déconnexion" style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'rgba(255,255,255,0.3)', padding: '4px',
              display: 'flex', alignItems: 'center',
            }}
              onMouseEnter={e => e.currentTarget.style.color = '#f87171'}
              onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.3)'}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>
              </svg>
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}

export { CandidateNav };

export default function CandidateOffers() {
  const navigate = useNavigate();
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [contractFilter, setContractFilter] = useState('');
  const [selected, setSelected] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);

  const onLogout = () => {
    localStorage.removeItem('candidate_token');
    localStorage.removeItem('candidate_user');
    navigate('/candidate/login');
  };

  useEffect(() => {
    candidatePublicAPI.getOffers()
      .then(r => { setOffers(r.data); if (r.data.length > 0) setSelected(r.data[0]); })
      .catch(() => setOffers([]))
      .finally(() => setLoading(false));
    candidatePublicAPI.getMyNotifications()
      .then(r => setUnreadCount(r.data.filter(n => !n.is_read).length))
      .catch(() => {});
  }, []);

  const contracts = [...new Set(offers.map(o => o.contract).filter(Boolean))];
  const filtered = offers.filter(o => {
    const matchSearch = !search ||
      o.title.toLowerCase().includes(search.toLowerCase()) ||
      (o.company || '').toLowerCase().includes(search.toLowerCase()) ||
      (o.location || '').toLowerCase().includes(search.toLowerCase()) ||
      (o.required_skills || []).some(s => s.toLowerCase().includes(search.toLowerCase()));
    const matchContract = !contractFilter || o.contract === contractFilter;
    return matchSearch && matchContract;
  });

  const contractStyle = (type) => CONTRACT_COLORS[type] || { bg: '#f1f5f9', color: '#475569' };

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: "'Georgia', serif" }}>
      <CandidateNav onLogout={onLogout} unreadCount={unreadCount} />

      {/* ── Hero ── */}
      <div style={{
        background: 'linear-gradient(180deg, #0f2847 0%, #0a1e36 60%, #071120 100%)',
        padding: '44px 32px 44px',
        marginTop: '-1px',
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <p style={{ fontSize: '11px', fontWeight: 600, color: '#60a5fa', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '12px' }}>
            ✦ Espace Candidat
          </p>
          <h1 style={{ fontSize: '2.2rem', fontWeight: 700, color: '#ffffff', marginBottom: '6px', letterSpacing: '-0.02em', lineHeight: 1.2 }}>
            Offres d'emploi ouvertes
          </h1>
          <p style={{ color: '#93c5fd', fontSize: '0.9rem', marginBottom: '28px' }}>
            {offers.length} opportunité{offers.length > 1 ? 's' : ''} disponible{offers.length > 1 ? 's' : ''}
          </p>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: 1, minWidth: '260px', maxWidth: '520px' }}>
              <svg style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }}
                width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input type="text" value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Rechercher par titre, compétence, ville..."
                style={{
                  width: '100%', paddingLeft: '42px', paddingRight: '16px', paddingTop: '12px', paddingBottom: '12px',
                  borderRadius: '12px', fontSize: '14px', color: '#0f172a',
                  background: 'rgba(255,255,255,0.97)', border: 'none', outline: 'none',
                  boxSizing: 'border-box', boxShadow: '0 2px 12px rgba(0,0,0,0.15)',
                }}
              />
            </div>
            <select value={contractFilter} onChange={e => setContractFilter(e.target.value)}
              style={{
                borderRadius: '12px', padding: '12px 18px', fontSize: '14px',
                background: 'rgba(255,255,255,0.12)', color: 'white',
                border: '1px solid rgba(255,255,255,0.2)', outline: 'none',
                backdropFilter: 'blur(8px)', cursor: 'pointer',
              }}>
              <option value="" style={{ color: '#0f172a', background: 'white' }}>Tous les contrats</option>
              {contracts.map(c => <option key={c} value={c} style={{ color: '#0f172a', background: 'white' }}>{c}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* ── Contenu ── */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '32px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '80px 0', color: '#94a3b8', fontSize: '14px' }}>
            Chargement des offres...
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px 0', color: '#94a3b8' }}>
            <svg style={{ margin: '0 auto 12px', opacity: 0.3 }} width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <p style={{ fontSize: '14px' }}>Aucune offre ne correspond à votre recherche.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 3fr', gap: '24px', alignItems: 'start' }}>

            {/* ── Liste des offres ── */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {filtered.map(offer => {
                const cs = contractStyle(offer.contract);
                const isSelected = selected?.id === offer.id;
                return (
                  <div key={offer.id} onClick={() => setSelected(offer)}
                    style={{
                      background: '#ffffff',
                      borderRadius: '16px',
                      padding: '20px',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      border: isSelected ? '2px solid #1e3a5f' : '2px solid transparent',
                      boxShadow: isSelected
                        ? '0 4px 20px rgba(30,58,95,0.12)'
                        : '0 1px 6px rgba(0,0,0,0.06)',
                      position: 'relative',
                      overflow: 'hidden',
                    }}
                    onMouseEnter={e => { if (!isSelected) e.currentTarget.style.borderColor = '#cbd5e1'; }}
                    onMouseLeave={e => { if (!isSelected) e.currentTarget.style.borderColor = 'transparent'; }}
                  >
                    {isSelected && (
                      <div style={{
                        position: 'absolute', left: 0, top: 0, bottom: 0,
                        width: '4px', background: 'linear-gradient(180deg, #1e3a5f, #1d4ed8)',
                        borderRadius: '4px 0 0 4px',
                      }} />
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                      <div style={{ flex: 1, paddingRight: '8px' }}>
                        <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a', margin: '0 0 4px', lineHeight: 1.3 }}>{offer.title}</h3>
                        <p style={{ fontSize: '12px', color: '#64748b', margin: 0 }}>{offer.company || '—'} · {offer.location}</p>
                      </div>
                      <span style={{
                        fontSize: '11px', fontWeight: 600, padding: '3px 10px', borderRadius: '20px',
                        background: cs.bg, color: cs.color, whiteSpace: 'nowrap', flexShrink: 0,
                      }}>{offer.contract}</span>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginBottom: '10px' }}>
                      {(offer.required_skills || []).slice(0, 3).map(s => (
                        <span key={s} style={{ fontSize: '11px', background: '#f1f5f9', color: '#475569', padding: '3px 9px', borderRadius: '20px' }}>{s}</span>
                      ))}
                      {(offer.required_skills || []).length > 3 && (
                        <span style={{ fontSize: '11px', color: '#94a3b8' }}>+{offer.required_skills.length - 3}</span>
                      )}
                    </div>

                    {offer.deadline && (
                      <p style={{ fontSize: '11px', color: '#94a3b8', margin: 0 }}>📅 Limite : {offer.deadline}</p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* ── Détail de l'offre ── */}
            {selected && (
              <div style={{
                background: '#ffffff',
                borderRadius: '20px',
                boxShadow: '0 4px 24px rgba(15,40,71,0.08)',
                border: '1px solid #f1f5f9',
                padding: '32px',
                position: 'sticky',
                top: '88px',
                maxHeight: 'calc(100vh - 120px)',
                overflowY: 'auto',
              }}>
                {/* Badge + titre */}
                <div style={{ marginBottom: '20px' }}>
                  <span style={{
                    fontSize: '11px', fontWeight: 600, padding: '4px 12px', borderRadius: '20px',
                    background: contractStyle(selected.contract).bg,
                    color: contractStyle(selected.contract).color,
                  }}>{selected.contract}</span>
                  <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0f172a', margin: '12px 0 6px', letterSpacing: '-0.02em', lineHeight: 1.2 }}>
                    {selected.title}
                  </h2>
                  <p style={{ fontSize: '13px', color: '#64748b', margin: 0 }}>
                    {selected.company && <span style={{ fontWeight: 600, color: '#475569' }}>{selected.company} · </span>}
                    {selected.department} · {selected.location}
                  </p>
                </div>

                {/* Stats */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '28px' }}>
                  {[
                    { icon: '💼', label: 'Expérience', val: selected.experience_level || '—' },
                    { icon: '🎓', label: 'Formation',  val: selected.education_level   || '—' },
                    { icon: '💰', label: 'Salaire',    val: selected.salary_min && selected.salary_max
                        ? `${selected.salary_min.toLocaleString()} – ${selected.salary_max.toLocaleString()} MAD` : '—' },
                  ].map(item => (
                    <div key={item.label} style={{
                      background: '#f8fafc', borderRadius: '12px', padding: '14px 10px',
                      textAlign: 'center', border: '1px solid #f1f5f9',
                    }}>
                      <p style={{ fontSize: '20px', margin: '0 0 6px' }}>{item.icon}</p>
                      <p style={{ fontSize: '11px', color: '#94a3b8', margin: '0 0 3px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{item.label}</p>
                      <p style={{ fontSize: '12px', fontWeight: 700, color: '#1e3a5f', margin: 0 }}>{item.val}</p>
                    </div>
                  ))}
                </div>

                {/* Séparateur */}
                <div style={{ height: '1px', background: '#f1f5f9', marginBottom: '24px' }} />

                {/* Description */}
                <div style={{ marginBottom: '24px' }}>
                  <h3 style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '10px' }}>
                    Description du poste
                  </h3>
                  <p style={{ fontSize: '14px', color: '#334155', lineHeight: 1.8, whiteSpace: 'pre-line', margin: 0 }}>
                    {selected.description}
                  </p>
                </div>

                {/* Compétences */}
                {(selected.required_skills || []).length > 0 && (
                  <div style={{ marginBottom: '28px' }}>
                    <h3 style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '10px' }}>
                      Compétences requises
                    </h3>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
                      {selected.required_skills.map(s => (
                        <span key={s} style={{
                          fontSize: '12px', fontWeight: 500,
                          background: '#eff6ff', color: '#1d4ed8',
                          padding: '5px 13px', borderRadius: '20px',
                          border: '1px solid #bfdbfe',
                        }}>{s}</span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Bouton postuler */}
                <Link to={`/candidate/apply/${selected.id}`}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                    padding: '14px', borderRadius: '12px',
                    fontSize: '14px', fontWeight: 700, color: '#ffffff', textDecoration: 'none',
                    background: 'linear-gradient(135deg, #1e3a5f 0%, #1d4ed8 100%)',
                    boxShadow: '0 4px 16px rgba(30,58,95,0.3)',
                    transition: 'opacity 0.2s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.opacity = '0.9'}
                  onMouseLeave={e => e.currentTarget.style.opacity = '1'}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/>
                  </svg>
                  Postuler à cette offre
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}