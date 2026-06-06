import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';

const NAV_MAIN = [
  { path: '/dashboard',  label: 'Tableau de bord', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
  { path: '/jobs',       label: "Offres d'emploi",  icon: 'M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z' },
  { path: '/upload',     label: 'Upload CVs',        icon: 'M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12' },
  { path: '/candidates', label: 'Candidats',         icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z' },
];
const NAV_TOOLS = [
  { path: '/questions', label: 'Questions IA', icon: 'M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
  { path: '/report',    label: 'Rapport PDF',  icon: 'M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
];

function Icon({ d, size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

function Sidebar({ currentPath, onLogout }) {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const initials = (user.full_name || 'R').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();

  return (
    <aside style={{
      width: '220px', height: '100vh', position: 'sticky', top: 0,
      background: '#1e3a5f',
      display: 'flex', flexDirection: 'column', flexShrink: 0, overflowY: 'auto',
    }}>
      {/* ✅ Logo à gauche avec texte à côté */}
      <div style={{
        padding: '14px 16px',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        display: 'flex', alignItems: 'center', gap: '10px',
      }}>
        <img
          src="/logo.png"
          alt="RecruitIA"
          style={{ height: '42px', width: '42px', objectFit: 'contain', flexShrink: 0 }}
        />
        <div>
          <div style={{ fontSize: '15px', fontWeight: 600, color: 'white', lineHeight: 1.2 }}>RecruitIA</div>
          <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.55)', marginTop: '1px' }}>Plateforme RH</div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ padding: '12px 10px', flex: 1 }}>
        <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.06em', padding: '4px 10px 8px' }}>
          Principal
        </div>
        {NAV_MAIN.map(item => {
          const active = currentPath === item.path;
          return (
            <Link key={item.path} to={item.path} style={{
              display: 'flex', alignItems: 'center', gap: '10px',
              padding: '9px 10px', borderRadius: '10px', marginBottom: '2px',
              background: active ? 'rgba(255,255,255,0.15)' : 'transparent',
              color: active ? 'white' : 'rgba(255,255,255,0.75)',
              fontSize: '13px', fontWeight: active ? 500 : 400,
              textDecoration: 'none',
            }}>
              <Icon d={item.icon} size={16} />
              {item.label}
            </Link>
          );
        })}

        <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.06em', padding: '12px 10px 8px' }}>
          Outils
        </div>
        {NAV_TOOLS.map(item => {
          const active = currentPath === item.path;
          return (
            <Link key={item.path} to={item.path} style={{
              display: 'flex', alignItems: 'center', gap: '10px',
              padding: '9px 10px', borderRadius: '10px', marginBottom: '2px',
              background: active ? 'rgba(255,255,255,0.15)' : 'transparent',
              color: active ? 'white' : 'rgba(255,255,255,0.75)',
              fontSize: '13px', fontWeight: active ? 500 : 400,
              textDecoration: 'none',
            }}>
              <Icon d={item.icon} size={16} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* ✅ Bloc utilisateur visible */}
      <div style={{
        padding: '12px 14px',
        borderTop: '1px solid rgba(255,255,255,0.15)',
        background: 'rgba(0,0,0,0.2)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '34px', height: '34px', borderRadius: '50%',
            background: 'rgba(255,255,255,0.25)', flexShrink: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '12px', fontWeight: 700, color: 'white',
          }}>{initials}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              fontSize: '13px', fontWeight: 600, color: 'white',
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            }}>
              {user.full_name || 'Recruteur'}
            </div>
            <div style={{
              fontSize: '11px', color: 'rgba(255,255,255,0.65)',
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            }}>
              {user.email || ''}
            </div>
          </div>
          <button onClick={onLogout} title="Déconnexion" style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'rgba(255,255,255,0.6)', padding: '4px', display: 'flex', flexShrink: 0,
          }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>
            </svg>
          </button>
        </div>
      </div>
    </aside>
  );
}

function StatCard({ label, sub, value, badge, badgeColor, iconPath, iconBg, barColor, barWidth }) {
  const [hovered, setHovered] = React.useState(false);
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: hovered ? '#f8faff' : 'white',
        borderRadius: '14px', padding: '16px',
        border: hovered ? '0.5px solid #93c5fd' : '0.5px solid #e2e8f0',
        transform: hovered ? 'translateY(-4px) scale(1.02)' : 'translateY(0) scale(1)',
        boxShadow: hovered ? '0 8px 24px rgba(30,58,95,0.12)' : 'none',
        transition: 'all 0.2s cubic-bezier(0.34,1.56,0.64,1)',
        cursor: 'default',
      }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
        <div style={{ width: '36px', height: '36px', background: iconBg, borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon d={iconPath} size={18} />
        </div>
        {badge && (
          <span style={{ fontSize: '11px', color: badgeColor[0], background: badgeColor[1], padding: '3px 8px', borderRadius: '20px' }}>
            {badge}
          </span>
        )}
      </div>
      <div style={{ fontSize: '26px', fontWeight: 500, color: '#0f172a' }}>{value}</div>
      <div style={{ fontSize: '12px', color: '#64748b', marginTop: '3px' }}>{label}</div>
      {sub && !barColor && <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>{sub}</div>}
      {barColor && (
        <div style={{ height: '4px', background: '#f1f5f9', borderRadius: '2px', marginTop: '8px' }}>
          <div style={{ height: '4px', background: barColor, borderRadius: '2px', width: barWidth || '100%' }} />
        </div>
      )}
    </div>
  );
}

function JobRow({ job }) {
  const [hovered, setHovered] = React.useState(false);
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'grid', gridTemplateColumns: '1fr auto auto', gap: '12px', alignItems: 'center',
        padding: '12px 10px', borderBottom: '0.5px solid #f8fafc',
        background: hovered ? '#f8faff' : 'transparent',
        borderRadius: hovered ? '10px' : '0',
        transform: hovered ? 'translateX(4px)' : 'translateX(0)',
        transition: 'all 0.18s ease',
        cursor: 'pointer',
        marginLeft: '-10px', marginRight: '-10px',
      }}>
      <div>
        <div style={{ fontSize: '13px', color: '#0f172a', fontWeight: 500 }}>{job.title}</div>
        <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>{job.department} · {job.location}</div>
      </div>
      <div style={{ fontSize: '13px', color: '#64748b', whiteSpace: 'nowrap' }}>{job.candidates_count ?? 0} candidats</div>
      <span style={{ fontSize: '11px', background: '#f0fdf4', color: '#16a34a', padding: '4px 10px', borderRadius: '20px', fontWeight: 500, whiteSpace: 'nowrap' }}>
        Ouvert
      </span>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ active_jobs: 0, total_candidates: 0, scored: 0, shortlisted: 0 });
  const [recentJobs, setRecentJobs] = useState([]);

  useEffect(() => {
    import('../services/api').then(({ dashboardAPI, jobsAPI }) => {
      dashboardAPI.getStats().then(r => setStats(r.data)).catch(() => {});
      jobsAPI.getAll({ limit: 4 }).then(r => setRecentJobs(r.data)).catch(() => {});
    });
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f1f5f9' }}>
      <Sidebar currentPath="/dashboard" onLogout={handleLogout} />

      <main style={{ flex: 1, padding: '28px', overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
          <div>
            <h1 style={{ fontSize: '20px', fontWeight: 500, color: '#0f172a' }}>Tableau de bord</h1>
            <p style={{ fontSize: '13px', color: '#94a3b8', marginTop: '3px' }}>Vue d'ensemble de vos recrutements</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Link to="/upload" style={{ display: 'flex', alignItems: 'center', gap: '7px', padding: '9px 16px', background: 'white', border: '0.5px solid #e2e8f0', borderRadius: '10px', fontSize: '13px', color: '#475569', textDecoration: 'none' }}>
              <Icon d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" size={14} />
              Upload CVs
            </Link>
            <Link to="/jobs" style={{ display: 'flex', alignItems: 'center', gap: '7px', padding: '9px 16px', background: '#1e3a5f', borderRadius: '10px', fontSize: '13px', color: 'white', textDecoration: 'none', fontWeight: 500 }}>
              <Icon d="M12 4v16m8-8H4" size={14} />
              Nouvelle offre
            </Link>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '14px', marginBottom: '24px' }}>
          <StatCard value={stats.active_jobs} label="Offres actives" sub="En cours de recrutement" badge="Actif" badgeColor={['#16a34a','#f0fdf4']} iconBg="#eff6ff" iconPath="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          <StatCard value={stats.total_candidates} label="Candidats traités" badge={`${stats.scored} scorés`} badgeColor={['#1d4ed8','#eff6ff']} iconBg="#f0fdf4" iconPath="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" barColor="#16a34a" barWidth="100%" />
          <StatCard value={stats.shortlisted} label="Retenus" badge="shortlistés" badgeColor={['#d97706','#fffbeb']} iconBg="#fffbeb" iconPath="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" barColor="#f59e0b" barWidth={`${stats.total_candidates ? Math.round((stats.shortlisted/stats.total_candidates)*100) : 0}%`} />
          <StatCard value={stats.scored} label="Scorés IA" badge="IA" badgeColor={['#9333ea','#fdf4ff']} iconBg="#fdf4ff" iconPath="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" barColor="#9333ea" barWidth="100%" />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '16px' }}>
          <div style={{ background: 'white', borderRadius: '14px', border: '0.5px solid #e2e8f0', padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '14px', fontWeight: 500, color: '#0f172a' }}>Offres récentes</h2>
              <Link to="/jobs" style={{ fontSize: '12px', color: '#1d4ed8', textDecoration: 'none' }}>Voir tout →</Link>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: '12px', paddingBottom: '10px', borderBottom: '0.5px solid #f1f5f9' }}>
              {['Poste','Candidats','Statut'].map((h,i) => (
                <span key={h} style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.04em', textAlign: i > 0 ? 'right' : 'left' }}>{h}</span>
              ))}
            </div>
            {recentJobs.length === 0
              ? <p style={{ fontSize: '13px', color: '#94a3b8', padding: '20px 0', textAlign: 'center' }}>Aucune offre</p>
              : recentJobs.map(job => <JobRow key={job.id} job={job} />)
            }
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ background: 'white', borderRadius: '14px', border: '0.5px solid #e2e8f0', padding: '18px' }}>
              <h2 style={{ fontSize: '14px', fontWeight: 500, color: '#0f172a', marginBottom: '12px' }}>Actions rapides</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {[
                  { label: 'Nouvelle offre',     to: '/jobs',       bg: '#1e3a5f', color: 'white',   icon: 'M12 4v16m8-8H4' },
                  { label: 'Uploader des CVs',   to: '/upload',     bg: '#0f172a', color: 'white',   icon: 'M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12' },
                  { label: 'Voir les candidats', to: '/candidates', bg: '#f8fafc', color: '#475569', border: '0.5px solid #e2e8f0', icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z' },
                  { label: 'Générer un rapport', to: '/report',     bg: '#f8fafc', color: '#475569', border: '0.5px solid #e2e8f0', icon: 'M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
                ].map(a => (
                  <Link key={a.to} to={a.to} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', background: a.bg, border: a.border || 'none', borderRadius: '10px', color: a.color, fontSize: '13px', fontWeight: (a.bg==='#1e3a5f'||a.bg==='#0f172a') ? 500 : 400, textDecoration: 'none' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Icon d={a.icon} size={14} />{a.label}
                    </span>
                    <Icon d="M9 18l6-6-6-6" size={13} />
                  </Link>
                ))}
              </div>
            </div>
            <div style={{ background: 'white', borderRadius: '14px', border: '0.5px solid #e2e8f0', padding: '18px' }}>
              <h2 style={{ fontSize: '14px', fontWeight: 500, color: '#0f172a', marginBottom: '12px' }}>Pipeline IA</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {[{label:'Parsing CV',done:true},{label:'Matching',done:true},{label:'Classement',done:false},{label:'Questions IA',done:false}].map(step => (
                  <div key={step.label} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '20px', height: '20px', borderRadius: '50%', flexShrink: 0, background: step.done ? '#f0fdf4' : '#f8fafc', border: step.done ? 'none' : '0.5px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {step.done
                        ? <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
                        : <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#cbd5e1' }} />
                      }
                    </div>
                    <span style={{ fontSize: '13px', color: step.done ? '#374151' : '#94a3b8', flex: 1 }}>{step.label}</span>
                    {step.done && <span style={{ fontSize: '11px', color: '#16a34a', background: '#f0fdf4', padding: '2px 8px', borderRadius: '20px' }}>Actif</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export { Sidebar };