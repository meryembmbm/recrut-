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
      setResendTimer(prev => {
        if (prev <= 1) { clearInterval(interval); return 0; }
        return prev - 1;
      });
    }, 1000);
  };

  const handleSendCode = async () => {
    if (!email.trim()) { setError('Veuillez saisir votre email.'); return; }
    setLoading(true); setError('');
    try {
      await authAPI.forgotPassword(email);
      setStep(2);
      startResendTimer();
    } catch (err) {
      setError(err.response?.data?.detail || "Erreur lors de l'envoi.");
    } finally { setLoading(false); }
  };

  const handleReset = async () => {
    if (otpCode.length !== 6) { setError('Veuillez saisir le code à 6 chiffres.'); return; }
    if (newPassword.length < 8) { setError('Le mot de passe doit contenir au moins 8 caractères.'); return; }
    if (newPassword !== confirmPassword) { setError('Les mots de passe ne correspondent pas.'); return; }
    setLoading(true); setError('');
    try {
      await authAPI.resetPassword(email, otpCode, newPassword);
      setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.detail || 'Code invalide ou expiré.');
    } finally { setLoading(false); }
  };

  const handleResend = async () => {
    if (resendTimer > 0) return;
    setLoading(true);
    try {
      await authAPI.forgotPassword(email);
      setOtpCode('');
      startResendTimer();
    } catch { setError('Erreur lors du renvoi.'); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            {step === 2 && !success && (
              <button onClick={() => { setStep(1); setOtpCode(''); setError(''); }}
                className="text-gray-400 hover:text-gray-600 mr-1">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 12H5M12 19l-7-7 7-7"/>
                </svg>
              </button>
            )}
            <h3 className="text-base font-semibold text-gray-900">
              {success ? '✓ Mot de passe modifié' : 'Mot de passe oublié'}
            </h3>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        {error && (
          <div className="bg-red-50 border-l-4 border-red-400 text-red-700 text-xs px-3 py-2 rounded mb-4">{error}</div>
        )}
        {success && (
          <div className="text-center py-4">
            <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            </div>
            <p className="text-sm font-semibold text-gray-900 mb-1">Mot de passe réinitialisé !</p>
            <p className="text-xs text-gray-500 mb-5">Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.</p>
            <button onClick={onClose} className="w-full px-4 py-2.5 text-sm text-white rounded-xl font-medium"
              style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #1d4ed8 100%)' }}>
              Se connecter
            </button>
          </div>
        )}
        {!success && step === 1 && (
          <>
            <p className="text-sm text-gray-500 mb-4">Saisissez votre email pour recevoir un code de réinitialisation.</p>
            <input type="email" value={email} onChange={e => { setEmail(e.target.value); setError(''); }}
              placeholder="vous@email.com"
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 mb-4"/>
            <div className="flex gap-3">
              <button onClick={onClose} className="flex-1 px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl transition">Annuler</button>
              <button onClick={handleSendCode} disabled={loading || !email.trim()}
                className="flex-1 px-4 py-2 text-sm text-white rounded-xl transition font-medium disabled:opacity-60"
                style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #1d4ed8 100%)' }}>
                {loading ? 'Envoi...' : 'Envoyer le code'}
              </button>
            </div>
          </>
        )}
        {!success && step === 2 && (
          <>
            <div className="bg-blue-50 rounded-xl px-3 py-2 mb-4 text-center">
              <p className="text-xs text-blue-600">Code envoyé à <strong>{email}</strong></p>
            </div>
            <div className="mb-4">
              <label className="block text-xs font-medium text-gray-600 mb-2 uppercase tracking-wide">Code reçu par email</label>
              <input type="text" value={otpCode}
                onChange={e => { setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6)); setError(''); }}
                placeholder="000000" maxLength={6}
                className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-2xl font-bold text-center tracking-[0.5em] text-blue-700 focus:outline-none focus:border-blue-500"/>
              <div className="flex justify-between items-center mt-1">
                <p className="text-xs text-gray-400">⏱ Valable 10 minutes</p>
                <button type="button" onClick={handleResend} disabled={resendTimer > 0}
                  className={`text-xs ${resendTimer > 0 ? 'text-gray-400' : 'text-blue-600 hover:underline'}`}>
                  {resendTimer > 0 ? `Renvoyer dans ${resendTimer}s` : 'Renvoyer'}
                </button>
              </div>
            </div>
            <div className="mb-3">
              <label className="block text-xs font-medium text-gray-600 mb-2">Nouveau mot de passe</label>
              <input type="password" value={newPassword} onChange={e => { setNewPassword(e.target.value); setError(''); }}
                placeholder="•••••••• (min. 8 caractères)"
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
            </div>
            <div className="mb-5">
              <label className="block text-xs font-medium text-gray-600 mb-2">Confirmer le mot de passe</label>
              <input type="password" value={confirmPassword} onChange={e => { setConfirmPassword(e.target.value); setError(''); }}
                placeholder="••••••••"
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
              {confirmPassword && newPassword === confirmPassword && (
                <p className="text-xs text-green-600 mt-1">✓ Mots de passe identiques</p>
              )}
            </div>
            <button onClick={handleReset} disabled={loading || otpCode.length !== 6 || !newPassword || !confirmPassword}
              className="w-full px-4 py-2.5 text-sm text-white rounded-xl font-medium disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #1d4ed8 100%)' }}>
              {loading ? 'Réinitialisation...' : 'Réinitialiser le mot de passe'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function CandidateLogin() {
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
      if (data.role !== 'candidate') {
        setError('Ce compte est un compte recruteur. Utilisez la page de connexion recruteur.');
        setLoading(false); return;
      }
      localStorage.setItem('candidate_token', data.access_token);
      const { data: user } = await authAPI.meWithToken(data.access_token);
      localStorage.setItem('candidate_user', JSON.stringify(user));
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      navigate('/candidate/offers');
    } catch (err) {
      setError(err.response?.data?.detail || 'Email ou mot de passe incorrect.');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex" style={{ fontFamily: "'Georgia', serif" }}>

      {/* ── Panneau gauche ── */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12"
        style={{ background: 'linear-gradient(145deg, #0a1628 0%, #0f2847 45%, #1a3a5c 100%)' }}>
        <div>
          <img src="/logo.png" alt="RecruitIA" style={{
            height: '52px', width: '52px', objectFit: 'cover',
            borderRadius: '14px', display: 'block',
          }}/>
        </div>
        <div>
          <div style={{ width: '48px', height: '3px', background: '#60a5fa', borderRadius: '2px', marginBottom: '28px' }}/>
          <h2 style={{ fontSize: '2.6rem', fontWeight: 700, color: '#ffffff', lineHeight: 1.2, marginBottom: '20px', letterSpacing: '-0.02em' }}>
            Votre carrière<br/>commence ici.
          </h2>
          <p style={{ color: '#93c5fd', fontSize: '0.95rem', lineHeight: 1.7, maxWidth: '340px', marginBottom: '48px' }}>
            Accédez aux meilleures opportunités, soumettez votre candidature et suivez l'avancement de votre dossier en temps réel.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {['Matching intelligent par IA', 'Suivi en temps réel de vos candidatures', 'Feedback personnalisé après entretien'].map(text => (
              <div key={text} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ color: '#60a5fa', fontSize: '10px' }}>✦</span>
                <span style={{ color: '#bfdbfe', fontSize: '0.85rem' }}>{text}</span>
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '28px' }}>
          {[['++', 'Offres actives'], ['++', 'Entreprises'], ['++', 'Satisfaction']].map(([n, l], i) => (
            <div key={l} style={{ flex: 1, paddingRight: i < 2 ? '24px' : '0', borderRight: i < 2 ? '1px solid rgba(255,255,255,0.1)' : 'none', marginRight: i < 2 ? '24px' : '0' }}>
              <p style={{ fontSize: '1.6rem', fontWeight: 700, color: '#ffffff', margin: 0, letterSpacing: '-0.02em' }}>{n}</p>
              <p style={{ fontSize: '0.75rem', color: '#93c5fd', margin: '4px 0 0' }}>{l}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Panneau droit ── */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 32px', background: '#f8fafc' }}>
        <div style={{ width: '100%', maxWidth: '400px' }}>
          <div style={{ marginBottom: '36px' }}>
            <span style={{ fontSize: '11px', fontWeight: 600, color: '#1e40af', textTransform: 'uppercase', letterSpacing: '0.1em', background: '#eff6ff', padding: '5px 14px', borderRadius: '999px', border: '1px solid #bfdbfe' }}>
              Espace Candidat
            </span>
            <h1 style={{ fontSize: '2rem', fontWeight: 700, color: '#0f172a', margin: '20px 0 8px', letterSpacing: '-0.025em' }}>Connexion</h1>
            <p style={{ color: '#64748b', fontSize: '0.9rem', margin: 0 }}>Accédez à votre espace personnel candidat</p>
          </div>

          {error && (
            <div style={{ background: '#fef2f2', borderLeft: '3px solid #f87171', color: '#b91c1c', fontSize: '0.85rem', padding: '12px 16px', borderRadius: '0 8px 8px 0', marginBottom: '24px' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="vous@email.com"
                style={{ width: '100%', border: '1.5px solid #e2e8f0', background: '#ffffff', borderRadius: '10px', padding: '12px 16px', fontSize: '0.9rem', color: '#0f172a', outline: 'none', boxSizing: 'border-box' }}
                onFocus={e => e.target.style.borderColor = '#3b82f6'}
                onBlur={e => e.target.style.borderColor = '#e2e8f0'}/>
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <label style={{ fontSize: '11px', fontWeight: 600, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Mot de passe</label>
                <button type="button" onClick={() => setShowForgot(true)}
                  style={{ fontSize: '12px', color: '#3b82f6', background: 'none', border: 'none', cursor: 'pointer' }}>
                  Mot de passe oublié ?
                </button>
              </div>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••"
                style={{ width: '100%', border: '1.5px solid #e2e8f0', background: '#ffffff', borderRadius: '10px', padding: '12px 16px', fontSize: '0.9rem', color: '#0f172a', outline: 'none', boxSizing: 'border-box' }}
                onFocus={e => e.target.style.borderColor = '#3b82f6'}
                onBlur={e => e.target.style.borderColor = '#e2e8f0'}/>
            </div>
            <button type="submit" disabled={loading}
              style={{ width: '100%', padding: '13px', borderRadius: '10px', border: 'none', fontSize: '0.9rem', fontWeight: 600, color: '#ffffff', background: loading ? '#94a3b8' : 'linear-gradient(135deg, #1e3a5f 0%, #1d4ed8 100%)', cursor: loading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
              {loading ? 'Connexion...' : (<><span>Se connecter</span><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg></>)}
            </button>
          </form>

          <div style={{ marginTop: '28px', paddingTop: '24px', borderTop: '1px solid #e2e8f0', textAlign: 'center' }}>
            <p style={{ fontSize: '0.875rem', color: '#64748b', margin: 0 }}>
              Pas encore de compte ?{' '}
              <Link to="/candidate/register" style={{ color: '#1d4ed8', fontWeight: 600, textDecoration: 'none' }}>S'inscrire</Link>
            </p>
          </div>
        </div>
      </div>

      {showForgot && <ForgotPasswordModal onClose={() => setShowForgot(false)} />}
    </div>
  );
}