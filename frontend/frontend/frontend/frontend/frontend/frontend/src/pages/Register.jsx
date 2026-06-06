import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../services/api';

export default function Register() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ full_name: '', email: '', password: '', confirm: '' });
  const [otpCode, setOtpCode] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSendOTP = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.full_name || !form.email || !form.password || !form.confirm) {
      setError('Veuillez remplir tous les champs.'); return;
    }
    if (form.password.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères.'); return;
    }
    if (form.password !== form.confirm) {
      setError('Les mots de passe ne correspondent pas.'); return;
    }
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
    setError('');
    if (otpCode.length !== 6) {
      setError('Veuillez saisir le code à 6 chiffres.'); return;
    }
    setLoading(true);
    try {
      await authAPI.registerWithOTP({
        full_name: form.full_name,
        email: form.email,
        password: form.password,
        role: 'recruiter',
        otp_code: otpCode,
      });
      setSuccess(true);
      setTimeout(() => navigate('/login'), 2500);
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
    setError('');
    setLoading(true);
    try {
      await authAPI.sendOTP(form.email, 'inscription');
      setOtpCode('');
      startResendTimer();
    } catch (err) {
      setError('Erreur lors du renvoi du code.');
    } finally { setLoading(false); }
  };

  const inputStyle = {
    width: '100%',
    border: '1px solid #e2e8f0',
    borderRadius: '10px',
    padding: '11px 14px',
    fontSize: '14px',
    outline: 'none',
    boxSizing: 'border-box',
    background: 'white',
  };

  const labelStyle = {
    display: 'block',
    fontSize: '12px',
    fontWeight: 600,
    color: '#475569',
    marginBottom: '6px',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  };

  if (success) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', background: '#f1f5f9', fontFamily: 'system-ui, sans-serif', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: '72px', height: '72px', background: '#f0fdf4', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
          <h2 style={{ fontSize: '22px', fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>Compte vérifié !</h2>
          <p style={{ fontSize: '13px', color: '#64748b' }}>Votre email a été confirmé. Redirection vers la connexion...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: '#f1f5f9', fontFamily: 'system-ui, sans-serif' }}>

      {/* ── Panneau gauche bleu nuit ── */}
      <div style={{
        width: '42%',
        background: '#1e3a5f',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '48px 40px',
        flexShrink: 0,
      }}>
        <img src="/logo.png" alt="RecruitIA" style={{ height: '80px', objectFit: 'contain', marginBottom: '28px' }} />
        <h1 style={{ fontSize: '26px', fontWeight: 700, color: 'white', textAlign: 'center', marginBottom: '12px', lineHeight: 1.3 }}>
          Rejoignez RecruitIA
        </h1>
        <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.65)', textAlign: 'center', lineHeight: 1.7, maxWidth: '300px' }}>
          Créez votre compte recruteur et accédez à une plateforme de recrutement intelligente.
        </p>

        <div style={{ marginTop: '48px', display: 'flex', flexDirection: 'column', gap: '16px', width: '100%', maxWidth: '280px' }}>
          {[
            { icon: '🤖', label: 'Analyse IA des CVs' },
            { icon: '📊', label: 'Scoring automatique' },
            { icon: '📅', label: 'Planification entretiens' },
          ].map(f => (
            <div key={f.label} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '34px', height: '34px', background: 'rgba(255,255,255,0.12)', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', flexShrink: 0 }}>
                {f.icon}
              </div>
              <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.8)', fontWeight: 500 }}>{f.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Panneau droit formulaire ── */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 32px', overflowY: 'auto' }}>
        <div style={{ width: '100%', maxWidth: '420px' }}>

          {/* Indicateur d'étapes */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '28px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{
                width: '28px', height: '28px', borderRadius: '50%',
                background: step >= 1 ? '#1e3a5f' : '#e2e8f0',
                color: step >= 1 ? 'white' : '#94a3b8',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '12px', fontWeight: 700,
              }}>1</div>
              <span style={{ fontSize: '12px', color: step >= 1 ? '#1e3a5f' : '#94a3b8', fontWeight: step >= 1 ? 600 : 400 }}>Informations</span>
            </div>
            <div style={{ height: '1px', width: '32px', background: step >= 2 ? '#1e3a5f' : '#e2e8f0' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{
                width: '28px', height: '28px', borderRadius: '50%',
                background: step >= 2 ? '#1e3a5f' : '#e2e8f0',
                color: step >= 2 ? 'white' : '#94a3b8',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '12px', fontWeight: 700,
              }}>2</div>
              <span style={{ fontSize: '12px', color: step >= 2 ? '#1e3a5f' : '#94a3b8', fontWeight: step >= 2 ? 600 : 400 }}>Vérification</span>
            </div>
          </div>

          {error && (
            <div style={{ background: '#fef2f2', borderLeft: '3px solid #ef4444', color: '#b91c1c', fontSize: '13px', padding: '12px 14px', borderRadius: '10px', marginBottom: '20px' }}>
              {error}
            </div>
          )}

          {/* ── ÉTAPE 1 : Formulaire ── */}
          {step === 1 && (
            <>
              <h2 style={{ fontSize: '22px', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>Inscription</h2>
              <p style={{ fontSize: '13px', color: '#94a3b8', marginBottom: '28px' }}>Créez votre espace recruteur</p>

              <form onSubmit={handleSendOTP}>
                <div style={{ marginBottom: '16px' }}>
                  <label style={labelStyle}>Nom complet <span style={{ color: '#ef4444' }}>*</span></label>
                  <input type="text" name="full_name" value={form.full_name} onChange={handleChange}
                    placeholder="Houda Alami" style={inputStyle} />
                </div>
                <div style={{ marginBottom: '16px' }}>
                  <label style={labelStyle}>Email <span style={{ color: '#ef4444' }}>*</span></label>
                  <input type="email" name="email" value={form.email} onChange={handleChange}
                    placeholder="houda@entreprise.com" style={inputStyle} />
                </div>
                <div style={{ marginBottom: '16px' }}>
                  <label style={labelStyle}>
                    Mot de passe <span style={{ color: '#ef4444' }}>*</span>
                    <span style={{ color: '#94a3b8', fontWeight: 400, textTransform: 'none', letterSpacing: 0, marginLeft: '4px' }}>(min. 8 caractères)</span>
                  </label>
                  <input type="password" name="password" value={form.password} onChange={handleChange}
                    placeholder="••••••••" style={inputStyle} />
                </div>
                <div style={{ marginBottom: '24px' }}>
                  <label style={labelStyle}>Confirmer le mot de passe <span style={{ color: '#ef4444' }}>*</span></label>
                  <input type="password" name="confirm" value={form.confirm} onChange={handleChange}
                    placeholder="••••••••" style={inputStyle} />
                  {form.confirm && form.password === form.confirm && (
                    <p style={{ fontSize: '12px', color: '#16a34a', marginTop: '4px' }}>✓ Mots de passe identiques</p>
                  )}
                </div>
                <button type="submit" disabled={loading} style={{
                  width: '100%', background: '#1e3a5f', color: 'white', border: 'none',
                  borderRadius: '10px', padding: '13px', fontSize: '14px', fontWeight: 600,
                  cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                }}>
                  {loading ? 'Envoi du code...' : (
                    <>
                      <span>Recevoir le code de vérification</span>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M5 12h14M12 5l7 7-7 7"/>
                      </svg>
                    </>
                  )}
                </button>
              </form>
            </>
          )}

          {/* ── ÉTAPE 2 : Saisie OTP ── */}
          {step === 2 && (
            <>
              <h2 style={{ fontSize: '22px', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>Vérifiez votre email</h2>
              <p style={{ fontSize: '13px', color: '#94a3b8', marginBottom: '6px' }}>
                Nous avons envoyé un code à 6 chiffres à
              </p>
              <p style={{ fontSize: '13px', fontWeight: 600, color: '#1e3a5f', marginBottom: '28px' }}>{form.email}</p>

              <form onSubmit={handleVerifyAndRegister}>
                <div style={{ marginBottom: '20px' }}>
                  <label style={labelStyle}>Code de vérification</label>
                  <input
                    type="text"
                    value={otpCode}
                    onChange={e => { setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6)); setError(''); }}
                    placeholder="000000"
                    maxLength={6}
                    style={{
                      ...inputStyle,
                      fontSize: '28px',
                      fontWeight: 700,
                      textAlign: 'center',
                      letterSpacing: '0.45em',
                      color: '#1e3a5f',
                      padding: '14px',
                    }}
                  />
                  <p style={{ fontSize: '12px', color: '#94a3b8', marginTop: '6px', textAlign: 'center' }}>⏱ Code valable 10 minutes</p>
                </div>

                <button type="submit" disabled={loading || otpCode.length !== 6} style={{
                  width: '100%', background: '#1e3a5f', color: 'white', border: 'none',
                  borderRadius: '10px', padding: '13px', fontSize: '14px', fontWeight: 600,
                  cursor: (loading || otpCode.length !== 6) ? 'not-allowed' : 'pointer',
                  opacity: (loading || otpCode.length !== 6) ? 0.6 : 1,
                  marginBottom: '16px',
                }}>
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
                  <button type="button" onClick={handleResend} disabled={resendTimer > 0}
                    style={{ background: 'none', border: 'none', cursor: resendTimer > 0 ? 'default' : 'pointer', fontSize: '13px', color: resendTimer > 0 ? '#94a3b8' : '#1e3a5f', fontWeight: 500 }}>
                    {resendTimer > 0 ? `Renvoyer dans ${resendTimer}s` : 'Renvoyer le code'}
                  </button>
                </div>
              </form>
            </>
          )}

          <div style={{ borderTop: '1px solid #e2e8f0', marginTop: '24px', paddingTop: '20px', textAlign: 'center', fontSize: '13px', color: '#64748b' }}>
            Déjà un compte ?{' '}
            <Link to="/login" style={{ color: '#1e3a5f', fontWeight: 600, textDecoration: 'none' }}>Se connecter</Link>
          </div>

          <p style={{ textAlign: 'center', fontSize: '11px', color: '#94a3b8', marginTop: '20px' }}>
            Sécurisé par JWT · RGPD conforme
          </p>
        </div>
      </div>
    </div>
  );
}