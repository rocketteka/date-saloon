import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Cat,
  CheckCircle2,
  Dices,
  Film,
  Gift,
  Heart,
  Layers,
  Music2,
  Pencil,
  Plus,
  RotateCcw,
  Send,
  Settings2,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Star,
  Ticket,
  Trash2,
} from 'lucide-react';
import {
  BUDGET_SYMBOLS,
  CATEGORIES,
  INITIAL_DATES,
} from './data/dates';
import {
  DEFAULT_CONFIG,
  decodeSharePayload,
  encodeSharePayload,
  getActiveEmail,
  getStoredAccounts,
  loadLocalState,
  saveAccountRecord,
  saveLocalState,
  setActiveEmail,
} from './utils/shareState';
import { isFirebaseConfigured } from './lib/firebase';
import {
  addDateToFirestore,
  deleteDateFromFirestore,
  ensureGuestAuth,
  getSentTicketsForCouple,
  getShortTicket,
  getUserProfile,
  restoreCustomDatesToFirestore,
  joinCoupleByInviteCode,
  logoutFirebase,
  saveCoupleSession,
  saveUserProfile,
  seedCatalogDatesIfEmpty,
  subscribeAuth,
  subscribeCatalogDates,
  subscribeCoupleSession,
  updateDateInFirestore,
} from './services/firebaseDb';
import DateArtwork from './components/DateArtwork';
import SwipeDeck from './components/SwipeDeck';
import RouletteAndScratch from './components/RouletteAndScratch';
import TamagotchiView, { DEFAULT_TAMAGOTCHI } from './components/TamagotchiView';
import EnvelopeTicketView, { decodeTicketPayload } from './components/EnvelopeTicketView';
import SpotifyPlaylistsBlock from './components/SpotifyPlaylistsBlock';
import MoviesView from './components/MoviesView';
import WishlistView from './components/WishlistView';
import OnboardingWizard from './components/OnboardingWizard';
import {
  AddDateModal,
  ChangelogModal,
  CoupleSettingsModal,
  DateTicketModal,
  QuickQuizModal,
} from './components/Modals';
import {
  APP_BUILD_DATE,
  APP_VERSION,
  CHANGELOG_ENTRIES,
} from './data/changelog';

function parseSharedCoupleId(hashStr) {
  if (!hashStr) return '';
  const match = hashStr.match(/c=([A-Za-z0-9_\-]+)/);
  return match ? match[1] : '';
}

function parseInviteCoupleId(hashStr) {
  if (!hashStr) return '';
  const match = hashStr.match(/invite=([A-Za-z0-9_\-]+)/);
  return match ? match[1] : '';
}

function parseShortTicketId(hashStr) {
  if (!hashStr) return '';
  const match = hashStr.match(/(?:^|[#&])t=([0-9]+)/);
  return match ? match[1] : '';
}

export default function App() {
  const [sharedTicket, setSharedTicket] = useState(() => decodeTicketPayload(window.location.hash));
  const [shortTicketId] = useState(() => parseShortTicketId(window.location.hash));
  const [shortTicketLoading, setShortTicketLoading] = useState(
    () => Boolean(parseShortTicketId(window.location.hash))
  );
  const [shortTicketError, setShortTicketError] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [isSharedVisit, setIsSharedVisit] = useState(false);
  const [currentAccount, setCurrentAccount] = useState(null);
  const [onboardingStepOverride, setOnboardingStepOverride] = useState(null);
  const [pendingInviteCode, setPendingInviteCode] = useState('');
  const [showTourReplay, setShowTourReplay] = useState(false);
  const [activeCoupleId, setActiveCoupleId] = useState('');
  const [partnerRole, setPartnerRole] = useState(1);
  const [linkedPartnerEmail, setLinkedPartnerEmail] = useState('');
  const [coupleOwnerUid, setCoupleOwnerUid] = useState('');
  const [couplePartnerUid, setCouplePartnerUid] = useState('');
  const [sentTickets, setSentTickets] = useState([]);
  const [authorFilter, setAuthorFilter] = useState('all'); // all | p1 | p2 | system

  const [activeTab, setActiveTab] = useState('swipe'); // swipe | catalog | matches | surprise | tamagotchi
  const [playMode, setPlayMode] = useState('same-device'); // same-device | link-share
  const [activeTurn, setActiveTurn] = useState(1); // 1 | 2

  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [firebaseCatalogDates, setFirebaseCatalogDates] = useState(null);
  const [customDates, setCustomDates] = useState([]);
  const [dateOverrides, setDateOverrides] = useState({});
  const [tamagotchi, setTamagotchi] = useState(DEFAULT_TAMAGOTCHI);
  const [tamaSeenAt, setTamaSeenAt] = useState(() => {
    try {
      return localStorage.getItem('asyla_tama_seen_at') || '';
    } catch {
      return '';
    }
  });
  const [votesP1, setVotesP1] = useState({});
  const [votesP2, setVotesP2] = useState({});
  const [history, setHistory] = useState([]);

  // Filters
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [budgetFilter, setBudgetFilter] = useState('any');
  const [settingFilter, setSettingFilter] = useState('any');
  const [energyFilter, setEnergyFilter] = useState('any');

  // Modals & UI feedback
  const [ticketDate, setTicketDate] = useState(null);
  const [editingDate, setEditingDate] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showQuizModal, setShowQuizModal] = useState(false);
  const [showChangelog, setShowChangelog] = useState(false);
  const [toast, setToast] = useState('');

  const seededRef = useRef(false);

  const notify = (msg) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(''), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!shortTicketId) return undefined;
    let active = true;
    getShortTicket(shortTicketId)
      .then((data) => {
        if (!active) return;
        if (data && data.title) {
          setSharedTicket(data);
        } else {
          setShortTicketError(true);
        }
      })
      .catch(() => {
        if (active) setShortTicketError(true);
      })
      .finally(() => {
        if (active) setShortTicketLoading(false);
      });
    return () => {
      active = false;
    };
  }, [shortTicketId]);

  // Hydrate: URL hash (#c=coupleId or #s=payload) OR Firebase Auth / LocalStorage
  useEffect(() => {
    const sharedCoupleId = parseSharedCoupleId(window.location.hash);
    if (sharedCoupleId && isFirebaseConfigured) {
      setIsSharedVisit(true);
      setActiveCoupleId(sharedCoupleId);
      setPlayMode('link-share');
      setActiveTurn(2);
      setActiveTab('swipe');
      ensureGuestAuth()
        .catch(() => {})
        .finally(() => setHydrated(true));
      return undefined;
    }

    const sharedPayload = decodeSharePayload(window.location.hash);
    if (sharedPayload) {
      setIsSharedVisit(true);
      if (sharedPayload.config) setConfig({ ...DEFAULT_CONFIG, ...sharedPayload.config });
      if (Array.isArray(sharedPayload.customDates)) setCustomDates(sharedPayload.customDates);
      if (sharedPayload.votesP1) setVotesP1(sharedPayload.votesP1);
      if (sharedPayload.votesP2) setVotesP2(sharedPayload.votesP2);
      setPlayMode('link-share');
      setActiveTurn(2);
      setActiveTab('swipe');
      setHydrated(true);
      notify(`Привет, ${sharedPayload.config?.partner2Name || 'красавица'}! Твоя очередь отметить идеи ♥`);
      return undefined;
    }

    if (isFirebaseConfigured) {
      const inviteCodeInUrl = parseInviteCoupleId(window.location.hash);
      if (inviteCodeInUrl) {
        setPendingInviteCode(inviteCodeInUrl);
      }

      const unsub = subscribeAuth(async (user) => {
        if (!user || user.isAnonymous) {
          setCurrentAccount(null);
          setActiveCoupleId('');
          setLinkedPartnerEmail('');
          setOnboardingStepOverride(null);
          setHydrated(true);
          return;
        }

        if (!seededRef.current) {
          seededRef.current = true;
          seedCatalogDatesIfEmpty().catch(() => {});
        }

        try {
          if (inviteCodeInUrl) {
            const joined = await joinCoupleByInviteCode(inviteCodeInUrl, user, DEFAULT_CONFIG);
            const refreshedProfile = await getUserProfile(user.uid);
            setCurrentAccount(refreshedProfile || { uid: user.uid, email: user.email, activeCoupleId: joined.coupleId, partnerRole: joined.role });
            setActiveCoupleId(joined.coupleId);
            setPartnerRole(joined.role);
            setActiveTurn(joined.role === 2 ? 2 : 1);
            setPendingInviteCode('');
            if (joined.coupleData?.config) setConfig({ ...DEFAULT_CONFIG, ...joined.coupleData.config });
            window.history.replaceState(null, '', window.location.pathname);
            notify('Вы привязались к общей паре! Каталог синхронизирован ♥');
            return;
          }

          const profile = await getUserProfile(user.uid);
          if (profile?.onboardingDone) {
            const cId = profile.activeCoupleId || `c_${user.uid.slice(0, 12)}`;
            const role = profile.partnerRole || 1;
            setCurrentAccount(profile);
            setActiveCoupleId(cId);
            setPartnerRole(role);
            if (role === 2) setActiveTurn(2);
            setOnboardingStepOverride(null);
            if (profile.config) setConfig({ ...DEFAULT_CONFIG, ...profile.config });
            if (profile.defaultCategory) setCategoryFilter(profile.defaultCategory);
            if (profile.defaultBudget) setBudgetFilter(profile.defaultBudget);
          } else {
            // Signed in via Google/Auth for first time, finish Steps 2-6
            setCurrentAccount(null);
            setOnboardingStepOverride(2);
            setConfig((prev) => ({
              ...prev,
              partner1Name: user.displayName ? user.displayName.split(' ')[0] : prev.partner1Name,
            }));
          }
        } catch {
          setCurrentAccount(null);
        } finally {
          setHydrated(true);
        }
      });
      return () => unsub();
    }

    // LocalStorage mode when Firebase config is empty
    const email = getActiveEmail();
    const accounts = getStoredAccounts();
    if (email && accounts[email]) {
      const acc = accounts[email];
      setCurrentAccount(acc);
      if (acc.defaultCategory) setCategoryFilter(acc.defaultCategory);
      if (acc.defaultBudget) setBudgetFilter(acc.defaultBudget);

      const saved = loadLocalState(email);
      if (saved) {
        if (saved.config) setConfig({ ...DEFAULT_CONFIG, ...saved.config });
        else if (acc.config) setConfig({ ...DEFAULT_CONFIG, ...acc.config });
        if (Array.isArray(saved.customDates)) setCustomDates(saved.customDates);
        if (saved.dateOverrides) setDateOverrides(saved.dateOverrides);
        if (saved.tamagotchi) setTamagotchi(saved.tamagotchi);
        if (saved.votesP1) setVotesP1(saved.votesP1);
        if (saved.votesP2) setVotesP2(saved.votesP2);
        if (saved.activeTurn) setActiveTurn(saved.activeTurn);
        if (saved.playMode) setPlayMode(saved.playMode);
      } else if (acc.config) {
        setConfig({ ...DEFAULT_CONFIG, ...acc.config });
      }
    }
    setHydrated(true);
    return undefined;
  }, []);

  // Subscribe to Firestore `dates` & `couples/{activeCoupleId}` in real time
  useEffect(() => {
    if (!isFirebaseConfigured || !activeCoupleId) return undefined;

    const unsubDates = subscribeCatalogDates((items) => {
      const system = items
        .filter((d) => d.isSystem)
        .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
      const coupleCustom = items.filter(
        (d) => !d.isSystem && d.coupleId === activeCoupleId
      );
      if (system.length > 0) {
        setFirebaseCatalogDates(system);
      }
      setCustomDates(coupleCustom);
    });

    const unsubCouple = subscribeCoupleSession(activeCoupleId, (session) => {
      if (session.config) setConfig({ ...DEFAULT_CONFIG, ...session.config });
      if (session.dateOverrides) setDateOverrides(session.dateOverrides);
      if (session.tamagotchi) setTamagotchi(session.tamagotchi);
      if (session.votesP1) setVotesP1(session.votesP1);
      if (session.votesP2) setVotesP2(session.votesP2);
      setLinkedPartnerEmail(
        partnerRole === 2 ? session.ownerEmail || '' : session.partnerEmail || ''
      );
      if (session.ownerUid) setCoupleOwnerUid(session.ownerUid);
      if (session.partnerUid) setCouplePartnerUid(session.partnerUid);
      if (!isSharedVisit && partnerRole !== 2 && session.activeTurn) {
        setActiveTurn(session.activeTurn);
      }
      if (!isSharedVisit && session.playMode) setPlayMode(session.playMode);
    });

    return () => {
      unsubDates();
      unsubCouple();
    };
  }, [activeCoupleId, isSharedVisit, partnerRole]);

  // Load already-sent invitation tickets from Firestore (`tickets/1..N`) for Visited Dates history
  useEffect(() => {
    if (!isFirebaseConfigured || !currentAccount?.uid) return undefined;
    let active = true;
    const memberUids = [currentAccount.uid, coupleOwnerUid, couplePartnerUid].filter(Boolean);
    getSentTicketsForCouple(memberUids).then((list) => {
      if (active) setSentTickets(list);
    });
    return () => {
      active = false;
    };
  }, [currentAccount?.uid, coupleOwnerUid, couplePartnerUid]);

  // Persist to localStorage in local fallback mode
  useEffect(() => {
    if (!hydrated || isSharedVisit || isFirebaseConfigured || !currentAccount?.email) return;
    saveLocalState(
      {
        config,
        customDates,
        dateOverrides,
        tamagotchi,
        votesP1,
        votesP2,
        activeTurn,
        playMode,
      },
      currentAccount.email
    );
  }, [hydrated, isSharedVisit, currentAccount, config, customDates, dateOverrides, tamagotchi, votesP1, votesP2, activeTurn, playMode]);

  const syncCouplePatch = (patch) => {
    if (isFirebaseConfigured && activeCoupleId) {
      saveCoupleSession(activeCoupleId, patch).catch(() => {});
    }
  };

  const handleOnboardingComplete = async (accountData) => {
    const uid = accountData.uid || `local_${Date.now()}`;
    const cId = currentAccount?.activeCoupleId || `c_${uid.slice(0, 12)}`;
    const record = {
      ...accountData,
      uid,
      activeCoupleId: cId,
      onboardingDone: true,
      createdAt: currentAccount?.createdAt || new Date().toISOString(),
    };

    if (isFirebaseConfigured) {
      try {
        await seedCatalogDatesIfEmpty();
        await saveUserProfile(uid, {
          email: (record.email || '').trim().toLowerCase(),
          activeCoupleId: cId,
          partnerRole: 1,
          defaultCategory: record.defaultCategory,
          defaultBudget: record.defaultBudget,
          config: record.config,
          onboardingDone: true,
        });
        await saveCoupleSession(cId, {
          ownerUid: uid,
          ownerEmail: (record.email || '').trim().toLowerCase(),
          config: record.config,
        });
        setActiveCoupleId(cId);
        setPartnerRole(1);
      } catch {
        notify('Не удалось сохранить профиль в Firebase — проверь правила Firestore.');
      }
    } else {
      saveAccountRecord(record);
      setActiveEmail(record.email);
    }

    setCurrentAccount(record);
    setConfig({ ...DEFAULT_CONFIG, ...record.config });
    setCategoryFilter(record.defaultCategory || 'all');
    setBudgetFilter(record.defaultBudget || 'any');
    setOnboardingStepOverride(null);
    setShowTourReplay(false);

    confetti({
      particleCount: 55,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#7a213b', '#d45d79', '#c98a2c'],
    });
    notify(`Добро пожаловать, ${record.config.partner1Name}! Аккаунт ${record.email} готов ♥`);
  };

  const handleJoinByInvite = async (inviteCode, userOverride = null) => {
    const activeUser = userOverride?.uid
      ? userOverride
      : currentAccount?.uid
        ? { uid: currentAccount.uid, email: currentAccount.email }
        : null;
    if (!activeUser?.uid) {
      throw new Error('Сначала войди в аккаунт.');
    }
    const joined = await joinCoupleByInviteCode(inviteCode, activeUser, config);
    const refreshedProfile = await getUserProfile(activeUser.uid);
    setCurrentAccount(
      refreshedProfile || {
        uid: activeUser.uid,
        email: activeUser.email,
        activeCoupleId: joined.coupleId,
        partnerRole: joined.role,
      }
    );
    setActiveCoupleId(joined.coupleId);
    setPartnerRole(joined.role);
    setActiveTurn(joined.role === 2 ? 2 : 1);
    setPendingInviteCode('');
    setOnboardingStepOverride(null);
    setShowTourReplay(false);
    setShowSettings(false);
    if (joined.coupleData?.config) {
      setConfig({ ...DEFAULT_CONFIG, ...joined.coupleData.config });
    }
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    confetti({
      particleCount: 55,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#7a213b', '#d45d79', '#c98a2c'],
    });
    notify('Вы привязались к общей паре! Общий каталог открыт ♥');
  };

  const handleLoginExisting = (acc) => {
    if (isFirebaseConfigured) {
      const cId = acc.activeCoupleId || (acc.uid ? `c_${acc.uid.slice(0, 12)}` : '');
      const role = acc.partnerRole || 1;
      setCurrentAccount(acc);
      if (cId) setActiveCoupleId(cId);
      setPartnerRole(role);
      if (role === 2) setActiveTurn(2);
      if (acc.config) setConfig({ ...DEFAULT_CONFIG, ...acc.config });
      setCategoryFilter(acc.defaultCategory || 'all');
      setBudgetFilter(acc.defaultBudget || 'any');
      notify(`С возвращением, ${acc.config?.partner1Name || acc.email}!`);
      return;
    }

    setActiveEmail(acc.email);
    setCurrentAccount(acc);
    const saved = loadLocalState(acc.email);
    if (saved) {
      setConfig({ ...DEFAULT_CONFIG, ...(saved.config || acc.config) });
      setCustomDates(Array.isArray(saved.customDates) ? saved.customDates : []);
      setDateOverrides(saved.dateOverrides || {});
      setTamagotchi(saved.tamagotchi || DEFAULT_TAMAGOTCHI);
      setVotesP1(saved.votesP1 || {});
      setVotesP2(saved.votesP2 || {});
      setActiveTurn(saved.activeTurn || 1);
      setPlayMode(saved.playMode || 'same-device');
    } else {
      setConfig({ ...DEFAULT_CONFIG, ...acc.config });
      setCustomDates([]);
      setVotesP1({});
      setVotesP2({});
      setActiveTurn(1);
    }
    setCategoryFilter(acc.defaultCategory || 'all');
    setBudgetFilter(acc.defaultBudget || 'any');
    notify(`С возвращением, ${acc.config?.partner1Name || acc.email}!`);
  };

  const handleLogout = async () => {
    if (isFirebaseConfigured) {
      await logoutFirebase().catch(() => {});
    } else {
      setActiveEmail('');
    }
    setCurrentAccount(null);
    setActiveCoupleId('');
    setPartnerRole(1);
    setLinkedPartnerEmail('');
    setTamagotchi(DEFAULT_TAMAGOTCHI);
    setShowSettings(false);
    setShowTourReplay(false);
    setOnboardingStepOverride(null);
    setVotesP1({});
    setVotesP2({});
    setCustomDates([]);
    setDateOverrides({});
    setHistory([]);
    setActiveTurn(1);
    setConfig(DEFAULT_CONFIG);
    notify('Вы вышли из аккаунта');
  };

  const baseDates = firebaseCatalogDates || INITIAL_DATES;
  const allDates = useMemo(() => {
    const ticketByTitle = new Map();
    sentTickets.forEach((t) => {
      const key = String(t.title || '').trim().toLowerCase();
      if (key) ticketByTitle.set(key, t);
    });

    // Preserve the original real invitation for "Ужин со стейками"
    ticketByTitle.set('ужин со стейками', {
      id: '1',
      num: 1,
      title: 'Ужин со стейками',
      when: 'В это воскресенье, 20:00',
      place: 'Fuller’s Botanical Garden, ул.Бухар жырау 28Б',
      note: 'Не знаю, какую историю приготовила нам жизнь, но мне уже нравится её первая страница <3',
      envelopeUrl:
        'https://rocketteka.github.io/date-saloon/#ticket=eyJ0aXRsZSI6ItCj0LbQuNC9INGB0L4g0YHRgtC10LnQutCw0LzQuCIsInN1YnRpdGxlIjoi0J_RgNC40LPQu9GD0YjRkdC90L3Ri9C5INGB0LLQtdGCLCDQu9GO0LHQuNC80YvQtSDQsdC70Y7QtNCwINCyINGB0YLQvtC7INC4INC00L7Qu9Cz0LjQtSDRgtC-0YHRgtGLIiwid2hlbiI6ItCSINGN0YLQviDQstC-0YHQutGA0LXRgdC10L3RjNC1LCAyMDowMCIsInBsYWNlIjoiRnVsbGVy4oCZcyBCb3RhbmljYWwgR2FyZGVuLCDRg9C7LtCR0YPRhdCw0YAg0LbRi9GA0LDRgyAyONCRIiwibm90ZSI6ItCd0LUg0LfQvdCw0Y4sINC60LDQutGD0Y4g0LjRgdGC0L7RgNC40Y4g0L_RgNC40LPQvtGC0L7QstC40LvQsCDQvdCw0Lwg0LbQuNC30L3RjCwg0L3QviDQvNC90LUg0YPQttC1INC90YDQsNCy0LjRgtGB0Y8g0LXRkSDQv9C10YDQstCw0Y8g0YHRgtGA0LDQvdC40YbQsCA8MyIsInAxIjoiS3VhbnlzaCIsInAyIjoiQXN5bGEifQ',
      completedAt: '2026-12-06T15:00:00.000Z',
    });

    const mergeOverride = (d) => {
      const override = dateOverrides[d.id];
      const merged = override ? { ...d, ...override } : { ...d };
      const titleKey = String(merged.title || '').trim().toLowerCase();
      const matchedTicket = ticketByTitle.get(titleKey);

      if (matchedTicket) {
        merged.sentTicket = matchedTicket;
        if (override?.completed !== false) {
          merged.completed = true;
          if (!merged.completedAt) {
            if (matchedTicket.completedAt) {
              merged.completedAt = matchedTicket.completedAt;
            } else if (matchedTicket.createdAt?.toDate) {
              merged.completedAt = matchedTicket.createdAt.toDate().toISOString();
            }
          }
        }
      }

      if (merged.isCustom && merged.ownerUid) {
        const isFromPartner2 =
          (couplePartnerUid && merged.ownerUid === couplePartnerUid) ||
          (coupleOwnerUid && merged.ownerUid !== coupleOwnerUid);
        return {
          ...merged,
          addedByRole: isFromPartner2 ? 2 : 1,
          addedByName: isFromPartner2 ? config.partner2Name : config.partner1Name,
        };
      }
      return merged;
    };
    return [...customDates.map(mergeOverride), ...baseDates.map(mergeOverride)];
  }, [
    customDates,
    baseDates,
    dateOverrides,
    sentTickets,
    coupleOwnerUid,
    couplePartnerUid,
    config.partner1Name,
    config.partner2Name,
  ]);

  const markDateCompleted = (dateId) => {
    if (!dateId) return;
    setDateOverrides((prev) => {
      if (prev[dateId]?.completed) return prev;
      const nextOverrides = {
        ...prev,
        [dateId]: {
          ...(prev[dateId] || {}),
          completed: true,
          completedAt: new Date().toISOString(),
        },
      };
      syncCouplePatch({ dateOverrides: nextOverrides });
      return nextOverrides;
    });
  };

  const unmarkDateCompleted = (dateId) => {
    if (!dateId) return;
    setDateOverrides((prev) => {
      if (!prev[dateId]?.completed) return prev;
      const nextEntry = { ...prev[dateId], completed: false, completedAt: '' };
      const nextOverrides = { ...prev, [dateId]: nextEntry };
      syncCouplePatch({ dateOverrides: nextOverrides });
      return nextOverrides;
    });
    notify('Свидание возвращено в активные ♥');
  };

  const completedDates = useMemo(() => {
    return allDates
      .filter((d) => d.completed)
      .sort((a, b) => String(b.completedAt || '').localeCompare(String(a.completedAt || '')));
  }, [allDates]);

  const unreadTamaCount = useMemo(() => {
    const list = Array.isArray(tamagotchi?.history) ? tamagotchi.history : [];
    if (list.length === 0) return 0;
    return list.filter((ev) => {
      if (!ev?.at) return false;
      if (tamaSeenAt && ev.at <= tamaSeenAt) return false;
      return ev.actorRole !== partnerRole;
    }).length;
  }, [tamagotchi, tamaSeenAt, partnerRole]);

  useEffect(() => {
    if (activeTab !== 'tamagotchi') return;
    const list = Array.isArray(tamagotchi?.history) ? tamagotchi.history : [];
    const latest = list[0]?.at || new Date().toISOString();
    if (!tamaSeenAt || latest > tamaSeenAt) {
      setTamaSeenAt(latest);
      try {
        localStorage.setItem('asyla_tama_seen_at', latest);
      } catch {}
    }
  }, [activeTab, tamagotchi, tamaSeenAt]);

  const filteredDates = useMemo(() => {
    return allDates.filter((d) => {
      if (categoryFilter !== 'all' && d.category !== categoryFilter) return false;
      if (budgetFilter !== 'any' && String(d.budget) !== String(budgetFilter)) return false;
      if (settingFilter !== 'any' && d.setting !== settingFilter) return false;
      if (energyFilter !== 'any' && d.energy !== energyFilter) return false;
      return true;
    });
  }, [allDates, categoryFilter, budgetFilter, settingFilter, energyFilter]);

  const savedMatchesMap = dateOverrides._savedMatches || {};
  const matchHistoryList = Array.isArray(dateOverrides._matchHistory)
    ? dateOverrides._matchHistory
    : [];

  const matches = useMemo(() => {
    const isPositive = (v) => v === 'yes' || v === 'super';
    const dateById = new Map(allDates.map((d) => [d.id, d]));

    // Build append-only list from _matchHistory (preserves every match with its own matchId & date)
    const historyCards = matchHistoryList
      .map((entry) => {
        const card = dateById.get(entry.dateId);
        if (!card) return null;
        return {
          ...card,
          matchKey: `m_${entry.matchId}_${entry.dateId}`,
          matchId: entry.matchId,
          matchedAt: entry.matchedAt || '',
          score: Number(entry.score || 2),
          bothSuper: Boolean(entry.bothSuper),
          anySuper: Boolean(entry.anySuper),
        };
      })
      .filter(Boolean);

    const inHistoryDateIds = new Set(matchHistoryList.map((e) => e.dateId));

    // Include any live/legacy matches not yet in _matchHistory
    const extraCards = allDates
      .filter(
        (d) =>
          !inHistoryDateIds.has(d.id) &&
          ((isPositive(votesP1[d.id]) && isPositive(votesP2[d.id])) ||
            Boolean(savedMatchesMap[d.id]))
      )
      .map((d, idx) => {
        const liveMatch = isPositive(votesP1[d.id]) && isPositive(votesP2[d.id]);
        const saved = savedMatchesMap[d.id];
        return {
          ...d,
          matchKey: `legacy_${d.id}`,
          matchId: matchHistoryList.length + idx + 1,
          matchedAt: saved?.matchedAt || '',
          score: liveMatch
            ? (votesP1[d.id] === 'super' ? 2 : 1) + (votesP2[d.id] === 'super' ? 2 : 1)
            : Number(saved?.score || 2),
          bothSuper: liveMatch
            ? votesP1[d.id] === 'super' && votesP2[d.id] === 'super'
            : Boolean(saved?.bothSuper),
          anySuper: liveMatch
            ? votesP1[d.id] === 'super' || votesP2[d.id] === 'super'
            : Boolean(saved?.anySuper),
        };
      });

    return [...historyCards, ...extraCards].sort((a, b) => {
      if (Boolean(a.completed) !== Boolean(b.completed)) {
        return a.completed ? 1 : -1;
      }
      return (b.matchId || 0) - (a.matchId || 0);
    });
  }, [allDates, votesP1, votesP2, savedMatchesMap, matchHistoryList]);

  const persistMatchIfNeeded = (dateId, p1Choice, p2Choice) => {
    const isPos = (v) => v === 'yes' || v === 'super';
    if (!isPos(p1Choice) || !isPos(p2Choice)) return;
    const score = (p1Choice === 'super' ? 2 : 1) + (p2Choice === 'super' ? 2 : 1);
    const nowIso = new Date().toISOString();

    const currentHistory = Array.isArray(dateOverrides._matchHistory)
      ? dateOverrides._matchHistory
      : [];
    const maxId = currentHistory.reduce((acc, e) => Math.max(acc, Number(e.matchId || 0)), 0);
    const nextEntry = {
      matchId: maxId + 1,
      dateId,
      score,
      bothSuper: p1Choice === 'super' && p2Choice === 'super',
      anySuper: p1Choice === 'super' || p2Choice === 'super',
      matchedAt: nowIso,
    };

    const nextHistory = [...currentHistory, nextEntry];
    const nextSaved = {
      ...(dateOverrides._savedMatches || {}),
      [dateId]: {
        score,
        bothSuper: nextEntry.bothSuper,
        anySuper: nextEntry.anySuper,
        matchedAt: nowIso,
      },
    };
    const nextOverrides = {
      ...dateOverrides,
      _savedMatches: nextSaved,
      _matchHistory: nextHistory,
    };
    setDateOverrides(nextOverrides);
    syncCouplePatch({ dateOverrides: nextOverrides });
  };

  const handleVote = (turn, dateId, choice) => {
    setHistory((prev) => [...prev, { turn, dateId }]);
    const isPos = (v) => v === 'yes' || v === 'super';
    if (turn === 1) {
      const nextP1 = { ...votesP1, [dateId]: choice };
      setVotesP1(nextP1);
      syncCouplePatch({ votesP1: nextP1 });
      const p2Choice = votesP2[dateId];
      if (isPos(choice) && isPos(p2Choice)) {
        persistMatchIfNeeded(dateId, choice, p2Choice);
        confetti({
          particleCount: choice === 'super' || p2Choice === 'super' ? 75 : 42,
          spread: 70,
          origin: { y: 0.65 },
          colors: ['#6b2433', '#c86d5b', '#c99449', '#52735e'],
        });
        notify('У вас совпадение! ♥');
      }
    } else {
      const nextP2 = { ...votesP2, [dateId]: choice };
      setVotesP2(nextP2);
      syncCouplePatch({ votesP2: nextP2 });
      const p1Choice = votesP1[dateId];
      if (isPos(choice) && isPos(p1Choice)) {
        persistMatchIfNeeded(dateId, p1Choice, choice);
        confetti({
          particleCount: choice === 'super' || p1Choice === 'super' ? 75 : 42,
          spread: 70,
          origin: { y: 0.65 },
          colors: ['#6b2433', '#c86d5b', '#c99449', '#52735e'],
        });
        notify('У вас совпадение! ♥');
      }
    }
  };

  const handleUndo = () => {
    const last = [...history].reverse().find((h) => h.turn === activeTurn);
    if (!last) return;
    setHistory((prev) => {
      const idx = prev.lastIndexOf(last);
      return idx >= 0 ? [...prev.slice(0, idx), ...prev.slice(idx + 1)] : prev;
    });
    if (activeTurn === 1) {
      const copy = { ...votesP1 };
      delete copy[last.dateId];
      setVotesP1(copy);
      syncCouplePatch({ votesP1: copy });
    } else {
      const copy = { ...votesP2 };
      delete copy[last.dateId];
      setVotesP2(copy);
      syncCouplePatch({ votesP2: copy });
    }
  };

  const handleCopyShareLink = async () => {
    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    let shareUrl = '';
    if (isFirebaseConfigured && activeCoupleId) {
      shareUrl = `${baseUrl}#c=${activeCoupleId}`;
    } else {
      const payload = encodeSharePayload({
        config,
        customDates,
        votesP1,
        votesP2,
      });
      shareUrl = `${baseUrl}#s=${payload}`;
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      notify(`Ссылка скопирована! Отправь её ${config.partner2Name}`);
    } catch {
      window.location.hash = isFirebaseConfigured && activeCoupleId
        ? `c=${activeCoupleId}`
        : shareUrl.split('#')[1];
      notify('Ссылка обновлена в адресной строке — скопируй её из браузера');
    }
  };

  const handleResetSession = () => {
    // Never overwrite _matchHistory — only clear current swipe votes so new matches continue by ID (#1, #2, #3...)
    setVotesP1({});
    setVotesP2({});
    setHistory([]);
    setActiveTurn(1);
    syncCouplePatch({
      votesP1: {},
      votesP2: {},
      activeTurn: 1,
    });
    if (window.location.hash && !isFirebaseConfigured) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    notify('Свайпы сброшены — прежние совпадения сохранены, новые продолжат список по ID ♥');
  };

  const toggleQuickLike = (dateId) => {
    const isPartnerTwo = partnerRole === 2;
    const sourceVotes = isPartnerTwo ? votesP2 : votesP1;
    const current = sourceVotes[dateId];
    const next = current === 'yes' || current === 'super' ? undefined : 'yes';
    const copy = { ...sourceVotes };
    if (next) copy[dateId] = next;
    else delete copy[dateId];
    if (isPartnerTwo) {
      setVotesP2(copy);
      syncCouplePatch({ votesP2: copy });
    } else {
      setVotesP1(copy);
      syncCouplePatch({ votesP1: copy });
    }
  };

  const resetFilters = () => {
    setCategoryFilter('all');
    setBudgetFilter('any');
    setSettingFilter('any');
    setEnergyFilter('any');
  };

  const hasActiveFilters =
    categoryFilter !== 'all' ||
    budgetFilter !== 'any' ||
    settingFilter !== 'any' ||
    energyFilter !== 'any';

  const handleDownloadBackup = () => {
    const stripDerived = ({ addedByRole, addedByName, sentTicket, completed, completedAt, ...rest }) => {
      const out = { ...rest };
      if (out.createdAt?.toDate) out.createdAt = out.createdAt.toDate().toISOString();
      if (out.updatedAt?.toDate) out.updatedAt = out.updatedAt.toDate().toISOString();
      return out;
    };
    const payload = {
      app: 'Asyla',
      version: APP_VERSION,
      exportedAt: new Date().toISOString(),
      config,
      votesP1,
      votesP2,
      dateOverrides,
      tamagotchi,
      customDates: customDates.map(stripDerived),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `asyla-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Резервная копия скачана (.json) ♥');
  };

  const handleRestoreBackup = async (file) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || parsed.app !== 'Asyla') {
        notify('Это не файл резервной копии Asyla.');
        return;
      }
      const backupDates = Array.isArray(parsed.customDates) ? parsed.customDates : [];
      const ok = window.confirm(
        `Восстановить данные из копии от ${parsed.exportedAt ? new Date(parsed.exportedAt).toLocaleString('ru-RU') : 'неизвестной даты'}?\n\n` +
          `Карточек свиданий в копии: ${backupDates.length}.\n` +
          'Голоса, совпадения, фильмы, Wish list и Тамагочи будут заменены данными из файла. Текущие карточки не удаляются.'
      );
      if (!ok) return;

      const patch = {};
      if (parsed.config && typeof parsed.config === 'object') {
        const nextCfg = { ...DEFAULT_CONFIG, ...parsed.config };
        setConfig(nextCfg);
        patch.config = nextCfg;
      }
      if (parsed.votesP1 && typeof parsed.votesP1 === 'object') {
        setVotesP1(parsed.votesP1);
        patch.votesP1 = parsed.votesP1;
      }
      if (parsed.votesP2 && typeof parsed.votesP2 === 'object') {
        setVotesP2(parsed.votesP2);
        patch.votesP2 = parsed.votesP2;
      }
      if (parsed.dateOverrides && typeof parsed.dateOverrides === 'object') {
        setDateOverrides(parsed.dateOverrides);
        patch.dateOverrides = parsed.dateOverrides;
      }
      if (parsed.tamagotchi && typeof parsed.tamagotchi === 'object') {
        setTamagotchi(parsed.tamagotchi);
        patch.tamagotchi = parsed.tamagotchi;
      }
      if (backupDates.length > 0) {
        if (isFirebaseConfigured && currentAccount?.uid) {
          const existingIds = customDates.map((d) => d.id);
          const res = await restoreCustomDatesToFirestore(
            backupDates,
            currentAccount.uid,
            activeCoupleId,
            existingIds
          );
          notify(
            `Карточки: восстановлено ${res.created}, обновлено ${res.updated}` +
              (res.failed ? `, ошибок ${res.failed}` : '')
          );
        } else {
          setCustomDates((prev) => {
            const map = new Map(prev.map((d) => [d.id, d]));
            backupDates.forEach((d) => d?.id && map.set(d.id, { ...map.get(d.id), ...d }));
            return Array.from(map.values());
          });
        }
      }
      if (Object.keys(patch).length > 0) {
        syncCouplePatch(patch);
      }
      setShowChangelog(false);
      setTimeout(() => notify('Данные успешно восстановлены из резервной копии ♥'), 2500);
    } catch {
      notify('Не удалось прочитать файл резервной копии.');
    }
  };

  if (shortTicketLoading) {
    return (
      <div className="env-page">
        <div className="grain-overlay" />
        <div className="env-stage-wrap">
          <p className="env-sub">Открываем конверт-приглашение...</p>
        </div>
      </div>
    );
  }

  if (shortTicketError) {
    return (
      <div className="env-page">
        <div className="grain-overlay" />
        <div className="env-stage-wrap">
          <h1 className="env-heading">Конверт не найден</h1>
          <p className="env-sub">
            Проверь ссылку на приглашение или попроси отправить её ещё раз.
          </p>
        </div>
      </div>
    );
  }

  if (sharedTicket) {
    return <EnvelopeTicketView ticket={sharedTicket} />;
  }

  if (!hydrated) return null;

  if ((!isSharedVisit && !currentAccount) || showTourReplay) {
    return (
      <>
        <div className="grain-overlay" />
        <OnboardingWizard
          initialAccount={
            currentAccount
              ? { ...currentAccount, config, defaultCategory: categoryFilter, defaultBudget: budgetFilter }
              : { config }
          }
          isTourReplay={showTourReplay}
          startAtStep={onboardingStepOverride}
          inviteCodeFromUrl={pendingInviteCode}
          onComplete={handleOnboardingComplete}
          onJoinByInvite={handleJoinByInvite}
          onLoginExisting={handleLoginExisting}
          onCloseReplay={() => setShowTourReplay(false)}
        />
        {showChangelog && (
        <ChangelogModal
          version={APP_VERSION}
          buildDate={APP_BUILD_DATE}
          entries={CHANGELOG_ENTRIES}
          onDownloadBackup={handleDownloadBackup}
          onRestoreBackup={handleRestoreBackup}
          onClose={() => setShowChangelog(false)}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
      </>
    );
  }

  return (
    <>
      <div className="grain-overlay" />
      <div className="app-shell">
        <header className="topbar">
          <div className="brand">
            <span className="brand-mark">Asyla</span>
            <span className="brand-sub">Ателье свиданий</span>
          </div>

          <nav className="nav-pills" aria-label="Разделы">
            <button
              type="button"
              className={`nav-pill ${activeTab === 'swipe' ? 'active' : ''}`}
              onClick={() => setActiveTab('swipe')}
            >
              <Layers size={15} />
              Выбрать вдвоём
            </button>
            <button
              type="button"
              className={`nav-pill ${activeTab === 'catalog' ? 'active' : ''}`}
              onClick={() => setActiveTab('catalog')}
            >
              <Sparkles size={15} />
              Каталог ({allDates.length})
            </button>
            <button
              type="button"
              className={`nav-pill ${activeTab === 'matches' ? 'active' : ''}`}
              onClick={() => setActiveTab('matches')}
            >
              <Heart size={15} />
              Совпадения
              {matches.length > 0 && <span className="nav-badge">{matches.length}</span>}
            </button>
            <button
              type="button"
              className={`nav-pill ${activeTab === 'surprise' ? 'active' : ''}`}
              onClick={() => setActiveTab('surprise')}
            >
              <Dices size={15} />
              Колесо и сюрприз
            </button>
            <button
              type="button"
              className={`nav-pill ${activeTab === 'tamagotchi' ? 'active' : ''}`}
              onClick={() => setActiveTab('tamagotchi')}
            >
              <Cat size={15} />
              Тамагочи
              {unreadTamaCount > 0 && (
                <span className="nav-badge">{unreadTamaCount}</span>
              )}
            </button>
            <button
              type="button"
              className={`nav-pill ${activeTab === 'visited' ? 'active' : ''}`}
              onClick={() => setActiveTab('visited')}
            >
              <CheckCircle2 size={15} />
              Уже сходили
              {completedDates.length > 0 && (
                <span className="nav-badge">{completedDates.length}</span>
              )}
            </button>
            <button
              type="button"
              className={`nav-pill ${activeTab === 'music' ? 'active' : ''}`}
              onClick={() => setActiveTab('music')}
            >
              <Music2 size={15} />
              Наши песни
            </button>
            <button
              type="button"
              className={`nav-pill ${activeTab === 'movies' ? 'active' : ''}`}
              onClick={() => setActiveTab('movies')}
            >
              <Film size={15} />
              Наши фильмы
            </button>
            <button
              type="button"
              className={`nav-pill ${activeTab === 'wishlist' ? 'active' : ''}`}
              onClick={() => setActiveTab('wishlist')}
            >
              <Gift size={15} />
              Wish list
            </button>
          </nav>

          <button
            type="button"
            className="couple-chip"
            onClick={() => setShowSettings(true)}
            title="Аккаунт Gmail и настройки пары"
          >
            {currentAccount?.email ? (
              <span className="account-avatar-mini">
                {currentAccount.email.slice(0, 1).toUpperCase()}
              </span>
            ) : (
              <Settings2 size={15} color="#6b2433" />
            )}
            <span>
              {config.partner1Name} ♥ {config.partner2Name}
            </span>
          </button>
        </header>

        {/* Hero Section (only on "Выбрать вдвоём" tab) */}
        {activeTab === 'swipe' && (
          <section className="hero-banner">
          <div>
            <div className="hero-kicker">
              <Sparkles size={14} style={{ flexShrink: 0 }} /> Где свидание? Что за свидание? Зачем свидание? — Дракс
            </div>
            <h1 className="hero-title">
              Куда пойдём на <em>наше</em> следующее свидание?
            </h1>
            <p className="hero-desc">
              Свайпайте карточки как в любимом журнале: каждый отмечает, что откликается, а сайт бережно показывает только те идеи, где вы оба сказали «да».
            </p>
            <div className="hero-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={() => setShowQuizModal(true)}
              >
                <SlidersHorizontal size={16} />
                Быстрый подбор по настроению
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setShowAddModal(true)}
              >
                <Plus size={16} />
                Добавить свою идею
              </button>
            </div>
          </div>

          <div className="hero-modes-card">
            <button
              type="button"
              className={`mode-row ${playMode === 'same-device' ? 'selected' : ''}`}
              onClick={() => {
                setPlayMode('same-device');
                setActiveTab('swipe');
                syncCouplePatch({ playMode: 'same-device' });
              }}
            >
              <div className="mode-icon">
                <Smartphone size={18} />
              </div>
              <div>
                <strong>На одном экране</strong>
                <span>Сначала выбирает {config.partner1Name}, затем экран скрывает ответы — ход переходит к {config.partner2Name}.</span>
              </div>
            </button>

            <button
              type="button"
              className={`mode-row ${playMode === 'link-share' ? 'selected' : ''}`}
              onClick={() => {
                const myTurn = partnerRole === 2 ? 2 : 1;
                setPlayMode('link-share');
                setActiveTurn(myTurn);
                setActiveTab('swipe');
                syncCouplePatch({ playMode: 'link-share' });
              }}
            >
              <div className="mode-icon">
                <Send size={17} />
              </div>
              <div>
                <strong>Отправить ссылкой в мессенджер</strong>
                <span>Отметь варианты и скопируй персональную ссылку ({config.partner2Name}).</span>
              </div>
            </button>
          </div>
        </section>
        )}

        {/* Filter Strip */}
        {activeTab !== 'matches' && activeTab !== 'tamagotchi' && activeTab !== 'visited' && activeTab !== 'music' && activeTab !== 'movies' && activeTab !== 'wishlist' && (
          <div className="filter-strip">
            <div className="chip-group">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`filter-chip ${categoryFilter === cat.id ? 'active' : ''}`}
                  onClick={() => setCategoryFilter(cat.id)}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="chip-group">
              {[
                ['any', 'Любой бюджет'],
                ['1', 'Лёгкий'],
                ['2', 'Средний'],
                ['3', 'Особый'],
              ].map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  className={`filter-chip ${budgetFilter === val ? 'active' : ''}`}
                  onClick={() => setBudgetFilter(val)}
                >
                  {label}
                </button>
              ))}

              {hasActiveFilters && (
                <button type="button" className="mini-btn" onClick={resetFilters}>
                  Сбросить фильтры
                </button>
              )}
            </div>
          </div>
        )}

        {/* TAB 1: Dual Swipe */}
        {activeTab === 'swipe' && (
          <SwipeDeck
            dates={filteredDates.filter((d) => !d.completed)}
            config={config}
            votesP1={votesP1}
            votesP2={votesP2}
            activeTurn={activeTurn}
            playMode={playMode}
            onChangeTurn={(turn) => {
              setActiveTurn(turn);
              syncCouplePatch({ activeTurn: turn });
            }}
            onVote={handleVote}
            onUndo={handleUndo}
            onPassDevice={() => {
              setActiveTurn(2);
              syncCouplePatch({ activeTurn: 2 });
            }}
            onResetSession={handleResetSession}
            onCopyShareLink={handleCopyShareLink}
            onOpenMatches={() => setActiveTab('matches')}
            onPickSingleDate={(d) => setTicketDate(d)}
          />
        )}

        {/* TAB 2: Editorial Catalog */}
        {activeTab === 'catalog' && (
          <section>
            <div className="matches-header">
              <div>
                <h2 className="section-heading">Коллекция идей</h2>
                <p className="section-sub">
                  Листайте вместе за чаем, добавляйте свои любимые места и оформляйте приглашения в один клик.
                </p>
              </div>
              <button type="button" className="btn-primary" onClick={() => setShowAddModal(true)}>
                <Plus size={16} />
                Своя идея
              </button>
            </div>

            <div className="chip-group" style={{ marginBottom: 16 }}>
              {[
                ['all', 'Все карточки'],
                ['p2', `От ${config.partner2Name}`],
                ['p1', `От ${config.partner1Name}`],
                ['system', 'Базовые'],
              ].map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  className={`filter-chip ${authorFilter === val ? 'active' : ''}`}
                  onClick={() => setAuthorFilter(val)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="catalog-grid">
              {filteredDates
                .filter((item) => {
                  if (authorFilter === 'p1') return item.addedByRole === 1;
                  if (authorFilter === 'p2') return item.addedByRole === 2;
                  if (authorFilter === 'system') return !item.isCustom;
                  return true;
                })
                .map((item) => {
                const activeLikesMap = partnerRole === 2 ? votesP2 : votesP1;
                const isLoved = activeLikesMap[item.id] === 'yes' || activeLikesMap[item.id] === 'super';
                return (
                  <article
                    className={`catalog-card ${item.completed ? 'is-completed' : ''}`}
                    key={item.id}
                  >
                    <DateArtwork
                      theme={item.artTheme}
                      imageUrl={item.imageUrl}
                      sourceUrl={item.sourceUrl}
                    />
                    <div className="catalog-card-body">
                      <div className="card-meta-row">
                        {item.addedByName && (
                          <span
                            className="meta-pill"
                            style={{
                              background:
                                item.addedByRole === 2
                                  ? 'linear-gradient(135deg, #d84b7a 0%, #f07ea5 100%)'
                                  : 'linear-gradient(135deg, #6b2433 0%, #9b3b52 100%)',
                              color: '#fff',
                              borderColor: 'transparent',
                            }}
                          >
                            От {item.addedByName} {item.addedByRole === 2 ? '♥' : '✦'}
                          </span>
                        )}
                        <span className="meta-pill accent">
                          {CATEGORIES.find((c) => c.id === item.category)?.label}
                        </span>
                        <span className="meta-pill">{BUDGET_SYMBOLS[item.budget]}</span>
                        <span className="meta-pill">{item.duration}</span>
                      </div>
                      <h3>{item.title}</h3>
                      <p className="card-subtitle">{item.subtitle}</p>
                      <p className="card-desc">{item.description}</p>
                      {item.secretTouch && (
                        <div className="card-secret-tip">
                          <strong>Штрих:</strong> {item.secretTouch}
                        </div>
                      )}

                      <div className="catalog-card-actions">
                        <button
                          type="button"
                          className={`mini-btn ${isLoved ? 'loved' : ''}`}
                          onClick={() => toggleQuickLike(item.id)}
                        >
                          <Heart size={14} fill={isLoved ? 'currentColor' : 'none'} />
                          {isLoved ? 'В избранном' : 'Нравится'}
                        </button>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="mini-btn"
                            title="Редактировать идею"
                            aria-label={`Редактировать «${item.title}»`}
                            onClick={() => setEditingDate(item)}
                          >
                            <Pencil size={14} />
                          </button>
                          {item.isCustom && (
                            <button
                              type="button"
                              className="mini-btn"
                              title="Удалить свою идею"
                              onClick={() => {
                                setCustomDates((prev) => prev.filter((c) => c.id !== item.id));
                                if (isFirebaseConfigured) {
                                  deleteDateFromFirestore(item.id).catch(() => {});
                                }
                              }}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                          <button
                            type="button"
                            className="mini-btn"
                            disabled={Boolean(item.completed)}
                            onClick={() => setTicketDate(item)}
                          >
                            <Ticket size={14} />
                            {item.completed ? 'Сходили ✓' : 'Билет'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 3: Matches */}
        {activeTab === 'matches' && (
          <section>
            <div className="matches-header">
              <div>
                <h2 className="section-heading">Ваши совпадения</h2>
                <p className="section-sub">
                  Свидания, которые выбрали и {config.partner1Name}, и {config.partner2Name}. Выше всех — варианты со звёздочкой!
                </p>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button type="button" className="btn-secondary" onClick={handleCopyShareLink}>
                  <Send size={15} />
                  Поделиться результатом
                </button>
                <button type="button" className="btn-primary" onClick={() => setActiveTab('swipe')}>
                  Вернуться к карточкам
                </button>
              </div>
            </div>

            {matches.length === 0 ? (
              <div className="panel-card" style={{ textAlign: 'center', padding: '48px 24px' }}>
                <Heart size={36} color="#c86d5b" style={{ marginBottom: 10 }} />
                <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: 30, margin: '0 0 8px' }}>
                  Пока нет общих мэтчей
                </h3>
                <p className="section-sub" style={{ maxWidth: 440, margin: '0 auto 20px' }}>
                  Чтобы здесь появились совпадения, сначала оба партнёра должны проголосовать за карточки в разделе «Выбрать вдвоём».
                </p>
                <button type="button" className="btn-primary" onClick={() => setActiveTab('swipe')}>
                  Перейти к выбору
                </button>
              </div>
            ) : (
              <div className="catalog-grid">
                {matches.map((item) => {
                  const matchDateLabel = item.matchedAt
                    ? new Date(item.matchedAt).toLocaleDateString('ru-RU', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : '';
                  return (
                  <article
                    className={`catalog-card ${item.completed ? 'is-completed' : ''}`}
                    key={item.matchKey || item.id}
                  >
                    <DateArtwork
                      theme={item.artTheme}
                      imageUrl={item.imageUrl}
                      sourceUrl={item.sourceUrl}
                    />
                    <div className="catalog-card-body">
                      <div className="card-meta-row">
                        <span className="meta-pill accent">
                          #{item.matchId}{matchDateLabel ? ` · ${matchDateLabel}` : ''}
                        </span>
                        <span className={`match-badge ${item.anySuper ? 'super' : ''}`}>
                          {item.bothSuper ? (
                            <>
                              <Star size={13} fill="currentColor" /> Идеальный мэтч ★★
                            </>
                          ) : item.anySuper ? (
                            <>
                              <Star size={13} fill="currentColor" /> Супер-мэтч ★
                            </>
                          ) : (
                            <>
                              <Heart size={13} fill="currentColor" /> Оба хотят
                            </>
                          )}
                        </span>
                        <span className="meta-pill">{BUDGET_SYMBOLS[item.budget]}</span>
                      </div>
                      <h3>{item.title}</h3>
                      <p className="card-subtitle">{item.subtitle}</p>
                      <p className="card-desc">{item.description}</p>
                      <div className="catalog-card-actions">
                        <span style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                          Лучше всего: {item.bestTime}
                        </span>
                        <button
                          type="button"
                          className="btn-primary"
                          style={{ padding: '8px 14px', fontSize: 13 }}
                          disabled={Boolean(item.completed)}
                          onClick={() => setTicketDate(item)}
                        >
                          <Ticket size={14} />
                          {item.completed ? 'Уже сходили ✓' : 'Идём сюда!'}
                        </button>
                      </div>
                    </div>
                  </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 4: Wheel & Scratch Card */}
        {activeTab === 'surprise' && (
          <RouletteAndScratch
            dates={filteredDates.filter((d) => !d.completed)}
            config={config}
            onSelectForTicket={(item) => setTicketDate(item)}
            onEditSecret={() => setShowSettings(true)}
          />
        )}

        {/* TAB 5: Partner Tamagotchi */}
        {activeTab === 'tamagotchi' && (
          <TamagotchiView
            config={config}
            partnerRole={partnerRole}
            tamagotchi={tamagotchi}
            onUpdateTamagotchi={(next) => {
              setTamagotchi(next);
              syncCouplePatch({ tamagotchi: next });
            }}
            onNotify={notify}
          />
        )}

        {/* TAB 6: Visited / Completed Dates */}
        {activeTab === 'visited' && (
          <section>
            <div className="matches-header">
              <div>
                <h2 className="section-heading">Куда уже сходили</h2>
                <p className="section-sub">
                  Ваша коллекция проведённых свиданий и отправленных приглашений ♥
                </p>
              </div>
              <button type="button" className="btn-primary" onClick={() => setActiveTab('matches')}>
                Выбрать следующее
              </button>
            </div>

            {completedDates.length === 0 ? (
              <div className="panel-card" style={{ textAlign: 'center', padding: '48px 24px' }}>
                <CheckCircle2 size={36} color="#c86d5b" style={{ marginBottom: 10 }} />
                <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: 30, margin: '0 0 8px' }}>
                  Пока здесь пусто
                </h3>
                <p className="section-sub" style={{ maxWidth: 440, margin: '0 auto 20px' }}>
                  Как только вы выберете свидание и отправите билет-приглашение, оно автоматически появится в вашей истории.
                </p>
                <button type="button" className="btn-primary" onClick={() => setActiveTab('matches')}>
                  Перейти к совпадениям
                </button>
              </div>
            ) : (
              <div className="catalog-grid">
                {completedDates.map((item) => {
                  const visitedDateLabel = item.completedAt
                    ? new Date(item.completedAt).toLocaleDateString('ru-RU', {
                        day: 'numeric',
                        month: 'long',
                      })
                    : '';
                  return (
                    <article className="catalog-card" key={item.id}>
                      <DateArtwork
                        theme={item.artTheme}
                        imageUrl={item.imageUrl}
                        sourceUrl={item.sourceUrl}
                      />
                      <div className="catalog-card-body">
                        <div className="card-meta-row">
                          <span className="meta-pill accent">
                            ✓ Сходили{visitedDateLabel ? ` · ${visitedDateLabel}` : ''}
                          </span>
                          <span className="meta-pill">{BUDGET_SYMBOLS[item.budget]}</span>
                        </div>
                        <h3>{item.title}</h3>
                        <p className="card-subtitle">{item.subtitle}</p>
                        <p className="card-desc">{item.description}</p>
                        {item.sentTicket && (
                          <div className="card-secret-tip" style={{ marginBottom: 12 }}>
                            <div>
                              <strong>Приглашение #{item.sentTicket.num || item.sentTicket.id}:</strong>{' '}
                              {[item.sentTicket.when, item.sentTicket.place].filter(Boolean).join(' · ')}
                            </div>
                            {item.sentTicket.note && (
                              <div style={{ marginTop: 4, fontStyle: 'italic' }}>
                                «{item.sentTicket.note}»
                              </div>
                            )}
                          </div>
                        )}
                        <div className="catalog-card-actions">
                          {item.sentTicket && (
                            <a
                              href={
                                item.sentTicket.envelopeUrl ||
                                `${window.location.origin}${window.location.pathname}#t=${item.sentTicket.num || item.sentTicket.id}`
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mini-btn"
                              style={{ textDecoration: 'none' }}
                            >
                              <Ticket size={14} />
                              Открыть конверт
                            </a>
                          )}
                          <button
                            type="button"
                            className="mini-btn"
                            onClick={() => unmarkDateCompleted(item.id)}
                          >
                            <RotateCcw size={14} />
                            Повторить снова
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 7: Our Songs / Spotify */}
        {activeTab === 'music' && (
          <SpotifyPlaylistsBlock
            config={config}
            spotifyData={dateOverrides._spotify || {}}
            onSaveSpotify={(nextSpotify) => {
              const nextOverrides = {
                ...dateOverrides,
                _spotify: nextSpotify,
              };
              setDateOverrides(nextOverrides);
              syncCouplePatch({ dateOverrides: nextOverrides });
            }}
            onNotify={notify}
          />
        )}

        {/* TAB 8: Our Movies (Swipe & His/Her Lists) */}
        {activeTab === 'movies' && (
          <MoviesView
            config={config}
            partnerRole={partnerRole}
            moviesData={dateOverrides._movies || {}}
            onSaveMovies={(nextMovies) => {
              const nextOverrides = {
                ...dateOverrides,
                _movies: nextMovies,
              };
              setDateOverrides(nextOverrides);
              syncCouplePatch({ dateOverrides: nextOverrides });
            }}
            onNotify={notify}
          />
        )}

        {/* TAB 9: Wish list */}
        {activeTab === 'wishlist' && (
          <WishlistView
            config={config}
            partnerRole={partnerRole}
            wishlistData={dateOverrides._wishlist || {}}
            onSaveWishlist={(nextWishlist) => {
              const nextOverrides = {
                ...dateOverrides,
                _wishlist: nextWishlist,
              };
              setDateOverrides(nextOverrides);
              syncCouplePatch({ dateOverrides: nextOverrides });
            }}
            onNotify={notify}
          />
        )}

        <footer className="app-footer">
          <button
            type="button"
            className="footer-version-btn"
            onClick={() => setShowChangelog(true)}
            title="Посмотреть историю обновлений"
          >
            <Sparkles size={13} />
            <span>Asyla · {APP_VERSION}</span>
            <span className="footer-dot">·</span>
            <span>История обновлений</span>
          </button>
        </footer>
      </div>

      {/* Modals */}
      {ticketDate && (
        <DateTicketModal
          dateItem={ticketDate}
          config={config}
          accountUid={currentAccount?.uid}
          onMarkCompleted={markDateCompleted}
          onClose={() => setTicketDate(null)}
          onNotify={notify}
        />
      )}

      {showSettings && (
        <CoupleSettingsModal
          config={config}
          accountEmail={currentAccount?.email}
          activeCoupleId={activeCoupleId}
          partnerRole={partnerRole}
          linkedPartnerEmail={linkedPartnerEmail}
          firebaseActive={isFirebaseConfigured}
          onSave={(next) => {
            setConfig(next);
            if (isFirebaseConfigured && currentAccount?.uid) {
              saveUserProfile(currentAccount.uid, { config: next }).catch(() => {});
              syncCouplePatch({ config: next });
            } else if (currentAccount) {
              const updated = { ...currentAccount, config: next };
              saveAccountRecord(updated);
              setCurrentAccount(updated);
            }
            notify('Настройки пары обновлены!');
          }}
          onJoinByInviteCode={(code) => handleJoinByInvite(code)}
          onReplayOnboarding={() => setShowTourReplay(true)}
          onLogout={handleLogout}
          onNotify={notify}
          onClose={() => setShowSettings(false)}
        />
      )}

      {(showAddModal || editingDate) && (
        <AddDateModal
          city={config.city}
          initialDate={editingDate}
          onAdd={(newItem) => {
            const enriched = {
              ...newItem,
              ownerUid: currentAccount?.uid || (partnerRole === 2 ? couplePartnerUid : coupleOwnerUid) || '',
              addedByRole: partnerRole === 2 ? 2 : 1,
              addedByName: partnerRole === 2 ? config.partner2Name : config.partner1Name,
            };
            setCustomDates((prev) =>
              prev.some((d) => d.id === enriched.id) ? prev : [enriched, ...prev]
            );
            if (categoryFilter !== 'all' && newItem.category !== categoryFilter) {
              setCategoryFilter('all');
            }
            if (budgetFilter !== 'any' && String(newItem.budget) !== String(budgetFilter)) {
              setBudgetFilter('any');
            }
            if (isFirebaseConfigured) {
              addDateToFirestore(newItem, currentAccount?.uid, activeCoupleId).catch(() => {});
            }
            notify(`Добавлено: «${newItem.title}» — уже ждёт в свайпах ♥`);
          }}
          onSaveEdit={(updated) => {
            if (updated.isCustom) {
              if (isFirebaseConfigured) {
                const {
                  title,
                  subtitle,
                  category,
                  budget,
                  duration,
                  setting,
                  energy,
                  bestTime,
                  dressCode,
                  description,
                  secretTouch,
                  imageUrl,
                  sourceUrl,
                } = updated;
                updateDateInFirestore(updated.id, {
                  title,
                  subtitle,
                  category,
                  budget,
                  duration,
                  setting,
                  energy,
                  bestTime,
                  dressCode,
                  description,
                  secretTouch,
                  imageUrl,
                  sourceUrl,
                }).catch(() => {});
              } else {
                setCustomDates((prev) =>
                  prev.map((c) => (c.id === updated.id ? updated : c))
                );
              }
            } else {
              const nextOverrides = {
                ...dateOverrides,
                [updated.id]: {
                  title: updated.title,
                  subtitle: updated.subtitle,
                  category: updated.category,
                  budget: updated.budget,
                  duration: updated.duration,
                  setting: updated.setting,
                  description: updated.description,
                  secretTouch: updated.secretTouch,
                  imageUrl: updated.imageUrl,
                  sourceUrl: updated.sourceUrl,
                },
              };
              setDateOverrides(nextOverrides);
              syncCouplePatch({ dateOverrides: nextOverrides });
            }
            notify(`Сохранено: «${updated.title}»`);
          }}
          onClose={() => {
            setShowAddModal(false);
            setEditingDate(null);
          }}
        />
      )}

      {showQuizModal && (
        <QuickQuizModal
          onApply={({ setting, energy, budget }) => {
            setSettingFilter(setting);
            setEnergyFilter(energy);
            setBudgetFilter(budget);
            setCategoryFilter('all');
            setActiveTab('swipe');
            notify('Подборка собрана под ваше настроение!');
          }}
          onClose={() => setShowQuizModal(false)}
        />
      )}

      {showChangelog && (
        <ChangelogModal
          version={APP_VERSION}
          buildDate={APP_BUILD_DATE}
          entries={CHANGELOG_ENTRIES}
          onDownloadBackup={handleDownloadBackup}
          onRestoreBackup={handleRestoreBackup}
          onClose={() => setShowChangelog(false)}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </>
  );
}
