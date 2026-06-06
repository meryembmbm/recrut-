import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { candidatePublicAPI } from '../services/api';
import { CandidateNav } from './CandidateOffers';

const STATUS_CONFIG = {
  uploaded:    { label: 'CV reçu',      color: 'bg-gray-100 text-gray-600',   icon: '📥', step: 1 },
  processed:   { label: 'CV analysé',   color: 'bg-blue-100 text-blue-700',   icon: '🔍', step: 2 },
  scored:      { label: 'Score calculé',color: 'bg-amber-100 text-amber-700', icon: '⭐', step: 3 },
  shortlisted: { label: 'Retenu(e)',    color: 'bg-green-100 text-green-700', icon: '✅', step: 4 },
  rejected:    { label: 'Non retenu(e)',color: 'bg-red-100 text-red-600',     icon: '❌', step: 0 },
};

const STEPS = ['CV reçu', 'CV analysé', 'Score calculé', 'Retenu(e)'];

function ProgressBar({ status }) {
  const step = STATUS_CONFIG[status]?.step || 0;
  if (status === 'rejected') return (
    <div className="flex items-center gap-2 mt-3">
      <div className="flex-1 h-1.5 bg-red-100 rounded-full">
        <div className="h-1.5 bg-red-400 rounded-full w-1/4"/>
      </div>
      <span className="text-xs text-red-500">Non retenu(e)</span>
    </div>
  );
  return (
    <div className="mt-4">
      <div className="flex items-center justify-between mb-2">
        {STEPS.map((s, i) => (
          <div key={s} className="flex flex-col items-center flex-1">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs mb-1 ${
              i + 1 <= step ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-400'
            }`}>
              {i + 1 <= step ? '✓' : i + 1}
            </div>
            <span className={`text-center leading-tight ${i + 1 <= step ? 'text-blue-600 font-medium' : 'text-gray-400'}`}
              style={{ fontSize: '10px' }}>{s}</span>
          </div>
        ))}
      </div>
      <div className="relative h-1 bg-gray-200 rounded-full mt-1">
        <div className="absolute h-1 bg-blue-500 rounded-full transition-all"
          style={{ width: `${Math.max(0, (step - 1) / 3 * 100)}%` }}/>
      </div>
    </div>
  );
}

export default function CandidateMyApplications() {
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const onLogout = () => {
    localStorage.removeItem('candidate_token');
    localStorage.removeItem('candidate_user');
    navigate('/candidate/login');
  };

  useEffect(() => {
    Promise.all([
      candidatePublicAPI.getMyApplications(),
      candidatePublicAPI.getMyNotifications(),
    ])
      .then(([appsRes, notifsRes]) => {
        setApplications(appsRes.data);
        setUnreadCount(notifsRes.data.filter(n => !n.is_read).length);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-gray-50" style={{ fontFamily: "'Georgia', serif" }}>
      <CandidateNav onLogout={onLogout} unreadCount={unreadCount} />

      <div className="max-w-3xl mx-auto px-6 py-10">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Mes candidatures</h1>
            <p className="text-sm text-gray-500 mt-1">
              {applications.length} candidature{applications.length > 1 ? 's' : ''} soumise{applications.length > 1 ? 's' : ''}
            </p>
          </div>
          <Link to="/candidate/offers"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white"
            style={{ background: 'linear-gradient(135deg, #1e3a5f, #2c5364)' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Voir les offres
          </Link>
        </div>

        {loading ? (
          <div className="text-center py-20 text-gray-400">Chargement...</div>
        ) : applications.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-gray-100">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.5">
                <path d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414A1 1 0 0119 9.414V19a2 2 0 01-2 2z"/>
              </svg>
            </div>
            <p className="text-gray-500 font-medium mb-1">Aucune candidature pour l'instant</p>
            <p className="text-gray-400 text-sm mb-5">Parcourez les offres disponibles et soumettez votre CV.</p>
            <Link to="/candidate/offers"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white"
              style={{ background: 'linear-gradient(135deg, #1e3a5f, #2c5364)' }}>
              Voir les offres →
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {applications.map(app => {
              const cfg = STATUS_CONFIG[app.status] || STATUS_CONFIG.uploaded;
              return (
                <div key={app.id} className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                  <div className="flex items-start justify-between mb-1">
                    <div>
                      <h3 className="font-bold text-gray-900">{app.name}</h3>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Postulé le {new Date(app.created_at).toLocaleDateString('fr-FR', {
                          day: 'numeric', month: 'long', year: 'numeric'
                        })}
                      </p>
                    </div>
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${cfg.color}`}>
                      {cfg.icon} {cfg.label}
                    </span>
                  </div>

                  {app.global_score != null && (
                    <div className="flex items-center gap-2 mt-2">
                      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className={`h-2 rounded-full transition-all ${
                          app.global_score >= 0.75 ? 'bg-green-500' :
                          app.global_score >= 0.5  ? 'bg-amber-500' : 'bg-red-400'
                        }`} style={{ width: `${Math.round(app.global_score * 100)}%` }}/>
                      </div>
                      <span className={`text-sm font-bold ${
                        app.global_score >= 0.75 ? 'text-green-600' :
                        app.global_score >= 0.5  ? 'text-amber-600' : 'text-red-500'
                      }`}>{Math.round(app.global_score * 100)}%</span>
                      <span className="text-xs text-gray-400">compatibilité</span>
                    </div>
                  )}

                  {(app.skills || []).length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-3">
                      {app.skills.slice(0, 5).map(s => (
                        <span key={s} className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">{s}</span>
                      ))}
                      {app.skills.length > 5 && <span className="text-xs text-gray-400">+{app.skills.length - 5}</span>}
                    </div>
                  )}

                  <ProgressBar status={app.status} />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}