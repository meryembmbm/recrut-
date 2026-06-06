import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Sidebar } from './Dashboard';
import { jobsAPI, candidatesAPI } from '../services/api';

export default function Upload() {
  const navigate = useNavigate();
  const fileInputRef = useRef();
  const [jobs, setJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState('');
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [dragging, setDragging] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  useEffect(() => {
    setLoadingJobs(true);
    jobsAPI.getAll({ active_only: true })
      .then(r => setJobs(r.data))
      .catch(() => {})
      .finally(() => setLoadingJobs(false));
  }, []);

  const addFiles = (newFiles) => {
    const valid = Array.from(newFiles).filter(f =>
      f.type === 'application/pdf' ||
      f.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    setFiles(prev => [...prev, ...valid.map(f => ({ file: f, status: 'pending' }))]);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  };

  const handleUploadAll = async () => {
    if (!files.length) return;
    setUploading(true);
    const updated = [...files];
    for (let i = 0; i < updated.length; i++) {
      if (updated[i].status === 'done') continue;
      try {
        const { data } = await candidatesAPI.upload(selectedJob || null, updated[i].file);
        updated[i] = { ...updated[i], status: 'done', candidate: data };
      } catch (err) {
        updated[i] = { ...updated[i], status: 'error', error: err.response?.data?.detail || 'Erreur' };
      }
      setFiles([...updated]);
    }
    setUploading(false);
  };

  const removeFile = (idx) => setFiles(f => f.filter((_, i) => i !== idx));

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar currentPath="/upload" onLogout={handleLogout} />
      <main className="flex-1 px-8 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Upload CVs</h1>
          <p className="text-sm text-gray-500 mt-1">Module 01 — Parsing & Extraction NLP automatique</p>
        </div>

        {/* Sélection de l'offre */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 mb-5">
          <label className="block text-xs font-medium text-gray-600 mb-2">
            Associer à une offre d'emploi <span className="text-gray-400">(optionnel)</span>
          </label>
          <select
            value={selectedJob}
            onChange={e => setSelectedJob(e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-400"
          >
            <option value="">— Aucune offre sélectionnée —</option>
            {loadingJobs ? (
              <option disabled>Chargement...</option>
            ) : (
              jobs.map(j => (
                <option key={j.id} value={j.id}>{j.title} · {j.location}</option>
              ))
            )}
          </select>
          {!selectedJob && (
            <p className="text-xs text-amber-600 mt-1.5">
              Sans offre associée, le scoring IA ne sera pas calculé.
            </p>
          )}
          {selectedJob && (
            <p className="text-xs text-green-600 mt-1.5">
              ✓ Offre sélectionnée — le score de matching sera calculé automatiquement.
            </p>
          )}
        </div>

        {/* Zone drag & drop */}
        <div
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current.click()}
          className={`bg-white rounded-2xl border-2 border-dashed py-14 text-center cursor-pointer transition mb-5 ${
            dragging ? 'border-blue-400 bg-blue-50' : 'border-gray-200 hover:border-blue-300'
          }`}
        >
          <svg className="mx-auto mb-3 text-gray-300" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/>
          </svg>
          <p className="text-sm font-medium text-gray-600">Glissez vos CVs ici</p>
          <p className="text-xs text-gray-400 mt-1">PDF ou DOCX · 10 Mo max par fichier</p>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.docx"
            className="hidden"
            onChange={e => addFiles(e.target.files)}
          />
        </div>

        {/* Liste des fichiers */}
        {files.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden mb-5">
            {files.map((f, i) => (
              <div key={i} className="flex items-center justify-between px-5 py-3 border-b border-gray-50 last:border-0">
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${
                    f.status === 'done' ? 'bg-green-500' :
                    f.status === 'error' ? 'bg-red-400' : 'bg-gray-300'
                  }`} />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{f.file.name}</p>
                    {f.status === 'done' && (
                      <p className="text-xs text-green-600">
                        Extrait : {f.candidate?.name} · {f.candidate?.skills?.length || 0} compétences
                      </p>
                    )}
                    {f.status === 'error' && <p className="text-xs text-red-500">{f.error}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-gray-400">{(f.file.size / 1024).toFixed(0)} Ko</span>
                  {f.status !== 'done' && (
                    <button onClick={(e) => { e.stopPropagation(); removeFile(i); }}
                      className="text-gray-300 hover:text-red-400 transition">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Bouton upload */}
        {files.length > 0 && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">
              {files.filter(f => f.status === 'done').length}/{files.length} traités
            </p>
            <div className="flex gap-3">
              {files.some(f => f.status === 'done') && (
                <Link to="/candidates"
                  className="px-4 py-2.5 text-sm text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition font-medium">
                  Voir les candidats →
                </Link>
              )}
              <button
                onClick={handleUploadAll}
                disabled={uploading || files.every(f => f.status === 'done')}
                className="px-5 py-2.5 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition font-medium disabled:opacity-50"
              >
                {uploading ? 'Traitement en cours...' : 'Analyser les CVs'}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}