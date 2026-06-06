import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Sidebar } from './Dashboard';
import { candidatesAPI, jobsAPI } from '../services/api';
import API from '../services/api';

const STATUS_LABELS = {
  uploaded: 'Uploadé', processed: 'Traité', scored: 'Scoré',
  shortlisted: 'Retenu', rejected: 'Rejeté',
};
const STATUS_COLORS = {
  uploaded:    'bg-gray-100 text-gray-500',
  processed:   'bg-blue-100 text-blue-700',
  scored:      'bg-amber-100 text-amber-700',
  shortlisted: 'bg-green-100 text-green-700',
  rejected:    'bg-red-100 text-red-600',
};

function ScoreBadge({ value }) {
  if (value == null) return <span className="text-gray-300 text-xs">—</span>;
  const pct = Math.round(value * 100);
  const color = pct >= 75 ? 'text-green-600' : pct >= 50 ? 'text-amber-600' : 'text-red-500';
  return <span className={`text-sm font-semibold ${color}`}>{pct}%</span>;
}

// ── Modal formulaire d'entretien ──────────────────────────────────────────────
function InterviewModal({ candidate, onClose, onScheduled }) {
  const [form, setForm] = useState({
    interview_date: '',
    interview_time: '',
    interview_type: 'visio',
    location: '',
    duration_minutes: 60,
    notes: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!form.interview_date || !form.interview_time) {
      setError("Veuillez renseigner la date et l'heure.");
      return;
    }
    setLoading(true);
    setError('');
    try {
      await API.post(`/candidates/${candidate.id}/schedule-interview`, {
        ...form,
        duration_minutes: Number(form.duration_minutes),
      });
      onScheduled();
      onClose();
    } catch (e) {
      setError(e.response?.data?.detail || 'Erreur lors de la planification.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">

        {/* Header */}
        <div className="flex items-start justify-between mb-5">
          <div>
            <h2 className="text-lg font-bold text-gray-900">📅 Planifier un entretien</h2>
            <p className="text-sm text-gray-500 mt-0.5">
              {candidate.name} · <span className="text-blue-600 text-xs">{candidate.email}</span>
            </p>
          </div>
          <button onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border-l-4 border-red-400 text-red-700 text-sm px-4 py-3 rounded-lg mb-4">
            {error}
          </div>
        )}

        <div className="space-y-4">
          {/* Date et heure */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">📅 Date *</label>
              <input type="date" value={form.interview_date}
                onChange={e => setForm(f => ({ ...f, interview_date: e.target.value }))}
                min={new Date().toISOString().split('T')[0]}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-400"/>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">🕐 Heure *</label>
              <input type="time" value={form.interview_time}
                onChange={e => setForm(f => ({ ...f, interview_time: e.target.value }))}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-400"/>
            </div>
          </div>

          {/* Type */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">📋 Type d'entretien</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: 'visio',      label: '🖥️ Visio'       },
                { value: 'presentiel', label: '🏢 Présentiel'  },
                { value: 'telephone',  label: '📞 Téléphone'   },
              ].map(opt => (
                <button key={opt.value} type="button"
                  onClick={() => setForm(f => ({ ...f, interview_type: opt.value }))}
                  className={`px-3 py-2 rounded-xl text-xs font-medium border transition ${
                    form.interview_type === opt.value
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300'
                  }`}>
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Durée */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">⏱ Durée</label>
            <select value={form.duration_minutes}
              onChange={e => setForm(f => ({ ...f, duration_minutes: e.target.value }))}
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-400 bg-white">
              <option value={30}>30 minutes</option>
              <option value={45}>45 minutes</option>
              <option value={60}>1 heure</option>
              <option value={90}>1h30</option>
              <option value={120}>2 heures</option>
            </select>
          </div>

          {/* Lieu / Lien */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">
              {form.interview_type === 'visio'      ? '🔗 Lien (Meet, Zoom, Teams...)' :
               form.interview_type === 'presentiel' ? '📍 Adresse'                    :
                                                      '📞 Numéro de téléphone'}
            </label>
            <input type="text" value={form.location}
              onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
              placeholder={
                form.interview_type === 'visio'      ? 'https://meet.google.com/...' :
                form.interview_type === 'presentiel' ? '123 rue de la Paix, Casablanca' :
                                                       '+212 6 00 00 00 00'
              }
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-400"/>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">📝 Notes (optionnel)</label>
            <textarea value={form.notes}
              onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              placeholder="Instructions particulières, documents à apporter..."
              rows={2}
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-400 resize-none"/>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 mt-6">
          <button onClick={onClose}
            className="flex-1 py-2.5 rounded-xl text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 transition">
            Annuler
          </button>
          <button onClick={handleSubmit} disabled={loading}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white transition disabled:opacity-50"
            style={{ background: 'linear-gradient(135deg, #1e3a5f, #2c5364)' }}>
            {loading ? 'Envoi...' : '📅 Envoyer l\'invitation'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Table des candidats ────────────────────────────────────────────────────────
function CandidateTable({ candidates, onStatusChange, onDelete, onSchedule, emptyMsg }) {
  if (candidates.length === 0) return (
    <div className="bg-white rounded-2xl border border-gray-100 py-12 text-center">
      <p className="text-gray-400 text-sm">{emptyMsg}</p>
    </div>
  );
  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-100">
            <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">Candidat</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">Compétences</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">Score</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">Statut</th>
            <th className="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody>
          {candidates.map(c => (
            <tr key={c.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50 transition">
              <td className="px-4 py-3">
                <p className="font-medium text-gray-900">{c.name}</p>
                <p className="text-xs text-gray-400">{c.email}</p>
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-1">
                  {(c.skills || []).slice(0, 3).map(s => (
                    <span key={s} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{s}</span>
                  ))}
                  {(c.skills || []).length > 3 && (
                    <span className="text-xs text-gray-400">+{c.skills.length - 3}</span>
                  )}
                </div>
              </td>
              <td className="px-4 py-3"><ScoreBadge value={c.global_score} /></td>
              <td className="px-4 py-3">
                <select
                  value={c.status}
                  onChange={e => onStatusChange(c, e.target.value)}
                  className={`text-xs px-2 py-1 rounded-full font-medium border-0 focus:outline-none cursor-pointer ${STATUS_COLORS[c.status] || STATUS_COLORS.uploaded}`}>
                  {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-1.5 justify-end">
                  {/* Bouton calendrier visible si statut = retenu */}
                  {c.status === 'shortlisted' && (
                    <button onClick={() => onSchedule(c)}
                      title="Planifier un entretien"
                      className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg transition">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="3" y="4" width="18" height="18" rx="2"/>
                        <line x1="16" y1="2" x2="16" y2="6"/>
                        <line x1="8" y1="2" x2="8" y2="6"/>
                        <line x1="3" y1="10" x2="21" y2="10"/>
                        <line x1="12" y1="14" x2="12" y2="18"/>
                        <line x1="10" y1="16" x2="14" y2="16"/>
                      </svg>
                    </button>
                  )}
                  <Link to={`/candidates/${c.id}`}
                    className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition" title="Voir le profil">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                    </svg>
                  </Link>
                  <button onClick={() => onDelete(c.id)}
                    className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition" title="Supprimer">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6m5 0V4h4v2"/>
                    </svg>
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Candidates() {
  const navigate = useNavigate();
  const [candidates, setCandidates] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [jobFilter, setJobFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [interviewCandidate, setInterviewCandidate] = useState(null);
  const [toast, setToast] = useState('');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  useEffect(() => {
    jobsAPI.getAll({ active_only: false }).then(r => setJobs(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (jobFilter) params.job_id = jobFilter;
    candidatesAPI.getAll(params)
      .then(r => setCandidates(r.data))
      .catch(() => setCandidates([]))
      .finally(() => setLoading(false));
  }, [jobFilter]);

  const filtered = candidates.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.email.toLowerCase().includes(search.toLowerCase()) ||
    (c.skills || []).some(s => s.toLowerCase().includes(search.toLowerCase()))
  );

  const recruiterCandidates = filtered.filter(c => c.source === 'recruiter' || !c.source);
  const onlineCandidates    = filtered.filter(c => c.source === 'candidate');

  // ✅ Reçoit l'objet candidat complet + le nouveau statut
  const handleStatusChange = async (candidate, newStatus) => {
    try {
      await candidatesAPI.update(candidate.id, { status: newStatus });
      setCandidates(cs => cs.map(c => c.id === candidate.id ? { ...c, status: newStatus } : c));

      // ✅ Ouvre automatiquement le formulaire quand on sélectionne "Retenu"
      if (newStatus === 'shortlisted') {
        setInterviewCandidate({ ...candidate, status: newStatus });
      }
    } catch {}
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer ce candidat ?')) return;
    try {
      await candidatesAPI.delete(id);
      setCandidates(cs => cs.filter(c => c.id !== id));
    } catch {}
  };

  const handleScheduled = () => {
    showToast('📅 Entretien planifié ! Le candidat a reçu une notification.');
    const params = {};
    if (jobFilter) params.job_id = jobFilter;
    candidatesAPI.getAll(params).then(r => setCandidates(r.data)).catch(() => {});
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar currentPath="/candidates" onLogout={handleLogout} />
      <main className="flex-1 px-8 py-8">

        {/* Toast */}
        {toast && (
          <div className="fixed top-4 right-4 z-50 bg-green-600 text-white px-5 py-3 rounded-xl shadow-lg text-sm font-medium">
            {toast}
          </div>
        )}

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Candidats</h1>
            <p className="text-sm text-gray-500 mt-0.5">{filtered.length} résultat{filtered.length > 1 ? 's' : ''}</p>
          </div>
          <Link to="/upload"
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
              <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/>
            </svg>
            Uploader des CVs
          </Link>
        </div>

        {/* Filtres */}
        <div className="flex gap-3 mb-6 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" width="14" height="14"
              viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Nom, email, compétence..."
              className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-blue-400 bg-white"/>
          </div>
          <select value={jobFilter} onChange={e => setJobFilter(e.target.value)}
            className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-blue-400">
            <option value="">Toutes les offres</option>
            {jobs.map(j => <option key={j.id} value={j.id}>{j.title}</option>)}
          </select>
        </div>

        {loading ? (
          <div className="py-16 text-center text-gray-400 text-sm">Chargement...</div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2.5 h-2.5 rounded-full bg-blue-500"/>
                <h2 className="text-sm font-semibold text-gray-700">
                  Uploadés par moi
                  <span className="ml-2 text-xs font-normal text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                    {recruiterCandidates.length}
                  </span>
                </h2>
              </div>
              <CandidateTable
                candidates={recruiterCandidates}
                onStatusChange={handleStatusChange}
                onDelete={handleDelete}
                onSchedule={setInterviewCandidate}
                emptyMsg="Aucun CV uploadé manuellement"
              />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2.5 h-2.5 rounded-full bg-green-500"/>
                <h2 className="text-sm font-semibold text-gray-700">
                  Candidatures en ligne
                  <span className="ml-2 text-xs font-normal text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                    {onlineCandidates.length}
                  </span>
                </h2>
              </div>
              <CandidateTable
                candidates={onlineCandidates}
                onStatusChange={handleStatusChange}
                onDelete={handleDelete}
                onSchedule={setInterviewCandidate}
                emptyMsg="Aucune candidature reçue en ligne"
              />
            </div>
          </div>
        )}
      </main>

      {/* Modal entretien */}
      {interviewCandidate && (
        <InterviewModal
          candidate={interviewCandidate}
          onClose={() => setInterviewCandidate(null)}
          onScheduled={handleScheduled}
        />
      )}
    </div>
  );
}

export default Candidates;