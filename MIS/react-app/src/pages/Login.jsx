import React, { useState, useEffect, useRef, Fragment } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { AuthAPI } from '../services/api';

function PasswordToggle({ visible, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      title={visible ? 'Hide password' : 'View password'}
      aria-label={visible ? 'Hide password' : 'View password'}
      tabIndex={-1}
      style={{
        position: 'absolute',
        right: '10px',
        top: '50%',
        transform: 'translateY(-50%)',
        background: 'transparent',
        border: 'none',
        cursor: 'pointer',
        color: visible ? '#fbbf24' : '#a89a95',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '4px',
        transition: 'color 0.15s ease',
      }}
    >
      {visible ? (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
          <line x1="1" y1="1" x2="23" y2="23"></line>
        </svg>
      ) : (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
          <circle cx="12" cy="12" r="3"></circle>
        </svg>
      )}
    </button>
  );
}

export default function Login() {
  const { login, showToast } = useApp();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('login'); // 'login' | 'register' | 'forgot'

  // Login form state
  const [email, setEmail] = useState('admin@mis.com');
  const [password, setPassword] = useState('Admin@123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Sub Admin Registration form state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regDept, setRegDept] = useState('');
  const [isCustomDept, setIsCustomDept] = useState(false);
  const [customDept, setCustomDept] = useState('');
  const [regDesignation, setRegDesignation] = useState('Head of Department (HOD)');
  const [isCustomRole, setIsCustomRole] = useState(false);
  const [customRole, setCustomRole] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);
  const [regSubmitting, setRegSubmitting] = useState(false);
  const [regSuccessMsg, setRegSuccessMsg] = useState('');
  const [regErrorMsg, setRegErrorMsg] = useState('');

  // Dynamic Konark Chakra sizing to cover whole card
  const loginCardRef = useRef(null);
  const [chakraSize, setChakraSize] = useState(720);

  useEffect(() => {
    if (!loginCardRef.current) return;
    const updateChakraSize = () => {
      if (loginCardRef.current) {
        const height = loginCardRef.current.offsetHeight;
        setChakraSize(Math.max(Math.round(height * 1.35), 650));
      }
    };

    updateChakraSize();
    const ro = new ResizeObserver(() => {
      updateChakraSize();
    });
    ro.observe(loginCardRef.current);

    return () => ro.disconnect();
  }, [activeTab]);

  // Twilio Verify Forgot Password State
  const [forgotStep, setForgotStep] = useState(1); // 1: Identifier -> 2: OTP -> 3: New Password -> 4: Done
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotChannel, setForgotChannel] = useState('sms'); // 'sms' | 'whatsapp'
  const [forgotMaskedPhone, setForgotMaskedPhone] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [devOtp, setDevOtp] = useState(''); // Holds free testing OTP from non-production / simulation
  const [forgotResetToken, setForgotResetToken] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [showForgotNewPassword, setShowForgotNewPassword] = useState(false);
  const [showForgotConfirmPassword, setShowForgotConfirmPassword] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [forgotCooldown, setForgotCooldown] = useState(0);

  // Helper for Institutional Strong Password Evaluation
  const checkPasswordStrength = (pwd = '') => {
    const criteria = {
      length: pwd.length >= 8,
      upper: /[A-Z]/.test(pwd),
      lower: /[a-z]/.test(pwd),
      number: /\d/.test(pwd),
      special: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pwd),
    };
    const passedCount = Object.values(criteria).filter(Boolean).length;
    let label = 'Weak';
    let color = '#ef4444';
    if (passedCount >= 5) {
      label = 'Strong';
      color = '#10b981';
    } else if (passedCount >= 4) {
      label = 'Good';
      color = '#3b82f6';
    } else if (passedCount >= 3) {
      label = 'Fair';
      color = '#f59e0b';
    }
    return { criteria, passedCount, label, color, isAllValid: passedCount === 5 };
  };

  // Resend cooldown timer
  useEffect(() => {
    if (forgotCooldown <= 0) return;
    const timer = setInterval(() => {
      setForgotCooldown(c => Math.max(0, c - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [forgotCooldown]);

  const handleRequestOtp = async (e) => {
    if (e) e.preventDefault();
    if (!forgotIdentifier.trim()) {
      setForgotError('Please enter your institutional email or registered mobile number.');
      return;
    }
    setForgotLoading(true);
    setForgotError('');
    try {
      const res = await AuthAPI.requestPasswordResetOtp(forgotIdentifier.trim(), forgotChannel);
      setForgotMaskedPhone(res.maskedPhone || 'registered contact');
      if (res.channel) setForgotChannel(res.channel);
      if (res._devOtp) {
        setDevOtp(res._devOtp);
      }
      setForgotStep(2);
      setForgotCooldown(60);
      showToast(res.message || 'OTP dispatched to registered contact', '✓', 'success');
    } catch (err) {
      setForgotError(err.message || 'Failed to dispatch verification OTP.');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!forgotOtp.trim()) {
      setForgotError('Please enter the 6-digit verification code.');
      return;
    }
    setForgotLoading(true);
    setForgotError('');
    try {
      const res = await AuthAPI.verifyPasswordResetOtp(forgotIdentifier.trim(), forgotOtp.trim());
      setForgotResetToken(res.resetToken);
      setForgotStep(3);
      showToast('Mobile number verified successfully', '✓', 'success');
    } catch (err) {
      setForgotError(err.message || 'Invalid or expired verification code.');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (forgotNewPassword !== forgotConfirmPassword) {
      setForgotError('Passwords do not match.');
      return;
    }
    const strength = checkPasswordStrength(forgotNewPassword);
    if (!strength.isAllValid) {
      setForgotError('Password does not satisfy all institutional strong password requirements.');
      return;
    }
    setForgotLoading(true);
    setForgotError('');
    try {
      await AuthAPI.resetPassword(forgotResetToken, forgotNewPassword);
      setForgotStep(4);
      showToast('Password updated! You can now log in.', '✓', 'success');
    } catch (err) {
      setForgotError(err.message || 'Failed to update password.');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');

    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setErrorMsg(err.message || 'Invalid administrative credentials');
      showToast(err.message || 'Authentication failed', '!', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setRegErrorMsg('');
    setRegSuccessMsg('');

    if (regPassword !== regConfirmPassword) {
      setRegErrorMsg('Passwords do not match.');
      return;
    }

    const strength = checkPasswordStrength(regPassword);
    if (!strength.isAllValid) {
      setRegErrorMsg('Password must be at least 8 characters and include uppercase, lowercase, number, and special character.');
      return;
    }

    const finalRole = isCustomRole ? customRole.trim() : regDesignation;
    if (isCustomRole && !finalRole) {
      setRegErrorMsg('Please type your department role / designation.');
      return;
    }

    const finalDept = isCustomDept ? customDept.trim() : regDept.trim();

    if (!finalDept) {
      setRegErrorMsg('Please select or type your department.');
      return;
    }

    setRegSubmitting(true);

    try {
      const fullNameWithDesignation = finalRole
        ? `${regName.trim()} (${finalRole})`
        : regName.trim();

      const res = await AuthAPI.registerSubAdmin({
        name: fullNameWithDesignation,
        email: regEmail,
        department: finalDept,
        password: regPassword,
        phone: regPhone.trim() || undefined,
      });

      setRegSuccessMsg(
        res.message ||
          'Sub Admin registration submitted. Your account is currently in Pending status and must be authorized by the Main Admin before login.'
      );
      showToast('Registration submitted for Main Admin authorization', '✓', 'success');
      setRegName('');
      setRegEmail('');
      setRegPhone('');
      setRegDept('');
      setIsCustomDept(false);
      setCustomDept('');
      setRegDesignation('Head of Department (HOD)');
      setIsCustomRole(false);
      setCustomRole('');
      setRegPassword('');
      setRegConfirmPassword('');
    } catch (err) {
      setRegErrorMsg(err.message || 'Failed to submit registration.');
    } finally {
      setRegSubmitting(false);
    }
  };

  return (
    <div
      id="login-wrapper"
      style={{
        position: 'relative',
        background: 'radial-gradient(circle at 80% 20%, rgba(135, 55, 49, 0.25), transparent 45%), radial-gradient(circle at 15% 85%, rgba(200, 150, 62, 0.2), transparent 40%), #140f0e',
        overflowY: 'auto',
        overflowX: 'hidden',
        minHeight: '100vh',
        padding: '16px 12px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxSizing: 'border-box',
      }}
    >
      <style>{`
        @keyframes rotateKonarkChakra {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>

      {/* Digital Circuit Vector Background Layer with Translucent Opacity */}
      <div
        className="login-circuit-bg"
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundImage: "url('/digital-circuit.svg')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          opacity: 0.22,
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      <div
        ref={loginCardRef}
        className="login-card"
        style={{
          position: 'relative',
          zIndex: 1,
          overflow: 'hidden',
          border: '2px solid #873731',
          background: 'rgba(28, 20, 19, 0.96)',
          width: activeTab === 'register' ? '480px' : '440px',
          maxWidth: '96vw',
          maxHeight: '94vh',
          overflowY: 'auto',
          overflowX: 'hidden',
          padding: activeTab === 'register' ? '18px 24px 16px' : '30px 32px 24px',
          borderRadius: '16px',
          boxShadow: '0 12px 36px rgba(0, 0, 0, 0.6), 0 0 24px rgba(135, 55, 49, 0.35)',
          margin: 'auto',
        }}
      >
        {/* Dynamic Rotating Konark Chakra Watermark - Half-aligned on vertical right side, dynamically sized to cover whole card */}
        <div
          className="login-chakra-watermark-container"
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: '50%',
            right: 0,
            transform: 'translate(50%, -50%)',
            width: `${chakraSize}px`,
            height: `${chakraSize}px`,
            pointerEvents: 'none',
            zIndex: 0,
            userSelect: 'none',
            transition: 'width 0.35s ease, height 0.35s ease',
          }}
        >
          <div
            style={{
              width: '100%',
              height: '100%',
              backgroundImage: "url('/konark-chakra.png')",
              backgroundSize: 'contain',
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'center',
              opacity: 0.11,
              animation: 'rotateKonarkChakra 90s linear infinite',
              filter: 'drop-shadow(0 0 16px rgba(200, 150, 62, 0.16))',
            }}
          />
        </div>

        <div style={{ position: 'relative', zIndex: 1 }}>
          <div className="login-brand" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: activeTab === 'register' ? '10px' : '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <img
                src="/BPUT-logo.png"
                alt="BPUT Official Seal"
                style={{ width: '46px', height: '46px', objectFit: 'contain' }}
              />
              <div className="brand-text">
                <h1 style={{ fontFamily: 'var(--font-heritage), Cinzel, serif', fontSize: '18px', color: '#fff', letterSpacing: '0.02em', margin: 0 }}>
                  BPUT CUPGS
                </h1>
                <p style={{ fontSize: '11px', color: '#f7e6d2', margin: '2px 0 0 0' }}>
                  Training &amp; Placement Cell · Raurkela
                </p>
              </div>
            </div>
          </div>

        {/* TAB 1: LOGIN FORM */}
        {activeTab === 'login' && (
          <>
            <div className="login-title" style={{ color: '#fbbf24', fontFamily: 'var(--font-heritage), Cinzel, serif', fontSize: '18px', marginBottom: '4px' }}>
              Administrative Sign In
            </div>
            <div className="login-desc" style={{ color: '#d5c4be', fontSize: '12px', marginBottom: '16px' }}>
              Enter official institutional credentials to access candidate rosters, analytics, and corporate drives.
            </div>

            {errorMsg && (
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid #ef4444',
                  color: '#fca5a5',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  marginBottom: '16px',
                  lineHeight: 1.5,
                }}
              >
                {errorMsg}
              </div>
            )}

            <form id="login-form" onSubmit={handleLoginSubmit}>
              <div className="input-group" style={{ marginBottom: '14px' }}>
                <label htmlFor="login-email" style={{ color: '#f7e6d2', fontSize: '11.5px', fontWeight: 700 }}>
                  Official Institutional Email
                </label>
                <input
                  type="email"
                  id="login-email"
                  required
                  placeholder="admin@mis.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  style={{ background: '#251b19', color: '#fff', border: '1px solid #873731' }}
                />
              </div>

              <div className="input-group" style={{ marginBottom: '14px' }}>
                <label htmlFor="login-password" style={{ color: '#f7e6d2', fontSize: '11.5px', fontWeight: 700 }}>
                  Password
                </label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="login-password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    style={{ background: '#251b19', color: '#fff', border: '1px solid #873731', paddingRight: '38px', width: '100%' }}
                  />
                  <PasswordToggle visible={showPassword} onToggle={() => setShowPassword(v => !v)} />
                </div>
              </div>

              <div className="login-aux" style={{ marginBottom: '18px' }}>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: 'pointer',
                    color: '#d5c4be',
                    fontSize: '12px',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={e => setRememberMe(e.target.checked)}
                    style={{ accentColor: 'var(--primary)' }}
                  />
                  Keep active session
                </label>
                <a
                  href="#"
                  style={{ color: '#fbbf24', fontSize: '12px' }}
                  onClick={e => {
                    e.preventDefault();
                    setForgotIdentifier(email);
                    setForgotStep(1);
                    setForgotError('');
                    setActiveTab('forgot');
                  }}
                >
                  Forgot password?
                </a>
              </div>

              <button
                type="submit"
                className="btn-login"
                id="login-btn"
                disabled={submitting}
                style={{
                  background: 'linear-gradient(135deg, #873731 0%, #a8463e 100%)',
                  border: '1px solid #c8963e',
                  boxShadow: '0 4px 14px rgba(135, 55, 49, 0.4)',
                }}
              >
                <span>{submitting ? 'Authenticating...' : 'Login'}</span>
              </button>
            </form>
          </>
        )}

        {/* TAB 2: SUB ADMIN REGISTRATION FORM */}
        {activeTab === 'register' && (
          <>
            <div className="login-title" style={{ color: '#fbbf24', fontFamily: 'var(--font-heritage), Cinzel, serif', fontSize: '17px', marginBottom: '2px' }}>
              Sub Admin Registration
            </div>
            <div className="login-desc" style={{ color: '#d5c4be', fontSize: '11.5px', marginBottom: '10px' }}>
              Submit departmental faculty authorization request for CUPGS portal access.
            </div>

            {regSuccessMsg && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'rgba(16, 185, 129, 0.15)',
                  border: '1px solid #10b981',
                  color: '#6ee7b7',
                  fontSize: '11.5px',
                  lineHeight: 1.45,
                  marginBottom: '10px',
                }}
              >
                {regSuccessMsg}
              </div>
            )}

            {regErrorMsg && (
              <div
                style={{
                  padding: '8px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid #ef4444',
                  color: '#fca5a5',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  marginBottom: '10px',
                }}
              >
                {regErrorMsg}
              </div>
            )}

            <form onSubmit={handleRegisterSubmit}>
              <div className="input-group" style={{ marginBottom: '8px' }}>
                <label style={{ color: '#f7e6d2', fontSize: '11px', fontWeight: 700, marginBottom: '2px' }}>
                  Full Officer Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. A. K. Nayak / Prof. S. Mohapatra"
                  value={regName}
                  onChange={e => setRegName(e.target.value)}
                  style={{ background: '#251b19', color: '#fff', border: '1px solid #873731', padding: '7px 10px', fontSize: '12px' }}
                />
              </div>

              <div className="input-group" style={{ marginBottom: '8px' }}>
                <label style={{ color: '#f7e6d2', fontSize: '11px', fontWeight: 700, marginBottom: '2px' }}>
                  Department Role / Designation *
                </label>
                {!isCustomRole ? (
                  <select
                    value={regDesignation}
                    onChange={e => {
                      if (e.target.value === 'Others') {
                        setIsCustomRole(true);
                        setCustomRole('');
                      } else {
                        setRegDesignation(e.target.value);
                      }
                    }}
                    style={{ background: '#251b19', color: '#fff', border: '1px solid #873731', padding: '7px 10px', borderRadius: '4px', width: '100%', fontSize: '12px' }}
                  >
                    <option value="Head of Department (HOD)">Head of Department (HOD)</option>
                    <option value="Faculty Placement Coordinator">Faculty Placement Coordinator</option>
                    <option value="Associate Professor / Faculty">Associate Professor / Faculty</option>
                    <option value="Department Officer">Department Officer</option>
                    <option value="Others">Others</option>
                  </select>
                ) : (
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <input
                      type="text"
                      required
                      autoFocus
                      placeholder="Type your role / designation..."
                      value={customRole}
                      onChange={e => setCustomRole(e.target.value)}
                      style={{ background: '#251b19', color: '#fff', border: '1px solid #c8963e', padding: '7px 10px', paddingRight: '56px', borderRadius: '4px', width: '100%', fontSize: '12px' }}
                    />
                    <button
                      type="button"
                      title="Back to dropdown options"
                      onClick={() => {
                        setIsCustomRole(false);
                        setCustomRole('');
                        setRegDesignation('Head of Department (HOD)');
                      }}
                      style={{
                        position: 'absolute',
                        right: '6px',
                        background: 'rgba(200, 150, 62, 0.2)',
                        border: '1px solid rgba(200, 150, 62, 0.5)',
                        borderRadius: '3px',
                        color: '#fbbf24',
                        fontSize: '10px',
                        fontWeight: 600,
                        padding: '2px 6px',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px',
                      }}
                    >
                      ✕ List
                    </button>
                  </div>
                )}
              </div>

              <div className="input-group" style={{ marginBottom: '8px' }}>
                <label style={{ color: '#f7e6d2', fontSize: '11px', fontWeight: 700, marginBottom: '2px' }}>
                  Official Email Address *
                </label>
                <input
                  type="email"
                  required
                  placeholder="nayak@bput.ac.in or officer@college.edu"
                  value={regEmail}
                  onChange={e => setRegEmail(e.target.value)}
                  style={{ background: '#251b19', color: '#fff', border: '1px solid #873731', padding: '7px 10px', fontSize: '12px' }}
                />
              </div>

              <div className="input-group" style={{ marginBottom: '8px' }}>
                <label style={{ color: '#f7e6d2', fontSize: '11px', fontWeight: 700, marginBottom: '2px' }}>
                  Official Mobile Number (for OTP &amp; 2FA Recovery)
                </label>
                <input
                  type="tel"
                  placeholder="e.g. 9876543210 or +91 98765 43210"
                  value={regPhone}
                  onChange={e => setRegPhone(e.target.value)}
                  style={{ background: '#251b19', color: '#fff', border: '1px solid #873731', padding: '7px 10px', fontSize: '12px' }}
                />
              </div>

              {/* CUPGS Constituent Department */}
              <div className="input-group" style={{ marginBottom: '8px' }}>
                <label style={{ color: '#f7e6d2', fontSize: '11px', fontWeight: 700, marginBottom: '2px' }}>
                  CUPGS Constituent Department *
                </label>
                {!isCustomDept ? (
                  <select
                    required
                    value={regDept}
                    onChange={e => {
                      if (e.target.value === 'Others') {
                        setIsCustomDept(true);
                        setCustomDept('');
                      } else {
                        setRegDept(e.target.value);
                      }
                    }}
                    style={{ background: '#251b19', color: '#fff', border: '1px solid #873731', padding: '7px 10px', borderRadius: '4px', width: '100%', fontSize: '12px' }}
                  >
                    <option value="" disabled>-- Select CUPGS Branch / Department --</option>
                    <option value="Dept. of Computer Science & Engineering">Dept. of Computer Science &amp; Engineering (CSE)</option>
                    <option value="Dept. of Electronics & Communication Engineering">Dept. of Electronics &amp; Communication Engineering (ECE)</option>
                    <option value="Dept. of Electrical Engineering">Dept. of Electrical Engineering (EE)</option>
                    <option value="Dept. of Mechanical Engineering">Dept. of Mechanical Engineering (ME)</option>
                    <option value="Dept. of Civil Engineering">Dept. of Civil Engineering (CE)</option>
                    <option value="Others">Others</option>
                  </select>
                ) : (
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <input
                      type="text"
                      required
                      autoFocus
                      placeholder="Type department name..."
                      value={customDept}
                      onChange={e => setCustomDept(e.target.value)}
                      style={{ background: '#251b19', color: '#fff', border: '1px solid #c8963e', padding: '7px 10px', paddingRight: '56px', borderRadius: '4px', width: '100%', fontSize: '12px' }}
                    />
                    <button
                      type="button"
                      title="Back to dropdown options"
                      onClick={() => {
                        setIsCustomDept(false);
                        setCustomDept('');
                        setRegDept('');
                      }}
                      style={{
                        position: 'absolute',
                        right: '6px',
                        background: 'rgba(200, 150, 62, 0.2)',
                        border: '1px solid rgba(200, 150, 62, 0.5)',
                        borderRadius: '3px',
                        color: '#fbbf24',
                        fontSize: '10px',
                        fontWeight: 600,
                        padding: '2px 6px',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px',
                      }}
                    >
                      ✕ List
                    </button>
                  </div>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '8px' }}>
                <div className="input-group">
                  <label style={{ color: '#f7e6d2', fontSize: '11px', fontWeight: 700, marginBottom: '2px' }}>
                    Password *
                  </label>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <input
                      type={showRegPassword ? 'text' : 'password'}
                      required
                      placeholder="••••••••"
                      value={regPassword}
                      onChange={e => setRegPassword(e.target.value)}
                      style={{ background: '#251b19', color: '#fff', border: '1px solid #873731', padding: '7px 10px', paddingRight: '36px', width: '100%', fontSize: '12px' }}
                    />
                    <PasswordToggle visible={showRegPassword} onToggle={() => setShowRegPassword(v => !v)} />
                  </div>
                </div>

                <div className="input-group">
                  <label style={{ color: '#f7e6d2', fontSize: '11px', fontWeight: 700, marginBottom: '2px' }}>
                    Confirm Password *
                  </label>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <input
                      type={showRegConfirmPassword ? 'text' : 'password'}
                      required
                      placeholder="••••••••"
                      value={regConfirmPassword}
                      onChange={e => setRegConfirmPassword(e.target.value)}
                      style={{ background: '#251b19', color: '#fff', border: '1px solid #873731', padding: '7px 10px', paddingRight: '36px', width: '100%', fontSize: '12px' }}
                    />
                    <PasswordToggle visible={showRegConfirmPassword} onToggle={() => setShowRegConfirmPassword(v => !v)} />
                  </div>
                </div>
              </div>

              {/* Real-time Sub Admin Password Strength Check - only shown when password is typed */}
              {Boolean(regPassword) && (() => {
                const regStrength = checkPasswordStrength(regPassword);
                return (
                  <div style={{ marginBottom: '10px', padding: '6px 10px', background: 'rgba(0, 0, 0, 0.25)', borderRadius: '6px', border: '1px solid rgba(135, 55, 49, 0.35)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3px' }}>
                      <span style={{ fontSize: '10.5px', color: '#a89a95' }}>Password Strength:</span>
                      <span style={{ fontSize: '10.5px', fontWeight: 700, color: regStrength.color }}>
                        {regStrength.label}
                      </span>
                    </div>
                    <div style={{ height: '3px', width: '100%', background: '#3b2824', borderRadius: '2px', overflow: 'hidden' }}>
                      <div
                        style={{
                          height: '100%',
                          width: `${(regStrength.passedCount / 5) * 100}%`,
                          background: regStrength.color,
                          transition: 'all 0.3s ease',
                        }}
                      />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px 6px', marginTop: '4px', fontSize: '9.5px' }}>
                      <span style={{ color: regStrength.criteria.length ? '#10b981' : '#a89a95' }}>
                        {regStrength.criteria.length ? '✓' : '○'} 8+ Characters
                      </span>
                      <span style={{ color: regStrength.criteria.upper ? '#10b981' : '#a89a95' }}>
                        {regStrength.criteria.upper ? '✓' : '○'} Uppercase (A-Z)
                      </span>
                      <span style={{ color: regStrength.criteria.lower ? '#10b981' : '#a89a95' }}>
                        {regStrength.criteria.lower ? '✓' : '○'} Lowercase (a-z)
                      </span>
                      <span style={{ color: regStrength.criteria.number ? '#10b981' : '#a89a95' }}>
                        {regStrength.criteria.number ? '✓' : '○'} Number (0-9)
                      </span>
                      <span style={{ color: regStrength.criteria.special ? '#10b981' : '#a89a95', gridColumn: 'span 2' }}>
                        {regStrength.criteria.special ? '✓' : '○'} Special Symbol (!@#$%...)
                      </span>
                    </div>
                  </div>
                );
              })()}

              <button
                type="submit"
                className="btn-login"
                disabled={regSubmitting || !checkPasswordStrength(regPassword).isAllValid || regPassword !== regConfirmPassword}
                style={{
                  background: checkPasswordStrength(regPassword).isAllValid ? 'linear-gradient(135deg, #c8963e 0%, #873731 100%)' : '#4a3834',
                  border: checkPasswordStrength(regPassword).isAllValid ? '1px solid #fbbf24' : '1px solid #66504a',
                  boxShadow: checkPasswordStrength(regPassword).isAllValid ? '0 4px 14px rgba(200, 150, 62, 0.3)' : 'none',
                  cursor: checkPasswordStrength(regPassword).isAllValid ? 'pointer' : 'not-allowed',
                  padding: '9px 14px',
                  fontSize: '12.5px',
                  fontWeight: 800,
                }}
              >
                {regSubmitting ? 'Registering Officer...' : 'Complete Sub-Admin Registration'}
              </button>
            </form>
          </>
        )}

        {/* TAB 3: TWILIO VERIFY FORGOT PASSWORD RECOVERY */}
        {activeTab === 'forgot' && (
          <>
            {/* Top Navigation & Step Indicator */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('login');
                  setForgotError('');
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#fbbf24',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '4px 0',
                }}
              >
                ← Back to Sign In
              </button>
              {forgotStep <= 3 && (
                <span style={{ fontSize: '11px', color: '#a89a95', fontWeight: 600 }}>
                  Step {forgotStep} of 3
                </span>
              )}
            </div>

            <div className="login-title" style={{ color: '#fbbf24', fontFamily: 'var(--font-heritage), Cinzel, serif', fontSize: '18px', marginBottom: '4px' }}>
              Account Recovery &amp; Password Reset
            </div>
            <div className="login-desc" style={{ color: '#d5c4be', fontSize: '12px', marginBottom: '14px' }}>
              Verify official credentials via institutional OTP authorization
            </div>

            {/* Stepper Progress Bar (for Steps 1-3) */}
            {forgotStep <= 3 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                {[
                  { num: 1, label: 'Identity' },
                  { num: 2, label: 'OTP Code' },
                  { num: 3, label: 'New Password' },
                ].map((s, idx) => (
                  <Fragment key={s.num}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', opacity: forgotStep >= s.num ? 1 : 0.45 }}>
                      <div
                        style={{
                          width: '20px',
                          height: '20px',
                          borderRadius: '50%',
                          background: forgotStep > s.num ? '#10b981' : forgotStep === s.num ? 'linear-gradient(135deg, #873731 0%, #a8463e 100%)' : '#3b2824',
                          border: forgotStep === s.num ? '1px solid #fbbf24' : '1px solid rgba(255,255,255,0.15)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '10.5px',
                          fontWeight: 700,
                          color: '#fff',
                        }}
                      >
                        {forgotStep > s.num ? '✓' : s.num}
                      </div>
                      <span style={{ fontSize: '11px', fontWeight: forgotStep === s.num ? 700 : 500, color: forgotStep === s.num ? '#fbbf24' : '#d5c4be' }}>
                        {s.label}
                      </span>
                    </div>
                    {idx < 2 && (
                      <div style={{ flex: 1, height: '2px', background: forgotStep > s.num ? '#10b981' : 'rgba(255,255,255,0.12)' }} />
                    )}
                  </Fragment>
                ))}
              </div>
            )}

            {forgotError && (
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid #ef4444',
                  color: '#fca5a5',
                  fontSize: '12px',
                  fontWeight: 600,
                  marginBottom: '14px',
                  lineHeight: 1.4,
                }}
              >
                {forgotError}
              </div>
            )}

            {/* STEP 1: Enter email or phone & Select Channel */}
            {forgotStep === 1 && (
              <form onSubmit={handleRequestOtp}>
                <div className="input-group" style={{ marginBottom: '14px' }}>
                  <label style={{ color: '#f7e6d2', fontSize: '11.5px', fontWeight: 700 }}>
                    Official Email or Verified Mobile Number *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="admin@mis.com or 9876543210"
                    value={forgotIdentifier}
                    onChange={e => setForgotIdentifier(e.target.value)}
                    style={{ background: '#251b19', color: '#fff', border: '1px solid #873731' }}
                  />
                  <span style={{ fontSize: '11px', color: '#a89a95', marginTop: '4px' }}>
                    Enter the email or phone number registered with your CUPGS administrative account.
                  </span>
                </div>

                {/* Delivery Channel Selector */}
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ color: '#f7e6d2', fontSize: '11px', fontWeight: 700, marginBottom: '6px', display: 'block' }}>
                    Preferred Dispatch Channel
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => setForgotChannel('sms')}
                      style={{
                        padding: '8px 10px',
                        borderRadius: '4px',
                        background: forgotChannel === 'sms' ? 'rgba(135, 55, 49, 0.4)' : '#251b19',
                        border: forgotChannel === 'sms' ? '1px solid #c8963e' : '1px solid rgba(255,255,255,0.1)',
                        color: forgotChannel === 'sms' ? '#fbbf24' : '#d5c4be',
                        fontSize: '11.5px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                      }}
                    >
                      SMS Text Message
                    </button>
                    <button
                      type="button"
                      onClick={() => setForgotChannel('whatsapp')}
                      style={{
                        padding: '8px 10px',
                        borderRadius: '4px',
                        background: forgotChannel === 'whatsapp' ? 'rgba(16, 185, 129, 0.25)' : '#251b19',
                        border: forgotChannel === 'whatsapp' ? '1px solid #10b981' : '1px solid rgba(255,255,255,0.1)',
                        color: forgotChannel === 'whatsapp' ? '#6ee7b7' : '#d5c4be',
                        fontSize: '11.5px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                      }}
                    >
                      WhatsApp Message
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn-login"
                  disabled={forgotLoading}
                  style={{
                    background: 'linear-gradient(135deg, #c8963e 0%, #873731 100%)',
                    border: '1px solid #fbbf24',
                    boxShadow: '0 4px 14px rgba(200, 150, 62, 0.3)',
                  }}
                >
                  <span>{forgotLoading ? 'Dispatching OTP...' : 'Send Verification OTP'}</span>
                </button>
              </form>
            )}

            {/* STEP 2: Enter 6-digit OTP */}
            {forgotStep === 2 && (
              <form onSubmit={handleVerifyOtp}>
                <div style={{ background: 'rgba(200, 150, 62, 0.1)', border: '1px solid #c8963e', padding: '10px 14px', borderRadius: '4px', marginBottom: '14px', fontSize: '12px', color: '#f7e6d2' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Dispatched via <strong>{forgotChannel.toUpperCase()}</strong> to <strong>{forgotMaskedPhone}</strong>.</span>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotStep(1);
                        setForgotError('');
                      }}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#fbbf24',
                        textDecoration: 'underline',
                        fontSize: '11px',
                        cursor: 'pointer',
                        padding: 0,
                      }}
                    >
                      Change
                    </button>
                  </div>
                  <div style={{ fontSize: '11px', color: '#a89a95', marginTop: '4px' }}>
                    Valid for 10 minutes (Max 5 attempts allowed).
                  </div>
                </div>

                {devOtp && (
                  <div
                    onClick={() => setForgotOtp(devOtp)}
                    style={{
                      background: 'rgba(251, 191, 36, 0.15)',
                      border: '1px solid #fbbf24',
                      borderRadius: '6px',
                      padding: '8px 12px',
                      marginBottom: '14px',
                      fontSize: '12px',
                      color: '#fef08a',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      boxShadow: '0 2px 8px rgba(251, 191, 36, 0.2)',
                    }}
                    title="Free testing mode: click to automatically insert the generated OTP"
                  >
                    <span><strong>Dev Simulation Code:</strong> {devOtp}</span>
                    <span style={{ fontSize: '11px', textDecoration: 'underline', fontWeight: 800 }}>Auto-Fill Code &rarr;</span>
                  </div>
                )}

                <div className="input-group" style={{ marginBottom: '16px' }}>
                  <label style={{ color: '#f7e6d2', fontSize: '11.5px', fontWeight: 700 }}>
                    Enter 6-Digit OTP Code *
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    maxLength={6}
                    placeholder="123456"
                    value={forgotOtp}
                    onChange={e => setForgotOtp(e.target.value.replace(/\D/g, ''))}
                    style={{
                      background: '#251b19',
                      color: '#fbbf24',
                      border: '1px solid #873731',
                      fontSize: '20px',
                      letterSpacing: '5px',
                      textAlign: 'center',
                      fontWeight: 700,
                    }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
                  <button
                    type="submit"
                    className="btn-login"
                    disabled={forgotLoading || forgotOtp.length !== 6}
                    style={{
                      flex: 1,
                      background: 'linear-gradient(135deg, #873731 0%, #a8463e 100%)',
                      border: '1px solid #c8963e',
                    }}
                  >
                    <span>{forgotLoading ? 'Verifying...' : 'Verify Code'}</span>
                  </button>

                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={forgotCooldown > 0 || forgotLoading}
                    onClick={handleRequestOtp}
                    style={{
                      color: forgotCooldown > 0 ? '#888' : '#fbbf24',
                      borderColor: forgotCooldown > 0 ? '#444' : '#fbbf24',
                      fontSize: '11.5px',
                      padding: '0 12px',
                    }}
                  >
                    {forgotCooldown > 0 ? `Resend (${forgotCooldown}s)` : 'Resend'}
                  </button>
                </div>
              </form>
            )}

            {/* STEP 3: Set New Password */}
            {forgotStep === 3 && (() => {
              const strength = checkPasswordStrength(forgotNewPassword);
              return (
                <form onSubmit={handleResetPassword}>
                  <div className="input-group" style={{ marginBottom: '12px' }}>
                    <label style={{ color: '#f7e6d2', fontSize: '11.5px', fontWeight: 700 }}>
                      New Password *
                    </label>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <input
                        type={showForgotNewPassword ? 'text' : 'password'}
                        required
                        placeholder="••••••••"
                        value={forgotNewPassword}
                        onChange={e => setForgotNewPassword(e.target.value)}
                        style={{ background: '#251b19', color: '#fff', border: '1px solid #873731', paddingRight: '38px', width: '100%' }}
                      />
                      <PasswordToggle visible={showForgotNewPassword} onToggle={() => setShowForgotNewPassword(v => !v)} />
                    </div>

                    {/* Interactive Password Strength Meter */}
                    <div style={{ marginTop: '8px', padding: '10px 12px', background: 'rgba(0, 0, 0, 0.25)', borderRadius: '6px', border: '1px solid rgba(135, 55, 49, 0.4)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                        <span style={{ fontSize: '11px', color: '#a89a95', fontWeight: 600 }}>Password Strength:</span>
                        <span style={{ fontSize: '11.5px', fontWeight: 800, color: forgotNewPassword ? strength.color : '#888' }}>
                          {forgotNewPassword ? strength.label : 'Pending Input'}
                        </span>
                      </div>
                      <div style={{ height: '4px', width: '100%', background: '#3b2824', borderRadius: '2px', overflow: 'hidden' }}>
                        <div
                          style={{
                            height: '100%',
                            width: `${(strength.passedCount / 5) * 100}%`,
                            background: strength.color,
                            transition: 'all 0.3s ease',
                          }}
                        />
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px 8px', marginTop: '8px', fontSize: '10.5px' }}>
                        <span style={{ color: strength.criteria.length ? '#10b981' : '#a89a95', fontWeight: strength.criteria.length ? 700 : 400 }}>
                          {strength.criteria.length ? '✓' : '○'} 8+ Characters
                        </span>
                        <span style={{ color: strength.criteria.upper ? '#10b981' : '#a89a95', fontWeight: strength.criteria.upper ? 700 : 400 }}>
                          {strength.criteria.upper ? '✓' : '○'} Uppercase (A-Z)
                        </span>
                        <span style={{ color: strength.criteria.lower ? '#10b981' : '#a89a95', fontWeight: strength.criteria.lower ? 700 : 400 }}>
                          {strength.criteria.lower ? '✓' : '○'} Lowercase (a-z)
                        </span>
                        <span style={{ color: strength.criteria.number ? '#10b981' : '#a89a95', fontWeight: strength.criteria.number ? 700 : 400 }}>
                          {strength.criteria.number ? '✓' : '○'} Number (0-9)
                        </span>
                        <span style={{ color: strength.criteria.special ? '#10b981' : '#a89a95', fontWeight: strength.criteria.special ? 700 : 400, gridColumn: 'span 2' }}>
                          {strength.criteria.special ? '✓' : '○'} Special Symbol (!@#$%...)
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="input-group" style={{ marginBottom: '16px' }}>
                    <label style={{ color: '#f7e6d2', fontSize: '11.5px', fontWeight: 700 }}>
                      Confirm New Password *
                    </label>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <input
                        type={showForgotConfirmPassword ? 'text' : 'password'}
                        required
                        placeholder="••••••••"
                        value={forgotConfirmPassword}
                        onChange={e => setForgotConfirmPassword(e.target.value)}
                        style={{ background: '#251b19', color: '#fff', border: '1px solid #873731', paddingRight: '38px', width: '100%' }}
                      />
                      <PasswordToggle visible={showForgotConfirmPassword} onToggle={() => setShowForgotConfirmPassword(v => !v)} />
                    </div>
                    {forgotConfirmPassword && forgotNewPassword !== forgotConfirmPassword && (
                      <span style={{ fontSize: '11px', color: '#ef4444', marginTop: '4px', display: 'block' }}>
                        Passwords do not match
                      </span>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="btn-login"
                    disabled={forgotLoading || !strength.isAllValid || forgotNewPassword !== forgotConfirmPassword}
                    style={{
                      background: strength.isAllValid ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' : '#4a3834',
                      border: strength.isAllValid ? '1px solid #34d399' : '1px solid #66504a',
                      boxShadow: strength.isAllValid ? '0 4px 14px rgba(16, 185, 129, 0.3)' : 'none',
                      cursor: strength.isAllValid ? 'pointer' : 'not-allowed',
                    }}
                  >
                    <span>{forgotLoading ? 'Updating Password...' : 'Save New Password'}</span>
                  </button>
                </form>
              );
            })()}

            {/* STEP 4: Success Done Screen */}
            {forgotStep === 4 && (
              <div style={{ textAlign: 'center', padding: '16px 0' }}>
                <div style={{ fontSize: '42px', marginBottom: '8px', color: '#10b981' }}>✓</div>
                <div style={{ color: '#34d399', fontWeight: 800, fontSize: '16px', marginBottom: '8px' }}>
                  Password Reset Completed!
                </div>
                <div style={{ color: '#d5c4be', fontSize: '12px', marginBottom: '18px', lineHeight: 1.5 }}>
                  Your password has been securely updated. You can now log into the portal with your new credentials.
                </div>
                <button
                  type="button"
                  className="btn-login"
                  onClick={() => {
                    if (forgotIdentifier.includes('@')) {
                      setEmail(forgotIdentifier.trim());
                    }
                    setActiveTab('login');
                    setForgotStep(1);
                    setForgotOtp('');
                    setForgotNewPassword('');
                    setForgotConfirmPassword('');
                  }}
                  style={{
                    background: 'linear-gradient(135deg, #873731 0%, #a8463e 100%)',
                    border: '1px solid #c8963e',
                  }}
                >
                  Proceed to Sign In
                </button>
              </div>
            )}
          </>
        )}

        <div style={{ marginTop: '18px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px', paddingTop: '14px', borderTop: '1px solid rgba(255, 255, 255, 0.1)' }}>
          <button
            type="button"
            onClick={() => navigate('/welcome')}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#fbbf24',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            <span>Return to BPUT Welcome Portal</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (activeTab === 'login') {
                setActiveTab('register');
                setRegErrorMsg('');
                setRegSuccessMsg('');
              } else {
                setActiveTab('login');
                setErrorMsg('');
                setForgotError('');
                setForgotStep(1);
              }
            }}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#fbbf24',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              textDecoration: 'underline'
            }}
          >
            {activeTab === 'login' ? 'Department Sub Admin Registration' : 'Back to Officer Login'}
          </button>
        </div>
      </div>
      </div>
    </div>
  );
}
