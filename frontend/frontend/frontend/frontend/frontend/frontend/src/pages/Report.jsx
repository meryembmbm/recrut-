import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sidebar } from './Dashboard';
import { jobsAPI, reportAPI } from '../services/api';

export default function Report() {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState('');
  const [topN, setTopN] = useState(5);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  useEffect(() => {
    jobsAPI.getAll({ active_only: false }).then(r => setJobs(r.data)).catch(() => {});
  }, []);

  const handleGenerate = async () => {
    if (!selectedJob) { setError('Veuillez sélectionner une offre.'); return; }
    setError('');
    setGenerating(true);
    try {
      const { data } = await reportAPI.generate(selectedJob, topN);
      const url = window.URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
      const job = jobs.find(j => String(j.id) === String(selectedJob));
      const a = document.createElement('a');
      a.href = url;
      a.download = `rapport_${job?.title?.replace(/\s+/g, '_') || selectedJob}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors de la génération du rapport.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar currentPath="/report" onLogout={handleLogout} />
      <main className="flex-1 px-8 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Rapport PDF</h1>
          <p className="text-sm text-gray-500 mt-1">Génère un rapport détaillé des meilleurs candidats pour une offre</p>
        </div>

        <div className="max-w-lg bg-white rounded-2xl border border-gray-100 p-6">
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-2">
                Offre d'emploi <span className="text-red-400">*</span>
              </label>
              <select value={selectedJob} onChange={e => setSelectedJob(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-400">
                <option value="">— Sélectionner une offre —</option>
                {jobs.map(j => (
                  <option key={j.id} value={j.id}>{j.title} · {j.location}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-2">
                Nombre de candidats à inclure
              </label>
              <div className="flex gap-2">
                {[3, 5, 10].map(n => (
                  <button key={n} onClick={() => setTopN(n)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
                      topN === n ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}>
                    Top {n}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">
                {error}
              </div>
            )}

            <div className="pt-2 border-t border-gray-100">
              <div className="bg-gray-50 rounded-xl p-4 mb-4 text-xs text-gray-600 space-y-1">
                <p>Le rapport PDF inclura :</p>
                <p>· Profil complet de chaque candidat retenu</p>
                <p>· Scores détaillés (technique, expérience, formation)</p>
                <p>· Compétences extraites via NLP</p>
                <p>· Questions d'entretien générées par Mistral 7B</p>
              </div>
              <button
                onClick={handleGenerate}
                disabled={generating || !selectedJob}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-3 rounded-xl transition disabled:opacity-50"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                  <path d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                </svg>
                {generating ? 'Génération en cours...' : 'Générer et télécharger le PDF'}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}