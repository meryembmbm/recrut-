import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Sidebar } from './Dashboard';
import { candidatesAPI } from '../services/api';
import API from '../services/api';

function ScoreBar({ label, value }) {
  if (value == null) return null;
  const pct = Math.round(value * 100);
  const color = pct >= 75 ? 'bg-green-500' : pct >= 50 ? 'bg-amber-500' : 'bg-red-400';
  return (
    <div className="mb-3">
      <div className="flex justify-between text-xs text-gray-600 mb-1">
        <span>{label}</span><span className="font-medium">{pct}%</span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-2 rounded-full ${color} transition-all`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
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

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">📋 Type d'entretien</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: 'visio',      label: '🖥️ Visio'      },
                { value: 'presentiel', label: '🏢 Présentiel' },
                { value: 'telephone',  label: '📞 Téléphone'  },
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

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">📝 Notes (optionnel)</label>
            <textarea value={form.notes}
              onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              placeholder="Instructions particulières, documents à apporter..."
              rows={2}
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-400 resize-none"/>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button onClick={onClose}
            className="flex-1 py-2.5 rounded-xl text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 transition">
            Annuler
          </button>
          <button onClick={handleSubmit} disabled={loading}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white transition disabled:opacity-50"
            style={{ background: 'linear-gradient(135deg, #1e3a5f, #2c5364)' }}>
            {loading ? 'Envoi...' : "📅 Envoyer l'invitation"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Page principale ────────────────────────────────────────────────────────────
export default function CandidateDetail() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [candidate, setCandidate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
  const [showInterviewModal, setShowInterviewModal] = useState(false);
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
    candidatesAPI.getById(id)
      .then(r => setCandidate(r.data))
      .catch(() => navigate('/candidates'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleRegenerate = async () => {
    setRegenerating(true);
    try {
      const { data } = await candidatesAPI.regenerateQuestions(id);
      setCandidate(data);
    } catch {}
    setRegenerating(false);
  };

  // ✅ Retenir → ouvre le formulaire d'entretien automatiquement
  const handleRetenir = async () => {
    try {
      await candidatesAPI.update(candidate.id, { status: 'shortlisted' });
      setCandidate(c => ({ ...c, status: 'shortlisted' }));
      setShowInterviewModal(true);
    } catch {}
  };

  const handleRejeter = async () => {
    try {
      await candidatesAPI.update(candidate.id, { status: 'rejected' });
      setCandidate(c => ({ ...c, status: 'rejected' }));
    } catch {}
  };

  if (loading) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar currentPath="/candidates" onLogout={handleLogout} />
        <main className="flex-1 flex items-center justify-center">
          <p className="text-gray-400 text-sm">Chargement du profil...</p>
        </main>
      </div>
    );
  }

  if (!candidate) return null;

  const globalPct = candidate.global_score != null ? Math.round(candidate.global_score * 100) : null;

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar currentPath="/candidates" onLogout={handleLogout} />
      <main className="flex-1 px-8 py-8 overflow-y-auto">

        {/* Toast */}
        {toast && (
          <div className="fixed top-4 right-4 z-50 bg-green-600 text-white px-5 py-3 rounded-xl shadow-lg text-sm font-medium">
            {toast}
          </div>
        )}

        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <Link to="/candidates" className="text-xs text-gray-400 hover:text-gray-600 mb-2 block">← Retour candidats</Link>
            <h1 className="text-2xl font-bold text-gray-900">{candidate.name}</h1>
            <p className="text-sm text-gray-500 mt-0.5">{candidate.email} {candidate.phone && `· ${candidate.phone}`}</p>
          </div>
          {globalPct != null && (
            <div className={`text-center px-6 py-3 rounded-2xl ${globalPct >= 75 ? 'bg-green-50' : globalPct >= 50 ? 'bg-amber-50' : 'bg-red-50'}`}>
              <p className={`text-3xl font-bold ${globalPct >= 75 ? 'text-green-600' : globalPct >= 50 ? 'text-amber-600' : 'text-red-500'}`}>{globalPct}%</p>
              <p className="text-xs text-gray-500 mt-0.5">Score global</p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

          {/* Colonne gauche */}
          <div className="lg:col-span-2 space-y-5">

            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <h2 className="text-sm font-semibold text-gray-900 mb-3">Compétences techniques</h2>
              <div className="flex flex-wrap gap-1.5">
                {(candidate.skills || []).map(s => (
                  <span key={s} className="text-xs bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full">{s}</span>
                ))}
                {!candidate.skills?.length && <p className="text-xs text-gray-400">Aucune compétence extraite</p>}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <h2 className="text-sm font-semibold text-gray-900 mb-3">Expériences</h2>
              {(candidate.experience || []).length ? candidate.experience.map((e, i) => (
                <div key={i} className="mb-3 pb-3 border-b border-gray-50 last:border-0 last:mb-0">
                  <p className="text-sm font-medium text-gray-800">{e.title}</p>
                  {e.years && <p className="text-xs text-gray-400">{e.years}</p>}
                </div>
              )) : <p className="text-xs text-gray-400">Aucune expérience extraite</p>}
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <h2 className="text-sm font-semibold text-gray-900 mb-3">Formation</h2>
              {(candidate.education || []).length ? candidate.education.map((e, i) => (
                <div key={i} className="mb-2">
                  <span className="text-xs bg-purple-50 text-purple-700 px-2.5 py-1 rounded-full font-medium">{e.degree}</span>
                  {e.detail && <p className="text-xs text-gray-500 mt-1 ml-1">{e.detail}</p>}
                </div>
              )) : <p className="text-xs text-gray-400">Aucune formation extraite</p>}
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-gray-900">Questions d'entretien IA</h2>
                <button onClick={handleRegenerate} disabled={regenerating}
                  className="text-xs text-blue-600 hover:text-blue-700 font-medium disabled:opacity-50">
                  {regenerating ? 'Génération...' : '↻ Regénérer'}
                </button>
              </div>
              {(candidate.questions || []).length ? (
                <ol className="space-y-3">
                  {candidate.questions.map((q, i) => (
                    <li key={q.id} className="flex gap-3">
                      <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">{i + 1}</span>
                      <div>
                        <p className="text-sm text-gray-800">{q.question}</p>
                        <div className="flex gap-2 mt-1">
                          {q.category && <span className="text-xs text-gray-400">{q.category}</span>}
                          {q.difficulty && <span className={`text-xs px-1.5 py-0.5 rounded ${q.difficulty === 'difficile' ? 'bg-red-50 text-red-600' : q.difficulty === 'moyen' ? 'bg-amber-50 text-amber-600' : 'bg-green-50 text-green-600'}`}>{q.difficulty}</span>}
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-xs text-gray-400">Les questions seront générées automatiquement après le traitement du CV.</p>
              )}
            </div>
          </div>

          {/* Colonne droite */}
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <h2 className="text-sm font-semibold text-gray-900 mb-4">Détail du score</h2>
              <ScoreBar label="Technique (×50%)" value={candidate.tech_score} />
              <ScoreBar label="Expérience (×30%)" value={candidate.exp_score} />
              <ScoreBar label="Formation (×20%)" value={candidate.edu_score} />
              {candidate.global_score == null && (
                <p className="text-xs text-amber-600 mt-3">Score non calculé — associez ce candidat à une offre.</p>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <h2 className="text-sm font-semibold text-gray-900 mb-3">Langues</h2>
              <div className="flex flex-wrap gap-1.5">
                {(candidate.languages || []).map(l => (
                  <span key={l} className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full">{l}</span>
                ))}
                {!candidate.languages?.length && <p className="text-xs text-gray-400">Non détectées</p>}
              </div>
            </div>


          </div>
        </div>
      </main>

      {/* Modal entretien */}
      {showInterviewModal && (
        <InterviewModal
          candidate={candidate}
          onClose={() => setShowInterviewModal(false)}
          onScheduled={() => {
            showToast('📅 Entretien planifié ! Notification envoyée au candidat.');
          }}
        />
      )}
    </div>
  );
}