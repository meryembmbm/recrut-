import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sidebar } from './Dashboard';
import { jobsAPI } from '../services/api';

const DEPARTMENTS = ['IT', 'RH', 'Finance', 'Marketing', 'Juridique', 'Commercial', 'Logistique'];
const CONTRACTS   = ['CDI', 'CDD', 'Stage', 'Alternance', 'Freelance'];
const EXPERIENCES = ['Junior', 'Intermédiaire', 'Senior', 'Expert'];
const EDUCATIONS  = ['Bac', 'Bac+2', 'Bac+3', 'Bac+5', 'Doctorat'];
const STATUSES    = ['ouvert', 'en_cours', 'fermé'];
const STATUS_LABELS = { ouvert: 'Ouvert', en_cours: 'En cours', 'fermé': 'Fermé' };
const STATUS_COLORS = {
  ouvert:   'bg-green-100 text-green-700',
  en_cours: 'bg-amber-100 text-amber-700',
  'fermé':  'bg-gray-100 text-gray-500',
};

const EMPTY_FORM = {
  title: '', company: '', department: 'IT', contract: 'CDI', location: '',
  required_skills: [], description: '', salary_min: '', salary_max: '',
  deadline: '', experience_level: 'Junior', education_level: 'Bac+5', status: 'ouvert',
};

function Field({ label, required, error, children }) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1.5">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {children}
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
}
const inputCls = (err) =>
  `w-full border ${err ? 'border-red-300 bg-red-50' : 'border-gray-200'} rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50`;

function JobModal({ job, onClose, onSave }) {
  const [form, setForm] = useState(job ? {
    ...job,
    company: job.company || '',
    required_skills: job.required_skills || job.skills || [],
  } : EMPTY_FORM);
  const [skillInput, setSkillInput] = useState('');
  const [errors, setErrors]         = useState({});
  const [saving, setSaving]         = useState(false);

  const set = (field, val) => setForm(f => ({ ...f, [field]: val }));

  const addSkill = (e) => {
    if ((e.key === 'Enter' || e.key === ',') && skillInput.trim()) {
      e.preventDefault();
      const s = skillInput.trim().replace(/,$/, '');
      if (s && !form.required_skills.includes(s)) set('required_skills', [...form.required_skills, s]);
      setSkillInput('');
    }
  };
  const removeSkill = (s) => set('required_skills', form.required_skills.filter(x => x !== s));

  const validate = () => {
    const e = {};
    if (!form.title.trim())                e.title       = 'Obligatoire';
    if (!form.location.trim())             e.location    = 'Obligatoire';
    if (form.required_skills.length === 0) e.skills      = 'Ajoutez au moins une compétence';
    if (!form.description.trim())          e.description = 'Obligatoire';
    if (!form.deadline)                    e.deadline    = 'Obligatoire';
    if (form.salary_min && !/^\d+$/.test(String(form.salary_min)))
      e.salary_min = 'Chiffres uniquement, sans espaces (ex: 15000)';
    if (form.salary_max && !/^\d+$/.test(String(form.salary_max)))
      e.salary_max = 'Chiffres uniquement, sans espaces (ex: 25000)';
    if (form.salary_min && form.salary_max && Number(form.salary_min) > Number(form.salary_max))
      e.salary_max = 'Le salaire max doit être supérieur au salaire min';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      await onSave(form);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <h2 className="text-base font-semibold text-gray-900">
            {job ? "Modifier l'offre" : "Nouvelle offre d'emploi"}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div className="px-6 py-5 space-y-5">

          {/* Intitulé du poste */}
          <Field label="Intitulé du poste" required error={errors.title}>
            <input type="text" value={form.title} onChange={e => set('title', e.target.value)}
              placeholder="ex: Développeur React Senior" className={inputCls(errors.title)} />
          </Field>

          {/* Entreprise */}
          <Field label="Entreprise" error={errors.company}>
            <input type="text" value={form.company} onChange={e => set('company', e.target.value)}
              placeholder="ex: TechCorp, StartupIA..." className={inputCls(errors.company)} />
          </Field>

          {/* Département + Contrat */}
          <div className="grid grid-cols-2 gap-4">
            <Field label="Département" required>
              <select value={form.department} onChange={e => set('department', e.target.value)} className={inputCls()}>
                {DEPARTMENTS.map(d => <option key={d}>{d}</option>)}
              </select>
            </Field>
            <Field label="Type de contrat" required>
              <select value={form.contract} onChange={e => set('contract', e.target.value)} className={inputCls()}>
                {CONTRACTS.map(c => <option key={c}>{c}</option>)}
              </select>
            </Field>
          </div>

          {/* Localisation */}
          <Field label="Localisation" required error={errors.location}>
            <input type="text" value={form.location} onChange={e => set('location', e.target.value)}
              placeholder="Ville ou Télétravail" className={inputCls(errors.location)} />
          </Field>

          {/* Compétences requises */}
          <Field label="Compétences requises" required error={errors.skills}>
            <div className={`${inputCls(errors.skills)} min-h-[44px] flex flex-wrap gap-1.5 items-center`}>
              {form.required_skills.map(s => (
                <span key={s} className="flex items-center gap-1 bg-blue-50 text-blue-700 text-xs px-2 py-0.5 rounded-full">
                  {s}
                  <button onClick={() => removeSkill(s)} className="hover:text-red-500">×</button>
                </span>
              ))}
              <input value={skillInput} onChange={e => setSkillInput(e.target.value)} onKeyDown={addSkill}
                placeholder={form.required_skills.length === 0 ? 'Tapez une compétence puis Entrée...' : ''}
                className="flex-1 min-w-[120px] border-none outline-none text-sm bg-transparent" />
            </div>
          </Field>

          {/* Description */}
          <Field label="Description du poste" required error={errors.description}>
            <textarea value={form.description} onChange={e => set('description', e.target.value)}
              rows={3} placeholder="Contexte, missions, environnement de travail..."
              className={`${inputCls(errors.description)} resize-none`} />
          </Field>

          {/* Salaires */}
          <div className="grid grid-cols-2 gap-4">
            <Field label="Salaire min (MAD/an)" error={errors.salary_min}>
              <input
                type="text"
                inputMode="numeric"
                value={form.salary_min}
                onChange={e => {
                  const val = e.target.value.replace(/\s/g, '');
                  if (val === '' || /^\d+$/.test(val)) {
                    set('salary_min', val);
                    setErrors(err => ({ ...err, salary_min: undefined }));
                  } else {
                    setErrors(err => ({ ...err, salary_min: 'Chiffres uniquement, sans espaces (ex: 15000)' }));
                  }
                }}
                placeholder="ex: 15000"
                className={inputCls(errors.salary_min)}
              />
            </Field>
            <Field label="Salaire max (MAD/an)" error={errors.salary_max}>
              <input
                type="text"
                inputMode="numeric"
                value={form.salary_max}
                onChange={e => {
                  const val = e.target.value.replace(/\s/g, '');
                  if (val === '' || /^\d+$/.test(val)) {
                    set('salary_max', val);
                    setErrors(err => ({ ...err, salary_max: undefined }));
                  } else {
                    setErrors(err => ({ ...err, salary_max: 'Chiffres uniquement, sans espaces (ex: 25000)' }));
                  }
                }}
                placeholder="ex: 25000"
                className={inputCls(errors.salary_max)}
              />
            </Field>
          </div>

          {/* Expérience + Études + Deadline */}
          <div className="grid grid-cols-3 gap-4">
            <Field label="Niveau d'expérience">
              <select value={form.experience_level} onChange={e => set('experience_level', e.target.value)} className={inputCls()}>
                {EXPERIENCES.map(x => <option key={x}>{x}</option>)}
              </select>
            </Field>
            <Field label="Niveau d'études">
              <select value={form.education_level} onChange={e => set('education_level', e.target.value)} className={inputCls()}>
                {EDUCATIONS.map(x => <option key={x}>{x}</option>)}
              </select>
            </Field>
            <Field label="Date limite" required error={errors.deadline}>
              <input type="date" value={form.deadline} onChange={e => set('deadline', e.target.value)}
                className={inputCls(errors.deadline)} />
            </Field>
          </div>

          {/* Statut (modification uniquement) */}
          {job && (
            <Field label="Statut">
              <select value={form.status} onChange={e => set('status', e.target.value)} className={inputCls()}>
                {STATUSES.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
              </select>
            </Field>
          )}
        </div>

        <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100">
          <button onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl transition">
            Annuler
          </button>
          <button onClick={handleSubmit} disabled={saving}
            className="px-5 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition font-medium disabled:opacity-60">
            {saving ? 'Enregistrement...' : (job ? 'Enregistrer les modifications' : "Créer l'offre")}
          </button>
        </div>
      </div>
    </div>
  );
}

function DeleteModal({ job, onClose, onConfirm }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center">
        <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2">
            <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6m5 0V4h4v2"/>
          </svg>
        </div>
        <h3 className="text-base font-semibold text-gray-900 mb-1">Supprimer l'offre ?</h3>
        <p className="text-sm text-gray-500 mb-5">
          <span className="font-medium text-gray-700">"{job.title}"</span> sera archivée.
          Les candidatures restent accessibles.
        </p>
        <div className="flex gap-3">
          <button onClick={onClose}
            className="flex-1 px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl transition">
            Annuler
          </button>
          <button onClick={onConfirm}
            className="flex-1 px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-xl transition font-medium">
            Supprimer
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Jobs() {
  const navigate = useNavigate();
  const [jobs, setJobs]           = useState([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');
  const [filterStatus, setFilter] = useState('tous');
  const [showModal, setShowModal] = useState(false);
  const [editJob, setEditJob]     = useState(null);
  const [deleteJob, setDeleteJob] = useState(null);
  const [toast, setToast]         = useState(null);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const loadJobs = () => {
    setLoading(true);
    jobsAPI.getAll({ active_only: false })
      .then(r => setJobs(r.data))
      .catch(() => setJobs([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadJobs(); }, []);

  const filtered = jobs.filter(j => {
    const matchSearch = j.title.toLowerCase().includes(search.toLowerCase())
      || j.department.toLowerCase().includes(search.toLowerCase())
      || j.location.toLowerCase().includes(search.toLowerCase())
      || (j.company || '').toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === 'tous' || j.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSave = async (form) => {
    try {
      if (editJob) {
        await jobsAPI.update(editJob.id, form);
        showToast('Offre modifiée avec succès');
      } else {
        await jobsAPI.create(form);
        showToast('Offre créée avec succès');
      }
      loadJobs();
      setShowModal(false);
      setEditJob(null);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Erreur lors de la sauvegarde', 'error');
      throw err;
    }
  };

  const handleDelete = async () => {
    try {
      await jobsAPI.delete(deleteJob.id);
      showToast('Offre supprimée', 'info');
      loadJobs();
    } catch {
      showToast('Erreur lors de la suppression', 'error');
    }
    setDeleteJob(null);
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar currentPath="/jobs" onLogout={handleLogout} />

      <main className="flex-1 px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Offres d'emploi</h1>
            <p className="text-sm text-gray-500 mt-0.5">{jobs.length} offre{jobs.length > 1 ? 's' : ''} au total</p>
          </div>
          <button onClick={() => { setEditJob(null); setShowModal(true); }}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Nouvelle offre
          </button>
        </div>

        <div className="flex gap-3 mb-5">
          <div className="relative flex-1">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" width="14" height="14"
              viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Rechercher par titre, entreprise, département, ville..."
              className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-blue-400 bg-white" />
          </div>
          <div className="flex gap-1.5">
            {['tous', 'ouvert', 'en_cours', 'fermé'].map(s => (
              <button key={s} onClick={() => setFilter(s)}
                className={`px-3 py-2 rounded-xl text-xs font-medium transition ${
                  filterStatus === s ? 'bg-gray-900 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}>
                {s === 'tous' ? 'Tous' : STATUS_LABELS[s]}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-gray-100 py-16 text-center">
            <p className="text-gray-400 text-sm">Chargement...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 py-16 text-center">
            <p className="text-gray-400 text-sm">Aucune offre trouvée</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wide">Poste</th>
                  <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wide">Entreprise</th>
                  <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wide">Département</th>
                  <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wide">Contrat</th>
                  <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wide">Candidats</th>
                  <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wide">Statut</th>
                  <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wide">Deadline</th>
                  <th className="px-5 py-3.5"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(job => (
                  <tr key={job.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50 transition">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-gray-900">{job.title}</p>
                      <p className="text-xs text-gray-400">{job.location}</p>
                    </td>
                    <td className="px-5 py-3.5 text-gray-600">
                      {job.company || <span className="text-gray-300 italic">—</span>}
                    </td>
                    <td className="px-5 py-3.5 text-gray-600">{job.department}</td>
                    <td className="px-5 py-3.5 text-gray-600">{job.contract}</td>
                    <td className="px-5 py-3.5">
                      <span className="font-medium text-gray-900">{job.candidates_count ?? 0}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${STATUS_COLORS[job.status] || STATUS_COLORS.ouvert}`}>
                        {STATUS_LABELS[job.status] || job.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-gray-500 text-xs">{job.deadline}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5 justify-end">
                        <button onClick={() => { setEditJob(job); setShowModal(true); }}
                          className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition" title="Modifier">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                          </svg>
                        </button>
                        <button onClick={() => setDeleteJob(job)}
                          className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition" title="Supprimer">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="3 6 5 6 21 6"/>
                            <path d="M19 6l-1 14H6L5 6m5 0V4h4v2"/>
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {showModal && (
        <JobModal
          job={editJob}
          onClose={() => { setShowModal(false); setEditJob(null); }}
          onSave={handleSave}
        />
      )}
      {deleteJob && (
        <DeleteModal
          job={deleteJob}
          onClose={() => setDeleteJob(null)}
          onConfirm={handleDelete}
        />
      )}

      {toast && (
        <div className={`fixed bottom-6 right-6 flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium shadow-lg z-50 ${
          toast.type === 'success' ? 'bg-gray-900 text-white' :
          toast.type === 'error'   ? 'bg-red-600 text-white' :
          'bg-blue-50 text-blue-700'
        }`}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
          {toast.msg}
        </div>
      )}
    </div>
  );
}