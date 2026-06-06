import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Sidebar } from './Dashboard';
import { candidatesAPI, jobsAPI } from '../services/api';

const DIFFICULTY_COLORS = {
  facile:    'bg-green-50 text-green-700',
  moyen:     'bg-amber-50 text-amber-700',
  difficile: 'bg-red-50 text-red-600',
};

const CATEGORY_ICONS = {
  technique:      'M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4',
  comportemental: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z',
  situationnel:   'M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z',
};

export default function Questions() {
  const navigate = useNavigate();

  const [jobs, setJobs]                       = useState([]);
  const [candidates, setCandidates]           = useState([]);
  const [selectedJob, setSelectedJob]         = useState('');
  const [selectedCandidateId, setSelectedCandidateId] = useState(null);
  const [selectedCandidate, setSelectedCandidate]     = useState(null);
  const [loadingCandidates, setLoadingCandidates]     = useState(false);
  const [regenerating, setRegenerating]               = useState(false);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  // Charger les offres au montage
  useEffect(() => {
    jobsAPI.getAll({ active_only: false })
      .then(r => setJobs(r.data))
      .catch(() => {});
  }, []);

  // Charger les candidats quand l'offre change
  useEffect(() => {
    if (!selectedJob) {
      setCandidates([]);
      setSelectedCandidateId(null);
      setSelectedCandidate(null);
      return;
    }
    setLoadingCandidates(true);
    candidatesAPI.getAll({ job_id: selectedJob })
      .then(r => {
        setCandidates(r.data);
        setSelectedCandidateId(r.data[0]?.id || null);
      })
      .catch(() => setCandidates([]))
      .finally(() => setLoadingCandidates(false));
  }, [selectedJob]);

  // Charger le détail du candidat UNIQUEMENT quand l'ID change
  useEffect(() => {
    if (!selectedCandidateId) {
      setSelectedCandidate(null);
      return;
    }
    candidatesAPI.getById(selectedCandidateId)
      .then(r => setSelectedCandidate(r.data))
      .catch(() => {});
  }, [selectedCandidateId]);

  const handleRegenerate = async () => {
    if (!selectedCandidateId) return;
    setRegenerating(true);
    try {
      const { data } = await candidatesAPI.regenerateQuestions(selectedCandidateId);
      setSelectedCandidate(data); // mise à jour directe sans re-fetch
    } catch (e) {
      console.error('[Regenerate]', e);
    } finally {
      setRegenerating(false);
    }
  };

  const questions = selectedCandidate?.questions || [];

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar currentPath="/questions" onLogout={handleLogout} />
      <main className="flex-1 px-8 py-8">

        {/* En-tête */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Questions d'entretien IA</h1>
          <p className="text-sm text-gray-500 mt-1">Générées par Mistral 7B · Personnalisées par candidat</p>
        </div>

        {/* Filtres */}
        <div className="flex gap-3 mb-6">
          <select
            value={selectedJob}
            onChange={e => setSelectedJob(e.target.value)}
            className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-blue-400"
          >
            <option value="">— Sélectionner une offre —</option>
            {jobs.map(j => (
              <option key={j.id} value={j.id}>{j.title}</option>
            ))}
          </select>

          {candidates.length > 0 && (
            <select
              value={selectedCandidateId || ''}
              onChange={e => setSelectedCandidateId(Number(e.target.value))}
              className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-blue-400"
            >
              {candidates.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name}{c.global_score != null ? ` · ${Math.round(c.global_score * 100)}%` : ''}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* État vide : aucune offre sélectionnée */}
        {!selectedJob && (
          <div className="bg-white rounded-2xl border border-gray-100 py-20 text-center">
            <svg className="mx-auto mb-3 text-gray-200" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
            <p className="text-gray-400 text-sm">Sélectionnez une offre pour voir les questions</p>
          </div>
        )}

        {/* Chargement */}
        {selectedJob && loadingCandidates && (
          <div className="bg-white rounded-2xl border border-gray-100 py-16 text-center">
            <p className="text-gray-400 text-sm">Chargement des candidats...</p>
          </div>
        )}

        {/* Aucun candidat */}
        {selectedJob && !loadingCandidates && candidates.length === 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 py-16 text-center">
            <p className="text-gray-400 text-sm">Aucun candidat pour cette offre</p>
            <Link to="/upload" className="text-xs text-blue-600 mt-2 block hover:underline">
              Uploader des CVs →
            </Link>
          </div>
        )}

        {/* Contenu principal */}
        {selectedCandidate && !loadingCandidates && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

            {/* Profil candidat */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <h2 className="text-sm font-semibold text-gray-900 mb-4">Profil candidat</h2>
              <div className="mb-4">
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-sm font-semibold text-blue-700 mb-2">
                  {selectedCandidate.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                </div>
                <p className="text-sm font-medium text-gray-900">{selectedCandidate.name}</p>
                <p className="text-xs text-gray-400">{selectedCandidate.email}</p>
              </div>

              {selectedCandidate.global_score != null && (
                <div className="bg-gray-50 rounded-xl p-3 mb-4">
                  <p className="text-xs text-gray-500 mb-1">Score de matching</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {Math.round(selectedCandidate.global_score * 100)}%
                  </p>
                </div>
              )}

              <div>
                <p className="text-xs font-medium text-gray-500 mb-1.5">Compétences clés</p>
                <div className="flex flex-wrap gap-1">
                  {(selectedCandidate.skills || []).slice(0, 6).map(s => (
                    <span key={s} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">{s}</span>
                  ))}
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-gray-100">
                <Link to={`/candidates/${selectedCandidate.id}`}
                  className="text-xs text-blue-600 hover:underline">
                  Voir le profil complet →
                </Link>
              </div>
            </div>

            {/* Questions */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-5">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-sm font-semibold text-gray-900">Questions personnalisées</h2>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {questions.length} question{questions.length > 1 ? 's' : ''} générée{questions.length > 1 ? 's' : ''}
                  </p>
                </div>
                <button
                  onClick={handleRegenerate}
                  disabled={regenerating}
                  className="flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-700 font-medium disabled:opacity-50 border border-blue-200 hover:border-blue-400 rounded-lg px-3 py-1.5 transition"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                    className={regenerating ? 'animate-spin' : ''}>
                    <polyline points="23 4 23 10 17 10"/>
                    <path d="M20.49 15a9 9 0 11-2.12-9.36L23 10"/>
                  </svg>
                  {regenerating ? 'Génération...' : 'Regénérer'}
                </button>
              </div>

              {questions.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-gray-400 text-sm">
                    Les questions seront générées automatiquement après le traitement du CV.
                  </p>
                  <button
                    onClick={handleRegenerate}
                    disabled={regenerating}
                    className="mt-4 text-xs text-blue-600 hover:underline disabled:opacity-50"
                  >
                    Forcer la génération
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {questions.map((q, i) => (
                    <div key={q.id} className="border border-gray-100 rounded-xl p-4">
                      <div className="flex items-start gap-3">
                        <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                          {i + 1}
                        </span>
                        <div className="flex-1">
                          <p className="text-sm text-gray-800 leading-relaxed">{q.question}</p>
                          <div className="flex gap-2 mt-2 flex-wrap">
                            {q.category && (
                              <span className="flex items-center gap-1 text-xs text-gray-500 bg-gray-50 px-2 py-0.5 rounded-full">
                                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <path d={CATEGORY_ICONS[q.category] || CATEGORY_ICONS.technique}/>
                                </svg>
                                {q.category}
                              </span>
                            )}
                            {q.difficulty && (
                              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${DIFFICULTY_COLORS[q.difficulty] || 'bg-gray-100 text-gray-600'}`}>
                                {q.difficulty}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}