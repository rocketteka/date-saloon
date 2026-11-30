import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Dices,
  Heart,
  Layers,
  Lock,
  MapPin,
  Sparkles,
  Ticket,
  UserCheck,
  X,
} from 'lucide-react';
import { CATEGORIES } from '../data/dates';
import {
  DEFAULT_CONFIG,
  getStoredAccounts,
  isValidGmail,
  normalizeEmail,
} from '../utils/shareState';
import { isFirebaseConfigured } from '../lib/firebase';
import {
  getUserProfile,
  loginWithGmail,
  loginWithGooglePopup,
  registerWithGmail,
} from '../services/firebaseDb';
import LoveBoardingPass from './LoveBoardingPass';

const TOTAL_STEPS = 6;

function mapFirebaseAuthError(err) {
  const code = err?.code || '';
  if (code === 'auth/email-already-in-use') {
    return 'Этот Gmail уже зарегистрирован — переключись на вкладку «У меня уже есть аккаунт».';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Неверный Gmail или пароль.';
  }
  if (code === 'auth/weak-password') {
    return 'Пароль должен содержать минимум 6 символов.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Окно входа через Google было закрыто.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Браузер заблокировал всплывающее окно Google — разреши pop-up для этого сайта.';
  }
  if (code === 'auth/unauthorized-domain') {
    return `Добавь домен ${window.location.hostname} в Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  return err?.message || 'Ошибка авторизации Firebase.';
}

export default function OnboardingWizard({
  initialAccount,
  isTourReplay = false,
  startAtStep = null,
  inviteCodeFromUrl = '',
  onComplete,
  onJoinByInvite,
  onLoginExisting,
  onCloseReplay,
}) {
  const [step, setStep] = useState(startAtStep || (isTourReplay ? 2 : 1));
  const [showEmailForm, setShowEmailForm] = useState(!isFirebaseConfigured);
  const [authMode, setAuthMode] = useState('register'); // register | login
  const [showInviteBox, setShowInviteBox] = useState(false);
  const [manualInviteCode, setManualInviteCode] = useState('');
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteError, setInviteError] = useState('');

  const [email, setEmail] = useState(initialAccount?.email || '');
  const [password, setPassword] = useState('');
  const [uid, setUid] = useState(initialAccount?.uid || '');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [partner1Name, setPartner1Name] = useState(
    initialAccount?.config?.partner1Name && initialAccount.config.partner1Name !== 'Я'
      ? initialAccount.config.partner1Name
      : ''
  );
  const [partner2Name, setPartner2Name] = useState(
    initialAccount?.config?.partner2Name && initialAccount.config.partner2Name !== 'Ты'
      ? initialAccount.config.partner2Name
      : ''
  );
  const [city, setCity] = useState(initialAccount?.config?.city || '');

  const [defaultCategory, setDefaultCategory] = useState(
    initialAccount?.defaultCategory || 'all'
  );
  const [defaultBudget, setDefaultBudget] = useState(
    initialAccount?.defaultBudget || 'any'
  );
  const [secretBonus, setSecretBonus] = useState(
    initialAccount?.config?.secretBonus || DEFAULT_CONFIG.secretBonus
  );
  const [secretMessage, setSecretMessage] = useState(
    initialAccount?.config?.secretMessage || DEFAULT_CONFIG.secretMessage
  );

  useEffect(() => {
    if (startAtStep) setStep(startAtStep);
  }, [startAtStep]);

  useEffect(() => {
    if (initialAccount?.email) setEmail(initialAccount.email);
    if (initialAccount?.uid) setUid(initialAccount.uid);
  }, [initialAccount]);

  const storedAccounts = getStoredAccounts();
  const savedEmails = Object.keys(storedAccounts);
  const minPassLength = isFirebaseConfigured ? 6 : 4;

  const handleGoogleSignIn = async () => {
    if (!isFirebaseConfigured) return;
    setAuthError('');
    setAuthLoading(true);
    try {
      const user = await loginWithGooglePopup();
      if (inviteCodeFromUrl && onJoinByInvite) {
        await onJoinByInvite(inviteCodeFromUrl, user);
        return;
      }
      const profile = await getUserProfile(user.uid);
      if (profile?.onboardingDone) {
        onLoginExisting(profile);
        return;
      }
      setUid(user.uid);
      setEmail(user.email || '');
      if (user.displayName && !partner1Name) {
        setPartner1Name(user.displayName.split(' ')[0]);
      }
      setStep(2);
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleStep1Submit = async (e) => {
    e.preventDefault();
    setAuthError('');
    const normEmail = normalizeEmail(email);

    if (!isValidGmail(normEmail)) {
      setAuthError('Укажи корректный адрес Gmail (например, name@gmail.com)');
      return;
    }
    if (password.trim().length < minPassLength) {
      setAuthError(`Придумай пароль минимум из ${minPassLength} символов`);
      return;
    }

    if (isFirebaseConfigured) {
      setAuthLoading(true);
      try {
        const user =
          authMode === 'login'
            ? await loginWithGmail(normEmail, password)
            : await registerWithGmail(normEmail, password);

        if (inviteCodeFromUrl && onJoinByInvite) {
          await onJoinByInvite(inviteCodeFromUrl, user);
          return;
        }
        const profile = await getUserProfile(user.uid);
        if (profile?.onboardingDone) {
          onLoginExisting(profile);
          return;
        }
        setUid(user.uid);
        setEmail(user.email || normEmail);
        setStep(2);
      } catch (err) {
        setAuthError(mapFirebaseAuthError(err));
      } finally {
        setAuthLoading(false);
      }
      return;
    }

    // Local fallback when Firebase config is not yet provided
    const existing = storedAccounts[normEmail];
    if (authMode === 'login') {
      if (!existing) {
        setAuthError('Аккаунт с этим Gmail пока не найден на этом устройстве. Переключись на регистрацию.');
        return;
      }
      if (existing.password && existing.password !== password) {
        setAuthError('Неверный пароль для этого аккаунта');
        return;
      }
      onLoginExisting(existing);
      return;
    }

    if (existing) {
      setAuthError('Этот Gmail уже зарегистрирован здесь — войди через вкладку «У меня уже есть аккаунт».');
      return;
    }

    setStep(2);
  };

  const handleFinish = () => {
    onComplete({
      uid: uid || undefined,
      email: normalizeEmail(email),
      password: isFirebaseConfigured ? undefined : password,
      defaultCategory,
      defaultBudget,
      config: {
        partner1Name: partner1Name.trim() || 'Я',
        partner2Name: partner2Name.trim() || 'Ты',
        city: city.trim(),
        secretBonus: secretBonus.trim() || DEFAULT_CONFIG.secretBonus,
        secretMessage: secretMessage.trim() || DEFAULT_CONFIG.secretMessage,
      },
    });
  };

  const canGoBack = step > (isTourReplay ? 2 : 1);
  const progressPct = (step / TOTAL_STEPS) * 100;

  return (
    <div className="ob-screen">
      <header className="ob-topbar">
        <div className="ob-topbar-side">
          {canGoBack ? (
            <button
              type="button"
              className="ob-nav-circle"
              onClick={() => setStep((s) => s - 1)}
              aria-label="Назад"
            >
              <ArrowLeft size={18} />
            </button>
          ) : (
            <span className="ob-brand-mini">Asyla</span>
          )}
        </div>

        <div className="ob-progress-track" aria-label={`Шаг ${step} из ${TOTAL_STEPS}`}>
          <div className="ob-progress-fill" style={{ width: `${progressPct}%` }} />
        </div>

        <div className="ob-topbar-side ob-topbar-right">
          {isTourReplay && onCloseReplay ? (
            <button
              type="button"
              className="ob-nav-circle"
              onClick={onCloseReplay}
              aria-label="Закрыть"
            >
              <X size={18} />
            </button>
          ) : (
            <span className="ob-step-counter">
              {step} / {TOTAL_STEPS}
            </span>
          )}
        </div>
      </header>

      <main className="ob-stage">
        {step === 1 && (
          <form
            id="ob-step1-form"
            key="step-1"
            onSubmit={handleStep1Submit}
            className="ob-slide"
          >
            <div className="ob-hero-icon">
              <Heart size={28} fill="currentColor" />
            </div>
            <h1 className="ob-title">
              {inviteCodeFromUrl ? 'Тебя пригласили в пару!' : 'Добро пожаловать в Asyla'}
            </h1>
            <p className="ob-subtitle">
              {inviteCodeFromUrl
                ? `Войди через Google (Gmail), чтобы подключиться по коду ${inviteCodeFromUrl} и открыть общий каталог свиданий.`
                : isFirebaseConfigured && !showEmailForm
                  ? 'Нажми одну кнопку — и ваши идеи свиданий, имена и совпадения сохранятся в твоём Gmail-аккаунте.'
                  : 'Войди или создай аккаунт по Gmail, чтобы ваши идеи, имена и совпадения сохранялись.'}
            </p>

            {isFirebaseConfigured && !showEmailForm ? (
              <div className="ob-google-hero-wrap">
                <button
                  type="button"
                  className="ob-text-link"
                  onClick={() => {
                    setShowEmailForm(true);
                    setAuthError('');
                  }}
                >
                  Или войти по почте и паролю
                </button>
              </div>
            ) : (
              <>
                <div className="auth-switch" role="tablist">
                  <button
                    type="button"
                    className={`auth-switch-btn ${authMode === 'register' ? 'active' : ''}`}
                    onClick={() => {
                      setAuthMode('register');
                      setAuthError('');
                    }}
                  >
                    Регистрация
                  </button>
                  <button
                    type="button"
                    className={`auth-switch-btn ${authMode === 'login' ? 'active' : ''}`}
                    onClick={() => {
                      setAuthMode('login');
                      setAuthError('');
                    }}
                  >
                    У меня уже есть аккаунт
                  </button>
                </div>

                {!isFirebaseConfigured && authMode === 'login' && savedEmails.length > 0 && (
                  <div className="field-group">
                    <label>Сохранённые аккаунты</label>
                    <div className="chip-group">
                      {savedEmails.map((saved) => (
                        <button
                          key={saved}
                          type="button"
                          className={`filter-chip ${normalizeEmail(email) === saved ? 'active' : ''}`}
                          onClick={() => setEmail(saved)}
                        >
                          {saved}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="ob-glass-box">
                  <div className="field-group">
                    <label>Gmail-адрес</label>
                    <div className="input-with-icon">
                      <span className="google-g-badge" aria-hidden="true">G</span>
                      <input
                        type="email"
                        required
                        className="field-input ob-input-lg"
                        style={{ paddingLeft: 44 }}
                        placeholder="your.name@gmail.com"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (authError) setAuthError('');
                        }}
                      />
                    </div>
                  </div>

                  <div className="field-group" style={{ marginBottom: 0 }}>
                    <label>Пароль (от {minPassLength} символов)</label>
                    <div className="input-with-icon">
                      <Lock size={16} className="input-icon-left" />
                      <input
                        type="password"
                        required
                        className="field-input ob-input-lg"
                        style={{ paddingLeft: 40 }}
                        placeholder="••••••"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (authError) setAuthError('');
                        }}
                      />
                    </div>
                  </div>
                </div>

                {isFirebaseConfigured && (
                  <button
                    type="button"
                    className="ob-text-link"
                    style={{ marginTop: 14 }}
                    onClick={() => {
                      setShowEmailForm(false);
                      setAuthError('');
                    }}
                  >
                    ← Вернуться ко входу через Google в 1 клик
                  </button>
                )}
              </>
            )}

            {authError && <div className="form-error-pill" style={{ marginTop: 14 }}>{authError}</div>}
          </form>
        )}

        {step === 2 && (
          <div key="step-2" className="ob-slide ob-slide-wide">
            <div className="ob-hero-icon">
              <Sparkles size={28} />
            </div>
            <h1 className="ob-title">Как вас зовут?</h1>
            <p className="ob-subtitle">
              Эти имена и город сразу подставятся в ваш посадочный талон.
            </p>

            <div className="ob-glass-box ob-form-narrow">
              <div className="field-group">
                <label>Твоё имя</label>
                <input
                  className="field-input ob-input-lg"
                  placeholder="Например: Kuanysh"
                  value={partner1Name}
                  onChange={(e) => setPartner1Name(e.target.value)}
                />
              </div>
              <div className="field-group">
                <label>Имя девушки</label>
                <input
                  className="field-input ob-input-lg"
                  placeholder="Например: Asyla"
                  value={partner2Name}
                  onChange={(e) => setPartner2Name(e.target.value)}
                />
              </div>
              <div className="field-group" style={{ marginBottom: 0 }}>
                <label>Город вылета</label>
                <div className="input-with-icon">
                  <MapPin size={16} className="input-icon-left" />
                  <input
                    className="field-input ob-input-lg"
                    style={{ paddingLeft: 40 }}
                    placeholder="Например: Астана"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="bp-preview-wrap">
              <LoveBoardingPass
                partner1Name={partner1Name}
                partner2Name={partner2Name}
                city={city}
              />
            </div>

            {isFirebaseConfigured && !isTourReplay && onJoinByInvite && (
              <div style={{ textAlign: 'center', marginTop: 14 }}>
                {!showInviteBox ? (
                  <button
                    type="button"
                    className="ob-text-link"
                    onClick={() => setShowInviteBox(true)}
                  >
                    У меня уже есть Invite Code от партнёра
                  </button>
                ) : (
                  <div className="ob-glass-box ob-form-narrow" style={{ padding: 14, marginTop: 8 }}>
                    <div className="invite-join-row" style={{ borderTop: 'none', paddingTop: 0 }}>
                      <input
                        className="field-input"
                        placeholder="Введи Invite Code (например c_...)"
                        value={manualInviteCode}
                        onChange={(e) => {
                          setManualInviteCode(e.target.value);
                          if (inviteError) setInviteError('');
                        }}
                      />
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ padding: '10px 16px', fontSize: 13 }}
                        disabled={inviteLoading || !manualInviteCode.trim()}
                        onClick={async () => {
                          setInviteLoading(true);
                          setInviteError('');
                          try {
                            await onJoinByInvite(manualInviteCode.trim(), { uid, email });
                          } catch (err) {
                            setInviteError(err?.message || 'Не удалось привязаться.');
                          } finally {
                            setInviteLoading(false);
                          }
                        }}
                      >
                        {inviteLoading ? 'Вход...' : 'Привязаться'}
                      </button>
                    </div>
                    {inviteError && <div className="form-error-pill" style={{ marginTop: 8 }}>{inviteError}</div>}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div key="step-3" className="ob-slide">
            <div className="ob-hero-icon">
              <Layers size={28} />
            </div>
            <h1 className="ob-title">Что вам ближе?</h1>
            <p className="ob-subtitle">
              Выбери любимое настроение и комфортный бюджет — фильтры всегда можно поменять потом.
            </p>

            <div className="ob-glass-box">
              <div className="field-group">
                <label>Настроение по умолчанию</label>
                <div className="chip-group">
                  {CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`filter-chip ${defaultCategory === c.id ? 'active' : ''}`}
                      onClick={() => setDefaultCategory(c.id)}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field-group" style={{ marginBottom: 0 }}>
                <label>Комфортный бюджет</label>
                <div className="chip-group">
                  {[
                    ['any', 'Любой'],
                    ['1', 'Лёгкий'],
                    ['2', 'Средний'],
                    ['3', 'Особый'],
                  ].map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      className={`filter-chip ${defaultBudget === val ? 'active' : ''}`}
                      onClick={() => setDefaultBudget(val)}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div key="step-4" className="ob-slide">
            <div className="ob-hero-icon">
              <Heart size={28} />
            </div>
            <h1 className="ob-title">Секретная открытка</h1>
            <p className="ob-subtitle">
              В приложении есть скретч-открытка: она сотрёт фольгу пальцем и увидит твой сюрприз.
            </p>

            <div className="ob-glass-box">
              <div className="field-group">
                <label>Заголовок купона</label>
                <input
                  className="field-input ob-input-lg"
                  value={secretBonus}
                  onChange={(e) => setSecretBonus(e.target.value)}
                />
              </div>

              <div className="field-group" style={{ marginBottom: 0 }}>
                <label>Твоё личное послание</label>
                <textarea
                  className="field-textarea"
                  rows={3}
                  value={secretMessage}
                  onChange={(e) => setSecretMessage(e.target.value)}
                />
              </div>
            </div>
          </div>
        )}

        {step === 5 && (
          <div key="step-5" className="ob-slide">
            <div className="ob-visual-showcase">
              <div className="ob-mini-card">
                <span className="meta-pill accent">Свайпы вдвоём</span>
                <h4>Никаких споров «куда пойти»</h4>
                <p>Свайпайте карточки по очереди на одном экране или отправьте ей ссылку в мессенджер.</p>
                <div className="ob-mini-actions">
                  <span className="ob-dot-badge">✕ Пас</span>
                  <span className="ob-dot-badge gold">★ Очень</span>
                  <span className="ob-dot-badge rose">♥ Хочу</span>
                </div>
              </div>
            </div>
            <h1 className="ob-title" style={{ marginTop: 22 }}>Выбирайте и ловите мэтч</h1>
            <p className="ob-subtitle">
              Когда вы оба отметите одну и ту же идею, вспыхнет конфетти — и она появится в «Совпадениях».
            </p>
          </div>
        )}

        {step === 6 && (
          <div key="step-6" className="ob-slide">
            <div className="ob-visual-showcase">
              <div className="ob-mini-card">
                <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginBottom: 8 }}>
                  <div className="mode-icon"><Dices size={18} /></div>
                  <div className="mode-icon"><Ticket size={18} /></div>
                </div>
                <h4>Колесо удачи и PNG-билет</h4>
                <p>
                  Не можете решить? Крутите Колесо свиданий. А потом оформите красивый билет-приглашение с датой и местом и скачайте картинкой.
                </p>
              </div>
            </div>
            <h1 className="ob-title" style={{ marginTop: 22 }}>
              Всё готово, {partner1Name.trim() || 'поехали'}!
            </h1>
            <p className="ob-subtitle">
              Можно начинать выбирать ваше следующее свидание.
            </p>
          </div>
        )}
      </main>

      <footer className="ob-bottom-bar">
        {step === 1 && (!isFirebaseConfigured || showEmailForm) && (
          <button
            type="submit"
            form="ob-step1-form"
            className="btn-primary ob-cta-btn"
            disabled={authLoading}
          >
            {authLoading ? (
              'Подключение...'
            ) : authMode === 'login' ? (
              <>
                <UserCheck size={18} />
                Войти по почте
              </>
            ) : (
              <>
                Продолжить
                <ArrowRight size={18} />
              </>
            )}
          </button>
        )}

        {step === 1 && isFirebaseConfigured && !showEmailForm && (
          <button
            type="button"
            className="btn-primary ob-cta-btn"
            disabled={authLoading}
            onClick={handleGoogleSignIn}
          >
            <span className="google-g-inline" aria-hidden="true">G</span>
            {authLoading ? 'Открываем Google...' : 'Войти через Google (Gmail)'}
          </button>
        )}

        {step > 1 && step < TOTAL_STEPS && (
          <button
            type="button"
            className="btn-primary ob-cta-btn"
            onClick={() => setStep((s) => s + 1)}
          >
            Далее
            <ArrowRight size={18} />
          </button>
        )}

        {step === TOTAL_STEPS && (
          <button type="button" className="btn-primary ob-cta-btn" onClick={handleFinish}>
            <Sparkles size={18} />
            Начать выбирать свидание
          </button>
        )}
      </footer>
    </div>
  );
}
