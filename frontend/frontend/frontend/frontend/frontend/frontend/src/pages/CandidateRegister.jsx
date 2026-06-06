import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../services/api';

export default function CandidateRegister() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ full_name: '', email: '', password: '', confirm: '' });
  const [otpCode, setOtpCode] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const navigate = useNavigate();

  const handle = (e) => { setForm({ ...form, [e.target.name]: e.target.value }); setError(''); };

  const handleSendOTP = async (e) => {
    e.preventDefault();
    if (!form.full_name || !form.email || !form.password || !form.confirm) {
      setError('Veuillez remplir tous les champs.'); return;
    }
    if (form.password.length < 8) { setError('Le mot de passe doit contenir au moins 8 caractères.'); return; }
    if (form.password !== form.confirm) { setError('Les mots de passe ne correspondent pas.'); return; }
    setLoading(true);
    try {
      await authAPI.sendOTP(form.email, 'inscription');
      setStep(2);
      startResendTimer();
    } catch (err) {
      setError(err.response?.data?.detail || "Erreur lors de l'envoi du code.");
    } finally { setLoading(false); }
  };

  const handleVerifyAndRegister = async (e) => {
    e.preventDefault();
    if (otpCode.length !== 6) { setError('Veuillez saisir le code à 6 chiffres.'); return; }
    setLoading(true);
    try {
      await authAPI.registerWithOTP({
        full_name: form.full_name,
        email: form.email,
        password: form.password,
        role: 'candidate',
        otp_code: otpCode,
      });
      setSuccess(true);
      setTimeout(() => navigate('/candidate/login'), 2500);
    } catch (err) {
      setError(err.response?.data?.detail || 'Code invalide ou expiré.');
    } finally { setLoading(false); }
  };

  const startResendTimer = () => {
    setResendTimer(60);
    const interval = setInterval(() => {
      setResendTimer(prev => {
        if (prev <= 1) { clearInterval(interval); return 0; }
        return prev - 1;
      });
    }, 1000);
  };

  const handleResend = async () => {
    if (resendTimer > 0) return;
    setLoading(true);
    try {
      await authAPI.sendOTP(form.email, 'inscription');
      setOtpCode('');
      startResendTimer();
    } catch { setError('Erreur lors du renvoi.'); }
    finally { setLoading(false); }
  };

  if (success) return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Georgia', serif" }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: '72px', height: '72px', background: '#f0fdf4', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
        <h2 style={{ fontSize: '22px', fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>Compte candidat vérifié !</h2>
        <p style={{ fontSize: '13px', color: '#64748b' }}>Redirection vers la connexion...</p>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', display: 'flex', fontFamily: "'Georgia', serif" }}>

      {/* ── Panneau gauche — identique à CandidateLogin ── */}
      <div style={{
        width: '50%',
        background: 'linear-gradient(145deg, #0a1628 0%, #0f2847 45%, #1a3a5c 100%)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '48px',
        flexShrink: 0,
      }}>
        {/* Logo */}
        <div>
          <img src="/logo.png" alt="RecruitIA" style={{ height: '48px', width: '48px', objectFit: 'cover', borderRadius: '12px' }} />
        </div>

        {/* Contenu central */}
        <div>
          <div style={{ width: '48px', height: '3px', background: '#60a5fa', borderRadius: '2px', marginBottom: '28px' }} />
          <h2 style={{ fontSize: '2.6rem', fontWeight: 700, color: '#ffffff', lineHeight: 1.2, marginBottom: '20px', letterSpacing: '-0.02em' }}>
            Rejoignez<br/>la communauté.
          </h2>
          <p style={{ color: '#93c5fd', fontSize: '0.95rem', lineHeight: 1.7, maxWidth: '340px', marginBottom: '48px' }}>
            Créez votre profil candidat, déposez votre CV et laissez notre IA matcher votre profil aux meilleures offres.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {['Profil analysé par IA', 'Matching automatique', 'Suivi en temps réel'].map(text => (
              <div key={text} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ color: '#60a5fa', fontSize: '10px' }}>✦</span>
                <span style={{ color: '#bfdbfe', fontSize: '0.85rem' }}>{text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Stats */}
        <div style={{ display: 'flex', gap: '0', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '28px' }}>
          {[['++', 'Offres actives'], ['++', 'Entreprises'], ['++', 'Satisfaction']].map(([n, l], i) => (
            <div key={l} style={{
              flex: 1,
              paddingRight: i < 2 ? '24px' : '0',
              borderRight: i < 2 ? '1px solid rgba(255,255,255,0.1)' : 'none',
              marginRight: i < 2 ? '24px' : '0',
            }}>
              <p style={{ fontSize: '1.6rem', fontWeight: 700, color: '#ffffff', margin: 0, letterSpacing: '-0.02em' }}>{n}</p>
              <p style={{ fontSize: '0.75rem', color: '#93c5fd', margin: '4px 0 0' }}>{l}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Panneau droit formulaire ── */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 32px', background: '#f8fafc', overflowY: 'auto' }}>
        <div style={{ width: '100%', maxWidth: '400px' }}>

          {/* En-tête */}
          <div style={{ marginBottom: '28px' }}>
            <span style={{ fontSize: '11px', fontWeight: 600, color: '#1e40af', textTransform: 'uppercase', letterSpacing: '0.1em', background: '#eff6ff', padding: '5px 14px', borderRadius: '999px', border: '1px solid #bfdbfe' }}>
              Espace Candidat
            </span>
            <h1 style={{ fontSize: '2rem', fontWeight: 700, color: '#0f172a', margin: '20px 0 8px', letterSpacing: '-0.025em' }}>Inscription</h1>
            <p style={{ color: '#64748b', fontSize: '0.9rem', margin: 0 }}>Créez votre compte candidat gratuitement</p>
          </div>

          {/* Indicateur d'étapes */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{
                width: '28px', height: '28px', borderRadius: '50%',
                background: step >= 1 ? 'linear-gradient(135deg, #1e3a5f 0%, #1d4ed8 100%)' : '#e2e8f0',
                color: step >= 1 ? 'white' : '#94a3b8',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '12px', fontWeight: 700,
              }}>1</div>
              <span style={{ fontSize: '12px', color: step >= 1 ? '#0f172a' : '#94a3b8', fontWeight: step >= 1 ? 600 : 400 }}>Informations</span>
            </div>
            <div style={{ flex: 1, height: '1px', background: step >= 2 ? '#1d4ed8' : '#e2e8f0' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{
                width: '28px', height: '28px', borderRadius: '50%',
                background: step >= 2 ? 'linear-gradient(135deg, #1e3a5f 0%, #1d4ed8 100%)' : '#e2e8f0',
                color: step >= 2 ? 'white' : '#94a3b8',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '12px', fontWeight: 700,
              }}>2</div>
              <span style={{ fontSize: '12px', color: step >= 2 ? '#0f172a' : '#94a3b8', fontWeight: step >= 2 ? 600 : 400 }}>Vérification</span>
            </div>
          </div>

          {error && (
            <div style={{ background: '#fef2f2', borderLeft: '3px solid #f87171', color: '#b91c1c', fontSize: '0.85rem', padding: '12px 16px', borderRadius: '0 8px 8px 0', marginBottom: '20px' }}>
              {error}
            </div>
          )}

          {/* ── ÉTAPE 1 ── */}
          {step === 1 && (
            <form onSubmit={handleSendOTP} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {[
                { name: 'full_name', label: 'Nom complet',                   type: 'text',     placeholder: 'Sara Idrissi' },
                { name: 'email',     label: 'Email',                          type: 'email',    placeholder: 'vous@email.com' },
                { name: 'password',  label: 'Mot de passe (min. 8 car.)',     type: 'password', placeholder: '••••••••' },
                { name: 'confirm',   label: 'Confirmer le mot de passe',      type: 'password', placeholder: '••••••••' },
              ].map(f => (
                <div key={f.name}>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>
                    {f.label}
                  </label>
                  <input type={f.type} name={f.name} value={form[f.name]} onChange={handle}
                    placeholder={f.placeholder}
                    style={{ width: '100%', border: '1.5px solid #e2e8f0', background: '#ffffff', borderRadius: '10px', padding: '12px 16px', fontSize: '0.9rem', color: '#0f172a', outline: 'none', boxSizing: 'border-box' }}
                    onFocus={e => e.target.style.borderColor = '#3b82f6'}
                    onBlur={e => e.target.style.borderColor = '#e2e8f0'}
                  />
                  {f.name === 'confirm' && form.confirm && form.password === form.confirm && (
                    <p style={{ fontSize: '12px', color: '#16a34a', marginTop: '4px' }}>✓ Mots de passe identiques</p>
                  )}
                </div>
              ))}

              <button type="submit" disabled={loading}
                style={{ width: '100%', padding: '13px', borderRadius: '10px', border: 'none', fontSize: '0.9rem', fontWeight: 600, color: '#ffffff', background: loading ? '#94a3b8' : 'linear-gradient(135deg, #1e3a5f 0%, #1d4ed8 100%)', cursor: loading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginTop: '4px' }}>
                {loading ? 'Envoi du code...' : (
                  <>
                    <span>Recevoir le code de vérification</span>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M5 12h14M12 5l7 7-7 7"/>
                    </svg>
                  </>
                )}
              </button>
            </form>
          )}

          {/* ── ÉTAPE 2 ── */}
          {step === 2 && (
            <form onSubmit={handleVerifyAndRegister} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <p style={{ fontSize: '0.9rem', color: '#64748b', margin: '0 0 4px' }}>Code envoyé à</p>
                <p style={{ fontSize: '0.9rem', fontWeight: 600, color: '#1e40af', margin: 0 }}>{form.email}</p>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>
                  Code de vérification
                </label>
                <input
                  type="text"
                  value={otpCode}
                  onChange={e => { setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6)); setError(''); }}
                  placeholder="000000"
                  maxLength={6}
                  style={{ width: '100%', border: '2px solid #e2e8f0', borderRadius: '10px', padding: '14px', fontSize: '28px', fontWeight: 700, textAlign: 'center', letterSpacing: '0.45em', color: '#1e3a5f', outline: 'none', boxSizing: 'border-box' }}
                  onFocus={e => e.target.style.borderColor = '#3b82f6'}
                  onBlur={e => e.target.style.borderColor = '#e2e8f0'}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                  <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0 }}>⏱ Valable 10 minutes</p>
                  <button type="button" onClick={handleResend} disabled={resendTimer > 0}
                    style={{ background: 'none', border: 'none', cursor: resendTimer > 0 ? 'default' : 'pointer', fontSize: '12px', color: resendTimer > 0 ? '#94a3b8' : '#3b82f6' }}>
                    {resendTimer > 0 ? `Renvoyer dans ${resendTimer}s` : 'Renvoyer'}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={loading || otpCode.length !== 6}
                style={{ width: '100%', padding: '13px', borderRadius: '10px', border: 'none', fontSize: '0.9rem', fontWeight: 600, color: '#ffffff', background: (loading || otpCode.length !== 6) ? '#94a3b8' : 'linear-gradient(135deg, #1e3a5f 0%, #1d4ed8 100%)', cursor: (loading || otpCode.length !== 6) ? 'not-allowed' : 'pointer' }}>
                {loading ? 'Vérification...' : 'Confirmer et créer mon compte'}
              </button>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button type="button" onClick={() => { setStep(1); setOtpCode(''); setError(''); }}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M19 12H5M12 19l-7-7 7-7"/>
                  </svg>
                  Modifier l'email
                </button>
              </div>
            </form>
          )}

          <div style={{ marginTop: '28px', paddingTop: '24px', borderTop: '1px solid #e2e8f0', textAlign: 'center' }}>
            <p style={{ fontSize: '0.875rem', color: '#64748b', margin: 0 }}>
              Déjà un compte ?{' '}
              <Link to="/candidate/login" style={{ color: '#1d4ed8', fontWeight: 600, textDecoration: 'none' }}>Se connecter</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}