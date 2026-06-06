import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { candidatePublicAPI } from '../services/api';
import { CandidateNav } from './CandidateOffers';

export default function CandidateApply() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [file, setFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const onLogout = () => {
    localStorage.removeItem('candidate_token');
    localStorage.removeItem('candidate_user');
    navigate('/candidate/login');
  };

  useEffect(() => {
    candidatePublicAPI.getOfferById(jobId)
      .then(r => setJob(r.data))
      .catch(() => navigate('/candidate/offers'));
  }, [jobId]);

  const handleFile = (f) => {
    if (!f) return;
    const allowed = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowed.includes(f.type)) { setError('Format accepté : PDF ou DOCX uniquement.'); return; }
    if (f.size > 10 * 1024 * 1024) { setError('Le fichier ne doit pas dépasser 10 Mo.'); return; }
    setFile(f);
    setError('');
  };

  const handleDrop = (e) => {
    e.preventDefault(); setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) { setError('Veuillez ajouter votre CV.'); return; }
    setLoading(true);
    try {
      await candidatePublicAPI.submitApplication(jobId, file);
      setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors de la soumission. Veuillez réessayer.');
    } finally { setLoading(false); }
  };

  if (success) return (
    <div className="min-h-screen bg-gray-50" style={{ fontFamily: "'Georgia', serif" }}>
      <CandidateNav onLogout={onLogout} />
      <div className="max-w-lg mx-auto px-6 py-20 text-center">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-3">Candidature envoyée !</h2>
        <p className="text-gray-500 text-sm leading-relaxed mb-2">
          Votre CV a été soumis pour le poste <strong className="text-gray-700">"{job?.title}"</strong>.
        </p>
        <p className="text-gray-400 text-sm mb-8">Notre IA analyse votre profil. Suivez l'avancement dans "Mes candidatures".</p>
        <div className="flex gap-3 justify-center">
          <Link to="/candidate/my-applications"
            className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white"
            style={{ background: 'linear-gradient(135deg, #1e3a5f, #2c5364)' }}>
            Voir mes candidatures
          </Link>
          <Link to="/candidate/offers"
            className="px-5 py-2.5 rounded-xl text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 transition">
            Voir d'autres offres
          </Link>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50" style={{ fontFamily: "'Georgia', serif" }}>
      <CandidateNav onLogout={onLogout} />

      <div className="max-w-2xl mx-auto px-6 py-10">
        <Link to="/candidate/offers" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800 mb-6 transition">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 5l-7 7 7 7"/>
          </svg>
          Retour aux offres
        </Link>

        {job && (
          <div className="bg-white rounded-2xl border border-gray-100 p-5 mb-6 flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: 'linear-gradient(135deg, #1e3a5f, #2c5364)' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                <rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"/>
              </svg>
            </div>
            <div>
              <h2 className="font-bold text-gray-900">{job.title}</h2>
              <p className="text-sm text-gray-500">{job.company} · {job.location} · {job.contract}</p>
              {(job.required_skills || []).length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {job.required_skills.slice(0, 5).map(s => (
                    <span key={s} className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full">{s}</span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-gray-100 p-7">
          <h1 className="text-xl font-bold text-gray-900 mb-1">Soumettre votre candidature</h1>
          <p className="text-sm text-gray-500 mb-7">Déposez votre CV pour postuler. Notre IA analysera votre profil.</p>

          {error && (
            <div className="bg-red-50 border-l-4 border-red-400 text-red-700 text-sm px-4 py-3 rounded-lg mb-5">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Drop zone */}
            <div
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-2xl p-10 text-center transition cursor-pointer mb-6 ${
                dragOver ? 'border-blue-400 bg-blue-50' :
                file ? 'border-green-400 bg-green-50' :
                'border-gray-200 hover:border-gray-300 bg-gray-50'
              }`}
              onClick={() => document.getElementById('cv-input').click()}>
              <input id="cv-input" type="file" accept=".pdf,.docx" className="hidden"
                onChange={e => handleFile(e.target.files[0])} />

              {file ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800 text-sm">{file.name}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{(file.size / 1024).toFixed(0)} Ko</p>
                  </div>
                  <button type="button" onClick={e => { e.stopPropagation(); setFile(null); }}
                    className="text-xs text-red-500 hover:underline">Changer le fichier</button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2">
                      <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/>
                    </svg>
                  </div>
                  <div>
                    <p className="font-semibold text-gray-700 text-sm">Glissez votre CV ici</p>
                    <p className="text-xs text-gray-400 mt-0.5">ou cliquez pour parcourir · PDF ou DOCX · max 10 Mo</p>
                  </div>
                </div>
              )}
            </div>

            <div className="bg-blue-50 rounded-xl p-4 mb-6 flex gap-3">
              <svg className="shrink-0 mt-0.5" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              <p className="text-xs text-blue-700 leading-relaxed">
                Votre CV sera analysé automatiquement par notre IA pour extraire vos compétences et calculer votre score de compatibilité avec cette offre.
              </p>
            </div>

            <button type="submit" disabled={loading || !file}
              className="w-full py-3.5 rounded-xl text-sm font-semibold text-white transition disabled:opacity-50 flex items-center justify-center gap-2"
              style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #2c5364 100%)' }}>
              {loading ? (
                <><svg className="animate-spin" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" strokeOpacity="0.25"/>
                  <path d="M21 12a9 9 0 00-9-9"/>
                </svg>Envoi en cours...</>
              ) : (
                <><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/>
                </svg>Envoyer ma candidature</>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
