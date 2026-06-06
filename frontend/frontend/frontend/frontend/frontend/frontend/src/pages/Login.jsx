import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../services/api';

function ForgotPasswordModal({ onClose }) {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  const startResendTimer = () => {
    setResendTimer(60);
    const interval = setInterval(() => {
      setResendTimer(prev => { if (prev <= 1) { clearInterval(interval); return 0; } return prev - 1; });
    }, 1000);
  };

  const handleSendCode = async () => {
    if (!email.trim()) { setError('Veuillez saisir votre email.'); return; }
    setLoading(true); setError('');
    try { await authAPI.forgotPassword(email); setStep(2); startResendTimer(); }
    catch (err) { setError(err.response?.data?.detail || "Erreur lors de l'envoi."); }
    finally { setLoading(false); }
  };

  const handleReset = async () => {
    if (otpCode.length !== 6) { setError('Veuillez saisir le code à 6 chiffres.'); return; }
    if (newPassword.length < 8) { setError('Le mot de passe doit contenir au moins 8 caractères.'); return; }
    if (newPassword !== confirmPassword) { setError('Les mots de passe ne correspondent pas.'); return; }
    setLoading(true); setError('');
    try { await authAPI.resetPassword(email, otpCode, newPassword); setSuccess(true); }
    catch (err) { setError(err.response?.data?.detail || 'Code invalide ou expiré.'); }
    finally { setLoading(false); }
  };

  const handleResend = async () => {
    if (resendTimer > 0) return;
    setLoading(true);
    try { await authAPI.forgotPassword(email); setOtpCode(''); startResendTimer(); }
    catch { setError('Erreur lors du renvoi.'); }
    finally { setLoading(false); }
  };

  const iStyle = { width: '100%', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '10px 14px', fontSize: '13px', outline: 'none', marginBottom: '12px', boxSizing: 'border-box' };
  const btnPrimary = { width: '100%', background: '#1e3a5f', color: 'white', border: 'none', borderRadius: '10px', padding: '11px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' };
  const btnSecondary = { flex: 1, background: '#f1f5f9', color: '#475569', border: 'none', borderRadius: '10px', padding: '10px', fontSize: '13px', cursor: 'pointer' };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.45)', padding: '16px' }}>
      <div style={{ background: 'white', borderRadius: '16px', width: '100%', maxWidth: '380px', padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#0f172a' }}>
            {success ? '✓ Mot de passe modifié' : 'Mot de passe oublié'}
          </h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        {error && <div style={{ background: '#fef2f2', borderLeft: '3px solid #ef4444', color: '#b91c1c', fontSize: '12px', padding: '10px 12px', borderRadius: '8px', marginBottom: '14px' }}>{error}</div>}

        {success && (
          <div style={{ textAlign: 'center', padding: '12px 0' }}>
            <div style={{ width: '52px', height: '52px', background: '#f0fdf4', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            <p style={{ fontSize: '14px', fontWeight: 600, color: '#0f172a', marginBottom: '6px' }}>Mot de passe réinitialisé !</p>
            <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '18px' }}>Vous pouvez maintenant vous connecter.</p>
            <button onClick={onClose} style={btnPrimary}>Se connecter</button>
          </div>
        )}

        {!success && step === 1 && (
          <>
            <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '16px' }}>Saisissez votre email pour recevoir un code de réinitialisation.</p>
            <input type="email" value={email} onChange={e => { setEmail(e.target.value); setError(''); }} placeholder="votre@email.com" style={iStyle} />
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={onClose} style={btnSecondary}>Annuler</button>
              <button onClick={handleSendCode} disabled={loading || !email.trim()} style={{ ...btnPrimary, flex: 1, opacity: (loading || !email.trim()) ? 0.6 : 1 }}>
                {loading ? 'Envoi...' : 'Envoyer le code'}
              </button>
            </div>
          </>
        )}

        {!success && step === 2 && (
          <>
            <div style={{ background: '#eff6ff', borderRadius: '10px', padding: '10px 12px', marginBottom: '16px', textAlign: 'center', fontSize: '12px', color: '#1d4ed8' }}>
              Code envoyé à <strong>{email}</strong>
            </div>
            <label style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', display: 'block', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Code reçu</label>
            <input type="text" value={otpCode} onChange={e => { setOtpCode(e.target.value.replace(/\D/g,'').slice(0,6)); setError(''); }}
              placeholder="000000" maxLength={6}
              style={{ ...iStyle, fontSize: '22px', fontWeight: 700, textAlign: 'center', letterSpacing: '0.4em', color: '#1e3a5f' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '-8px', marginBottom: '14px' }}>
              <button type="button" onClick={handleResend} disabled={resendTimer > 0} style={{ background: 'none', border: 'none', cursor: resendTimer > 0 ? 'default' : 'pointer', fontSize: '12px', color: resendTimer > 0 ? '#94a3b8' : '#1d4ed8' }}>
                {resendTimer > 0 ? `Renvoyer dans ${resendTimer}s` : 'Renvoyer'}
              </button>
            </div>
            <label style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', display: 'block', marginBottom: '6px' }}>Nouveau mot de passe</label>
            <input type="password" value={newPassword} onChange={e => { setNewPassword(e.target.value); setError(''); }} placeholder="••••••••" style={iStyle} />
            <label style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', display: 'block', marginBottom: '6px' }}>Confirmer</label>
            <input type="password" value={confirmPassword} onChange={e => { setConfirmPassword(e.target.value); setError(''); }} placeholder="••••••••" style={{ ...iStyle, marginBottom: '18px' }} />
            <button onClick={handleReset} disabled={loading || otpCode.length !== 6 || !newPassword || !confirmPassword}
              style={{ ...btnPrimary, opacity: (loading || otpCode.length !== 6 || !newPassword || !confirmPassword) ? 0.6 : 1 }}>
              {loading ? 'Réinitialisation...' : 'Réinitialiser le mot de passe'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (!email || !password) { setError('Veuillez remplir tous les champs.'); return; }
    setLoading(true);
    try {
      const { data } = await authAPI.login(email, password);
      localStorage.setItem('token', data.access_token);
      const { data: user } = await authAPI.meWithToken(data.access_token);
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.removeItem('candidate_token');
      localStorage.removeItem('candidate_user');
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur de connexion. Vérifiez vos identifiants.');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: '#f1f5f9', fontFamily: 'system-ui, sans-serif' }}>

      {/* ── Panneau gauche bleu nuit ── */}
      <div style={{
        width: '42%', background: '#1e3a5f',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        padding: '48px 40px', flexShrink: 0,
      }}>
        <img src="/logo.png" alt="RecruitIA" style={{ height: '80px', objectFit: 'contain', marginBottom: '28px' }} />
        <h1 style={{ fontSize: '26px', fontWeight: 700, color: 'white', textAlign: 'center', marginBottom: '12px', lineHeight: 1.3 }}>
          Bienvenue sur RecruitIA
        </h1>
        <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.65)', textAlign: 'center', lineHeight: 1.7, maxWidth: '300px' }}>
          Plateforme de recrutement intelligente — analysez les CVs, scorez les candidats et planifiez vos entretiens.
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
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 32px' }}>
        <div style={{ width: '100%', maxWidth: '400px' }}>

          <h2 style={{ fontSize: '22px', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>Connexion</h2>
          <p style={{ fontSize: '13px', color: '#94a3b8', marginBottom: '28px' }}>Accédez à votre espace recruteur</p>

          {error && (
            <div style={{ background: '#fef2f2', borderLeft: '3px solid #ef4444', color: '#b91c1c', fontSize: '13px', padding: '12px 14px', borderRadius: '10px', marginBottom: '20px' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="recruteur@entreprise.com"
                style={{ width: '100%', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '11px 14px', fontSize: '14px', outline: 'none', boxSizing: 'border-box', background: 'white' }}
              />
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Mot de passe</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                style={{ width: '100%', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '11px 14px', fontSize: '14px', outline: 'none', boxSizing: 'border-box', background: 'white' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#64748b', cursor: 'pointer' }}>
                
              </label>
              <button type="button" onClick={() => setShowForgot(true)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', color: '#1d4ed8', fontWeight: 500 }}>
                Mot de passe oublié ?
              </button>
            </div>

            <button type="submit" disabled={loading} style={{
              width: '100%', background: '#1e3a5f', color: 'white', border: 'none',
              borderRadius: '10px', padding: '13px', fontSize: '14px', fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1,
            }}>
              {loading ? 'Connexion...' : 'Se connecter'}
            </button>
          </form>

          <div style={{ borderTop: '1px solid #e2e8f0', marginTop: '24px', paddingTop: '20px', textAlign: 'center', fontSize: '13px', color: '#64748b' }}>
            Pas encore de compte ?{' '}
            <Link to="/register" style={{ color: '#1e3a5f', fontWeight: 600, textDecoration: 'none' }}>Créer un compte</Link>
          </div>

          <p style={{ textAlign: 'center', fontSize: '11px', color: '#94a3b8', marginTop: '20px' }}>
            Sécurisé par JWT · RGPD conforme
          </p>
        </div>
      </div>

      {showForgot && <ForgotPasswordModal onClose={() => setShowForgot(false)} />}
    </div>
  );
}