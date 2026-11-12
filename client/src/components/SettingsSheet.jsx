import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Camera,
  Trash2,
  User,
  Smartphone,
  Bell,
  Vibrate,
  Volume2,
  CheckCircle2,
  LogOut,
  Sparkles,
  Phone,
  AtSign,
  GraduationCap,
  Moon,
  Sun,
} from 'lucide-react';
import api, { resolveMediaUrl } from '../services/api';
import {
  getLocalUserPreferences,
  saveLocalUserPreferences,
  triggerHaptic,
  playNotificationFeedback,
} from '../utils/campusGeo';

const VIBRATION_LEVELS = [
  { id: 'off', label: 'Off', desc: 'Aucune' },
  { id: 'light', label: 'Légère', desc: 'Impulsion douce' },
  { id: 'medium', label: 'Normale', desc: 'Standard (50ms)' },
  { id: 'strong', label: 'Forte', desc: 'Double impulsion' },
  { id: 'tactical', label: 'Tactical', desc: 'Triple pulse radar' },
];

const FILIERES_LIDEM = [
  'Animation 2D / 3D',
  'Game Art & Game Design',
  'Design Graphique & Digital',
  'Développement Web & Fullstack',
  'Audiovisuel & Son',
  'Prépa Arts Appliqués',
  'BDE / Vie Étudiante',
  'Équipe Technique / Administration',
];

const ROLE_LABELS = {
  user: { label: 'Étudiant L’IDEM', color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' },
  bde: { label: 'Membre BDE', color: 'bg-purple-500/20 text-purple-300 border-purple-500/30' },
  agent: { label: 'Agent Technique', color: 'bg-amber-500/20 text-amber-300 border-amber-500/30' },
  admin: { label: 'Direction / Admin', color: 'bg-blue-500/20 text-blue-300 border-blue-500/30' },
};

const SettingsSheet = ({
  isOpen,
  onClose,
  currentUser,
  onUserUpdated,
  onMapStyleChange,
  onLogout,
}) => {
  const [activeSection, setActiveSection] = useState('profile'); // 'profile' | 'device' | 'notifs'
  const [prenom, setPrenom] = useState('');
  const [nom, setNom] = useState('');
  const [nickname, setNickname] = useState('');
  const [telephone, setTelephone] = useState('');
  const [filiere, setFiliere] = useState('');

  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);

  const [prefs, setPrefs] = useState(() => getLocalUserPreferences());
  const [saving, setSaving] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [isShaking, setIsShaking] = useState(false);
  const [browserNotifPerm, setBrowserNotifPerm] = useState(
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );

  const fileInputRef = useRef(null);

  useEffect(() => {
    if (isOpen && currentUser) {
      setPrenom(currentUser.prenom || '');
      setNom(currentUser.nom || '');
      setNickname(currentUser.nickname || '');
      setTelephone(currentUser.telephone || '');
      setFiliere(currentUser.filiere || '');
      setAvatarFile(null);
      setRemoveAvatar(false);
      setAvatarPreview(currentUser.avatar ? resolveMediaUrl(currentUser.avatar) : null);

      const mergedPrefs = {
        notifications: {
          pushEnabled: true,
          incidents: true,
          lostObjects: true,
          bdeEvents: true,
          adminAnnouncements: true,
          chatMessages: true,
          soundEnabled: true,
          ...(currentUser.preferences?.notifications || {}),
        },
        haptics: {
          enabled: true,
          intensity: 'medium',
          ...(currentUser.preferences?.haptics || {}),
        },
        display: {
          defaultMapStyle: 'dark',
          showNicknameOnRadar: true,
          ...(currentUser.preferences?.display || {}),
        },
      };
      setPrefs(mergedPrefs);
      setFeedbackMsg(null);
      setErrorMsg(null);
    }
  }, [isOpen, currentUser]);

  if (!isOpen || !currentUser) return null;

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setRemoveAvatar(false);
    setAvatarPreview(URL.createObjectURL(file));
    triggerHaptic(35);
  };

  const handleRemoveAvatar = () => {
    setAvatarFile(null);
    setAvatarPreview(null);
    setRemoveAvatar(true);
    if (fileInputRef.current) fileInputRef.current.value = '';
    triggerHaptic(30);
  };

  const updateNotifPref = (key, val) => {
    setPrefs((prev) => {
      const next = {
        ...prev,
        notifications: {
          ...prev.notifications,
          [key]: val,
        },
      };
      saveLocalUserPreferences(next);
      return next;
    });
    triggerHaptic(25);
  };

  const updateHapticPref = (key, val) => {
    setPrefs((prev) => {
      const next = {
        ...prev,
        haptics: {
          ...prev.haptics,
          [key]: val,
          ...(key === 'intensity' && val !== 'off' ? { enabled: true } : {}),
        },
      };
      saveLocalUserPreferences(next);
      return next;
    });
    if (key === 'intensity' && val !== 'off') {
      triggerHaptic(55, val);
    }
  };

  const updateDisplayPref = (key, val) => {
    setPrefs((prev) => {
      const next = {
        ...prev,
        display: {
          ...prev.display,
          [key]: val,
        },
      };
      saveLocalUserPreferences(next);
      return next;
    });
    if (key === 'defaultMapStyle' && onMapStyleChange) {
      onMapStyleChange(val === 'dark');
    }
    triggerHaptic(25);
  };

  const handleTestVibrationAndSound = () => {
    setIsShaking(true);
    playNotificationFeedback(prefs.haptics.intensity, prefs.notifications.soundEnabled);
    setTimeout(() => setIsShaking(false), 500);
  };

  const handleRequestBrowserNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const perm = await Notification.requestPermission();
      setBrowserNotifPerm(perm);
      if (perm === 'granted') {
        playNotificationFeedback();
        new Notification('Campush • Notifications activées', {
          body: 'Vous recevrez désormais les alertes du campus L’IDEM en direct.',
        });
      }
    } catch (e) {
      // Ignore
    }
  };

  const handleRequestBdeRole = async () => {
    try {
      triggerHaptic(40);
      const { data } = await api.post('/users/request-bde');
      if (data.success) {
        onUserUpdated(data.user);
        setFeedbackMsg(data.message);
      }
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || "Erreur lors de l'envoi de la demande BDE."
      );
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedbackMsg(null);
    setErrorMsg(null);

    try {
      const formData = new FormData();
      formData.append('prenom', prenom.trim());
      formData.append('nom', nom.trim());
      formData.append('nickname', nickname.trim());
      formData.append('telephone', telephone.trim());
      formData.append('filiere', filiere.trim());
      formData.append('removeAvatar', String(removeAvatar));
      formData.append('preferences', JSON.stringify(prefs));

      if (avatarFile) {
        formData.append('avatar', avatarFile);
      }

      const { data } = await api.patch('/users/profile', formData);
      if (data.success) {
        saveLocalUserPreferences(data.user.preferences || prefs);
        onUserUpdated(data.user);
        playNotificationFeedback();
        setFeedbackMsg('Vos paramètres et votre profil ont bien été enregistrés !');
      }
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || 'Erreur lors de la sauvegarde des paramètres.'
      );
    } finally {
      setSaving(false);
    }
  };

  const initials = `${prenom?.[0] || currentUser.prenom?.[0] || ''}${
    nom?.[0] || currentUser.nom?.[0] || ''
  }`.toUpperCase();
  const roleBadge = ROLE_LABELS[currentUser.role] || ROLE_LABELS.user;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[700] flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#181B22] border border-white/10 shadow-2xl overflow-hidden text-slate-100"
      >
        {/* En-tête de la feuille Paramètres */}
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-[#10B981]">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold tracking-tight text-white">
                Profil & Paramètres
              </h2>
              <p className="text-[11px] text-slate-400">
                Personnalisez votre identité et votre téléphone
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sous-navigation par onglets (Profil / Téléphone & Vibration / Notifications) */}
        <div className="grid grid-cols-3 gap-1.5 px-5 pt-3 pb-2 bg-[#14171D]">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(20);
              setActiveSection('profile');
            }}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
              activeSection === 'profile'
                ? 'bg-[#10B981] text-[#0F1115] shadow-lg shadow-emerald-500/20'
                : 'bg-white/5 text-slate-400 hover:text-white'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Identité</span>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic(20);
              setActiveSection('device');
            }}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
              activeSection === 'device'
                ? 'bg-[#10B981] text-[#0F1115] shadow-lg shadow-emerald-500/20'
                : 'bg-white/5 text-slate-400 hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Téléphone</span>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic(20);
              setActiveSection('notifs');
            }}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
              activeSection === 'notifs'
                ? 'bg-[#10B981] text-[#0F1115] shadow-lg shadow-emerald-500/20'
                : 'bg-white/5 text-slate-400 hover:text-white'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>Alertes</span>
          </button>
        </div>

        {/* Contenu défilant */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {feedbackMsg && (
            <div className="flex items-center gap-2 p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#10B981]" />
              <span>{feedbackMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          {/* ONGLET 1 : IDENTITÉ, PHOTO & TÉLÉPHONE */}
          {activeSection === 'profile' && (
            <div className="space-y-4">
              {/* Carte Avatar + Upload Photo */}
              <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-[#0F1115] border border-white/10">
                <div className="relative shrink-0">
                  {avatarPreview ? (
                    <img
                      src={avatarPreview}
                      alt="Avatar"
                      className="w-16 h-16 rounded-full object-cover border-2 border-[#10B981] shadow-lg"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-[#181B22] border-2 border-[#10B981] flex items-center justify-center text-lg font-extrabold text-white shadow-lg">
                      {initials || '👤'}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute -bottom-1 -right-1 p-1.5 rounded-full bg-[#10B981] text-[#0F1115] shadow-md hover:scale-105 transition-transform"
                    title="Changer la photo"
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm text-white truncate">
                      {prenom} {nom}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${roleBadge.color}`}
                    >
                      {roleBadge.label}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 truncate mt-0.5">{currentUser.email}</p>

                  <div className="flex items-center gap-2 mt-2.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-[11px] font-semibold transition-colors flex items-center gap-1.5"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#10B981]" />
                      <span>{avatarPreview ? 'Modifier la photo' : 'Ajouter une photo'}</span>
                    </button>

                    {avatarPreview && (
                      <button
                        type="button"
                        onClick={handleRemoveAvatar}
                        className="p-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 transition-colors"
                        title="Supprimer la photo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                </div>
              </div>

              {/* Demande de passage en Membre BDE (uniquement pour les étudiants @lidem.school) */}
              {currentUser.role === 'user' && (
                <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-purple-500/10 border border-purple-500/25">
                  <div>
                    <div className="text-xs font-bold text-purple-200">
                      🎉 Vous faites partie du BDE L'IDEM ?
                    </div>
                    <div className="text-[11px] text-purple-300/80">
                      {currentUser.bdeRequest
                        ? "⏳ Votre demande d'accès BDE est en attente de validation par un administrateur."
                        : "Demandez à l'administration d'activer votre rôle Membre BDE sur ce compte."}
                    </div>
                  </div>
                  {!currentUser.bdeRequest && (
                    <button
                      type="button"
                      onClick={handleRequestBdeRole}
                      className="px-3 py-1.5 rounded-xl bg-purple-500 hover:bg-purple-400 text-white text-[11px] font-bold shrink-0 transition-colors"
                    >
                      Demander BDE
                    </button>
                  )}
                </div>
              )}

              {/* Nickname (@pseudo) */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Nickname / Pseudo sur le Campus
                </label>
                <div className="relative">
                  <AtSign className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="ex: thomas_bde"
                    required
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-[#0F1115] border border-white/10 text-sm text-white focus:outline-none focus:border-[#10B981]"
                  />
                </div>
              </div>

              {/* Prénom & Nom */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Prénom
                  </label>
                  <input
                    type="text"
                    value={prenom}
                    onChange={(e) => setPrenom(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0F1115] border border-white/10 text-sm text-white focus:outline-none focus:border-[#10B981]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Nom
                  </label>
                  <input
                    type="text"
                    value={nom}
                    onChange={(e) => setNom(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0F1115] border border-white/10 text-sm text-white focus:outline-none focus:border-[#10B981]"
                  />
                </div>
              </div>

              {/* Numéro de téléphone */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Numéro de téléphone (Optionnel • Urgences / Objets trouvés)
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={telephone}
                    onChange={(e) => setTelephone(e.target.value)}
                    placeholder="06 12 34 56 78"
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-[#0F1115] border border-white/10 text-sm text-white focus:outline-none focus:border-[#10B981]"
                  />
                </div>
              </div>

              {/* Filière / Classe L'IDEM */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Filière / Dépt L'IDEM
                </label>
                <div className="relative">
                  <GraduationCap className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <select
                    value={filiere}
                    onChange={(e) => setFiliere(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-[#0F1115] border border-white/10 text-sm text-white focus:outline-none focus:border-[#10B981]"
                  >
                    <option value="">-- Sélectionner votre filière --</option>
                    {FILIERES_LIDEM.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* ONGLET 2 : PARAMÈTRES DU TÉLÉPHONE (VIBRATIONS, SON, CARTE) */}
          {activeSection === 'device' && (
            <div className="space-y-4">
              {/* Puissance des vibrations */}
              <div className="p-4 rounded-2xl bg-[#0F1115] border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Vibrate className="w-5 h-5 text-[#10B981]" />
                    <div>
                      <div className="text-xs font-bold text-white">
                        Puissance des vibrations (Haptique)
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Intensité du vibreur lors des clics et alertes
                      </div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.haptics.enabled && prefs.haptics.intensity !== 'off'}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      updateHapticPref('enabled', checked);
                      if (checked && prefs.haptics.intensity === 'off') {
                        updateHapticPref('intensity', 'medium');
                      }
                    }}
                    className="w-4 h-4 accent-[#10B981] rounded cursor-pointer"
                  />
                </div>

                {/* Grille des 5 niveaux de puissance */}
                <div className="grid grid-cols-5 gap-1.5 pt-1">
                  {VIBRATION_LEVELS.map((lvl) => {
                    const isSelected =
                      (!prefs.haptics.enabled && lvl.id === 'off') ||
                      (prefs.haptics.enabled && prefs.haptics.intensity === lvl.id);
                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => updateHapticPref('intensity', lvl.id)}
                        className={`flex flex-col items-center justify-center p-2 rounded-xl border text-center transition-all ${
                          isSelected
                            ? 'bg-[#10B981]/20 border-[#10B981] text-white shadow-md'
                            : 'bg-[#181B22] border-white/5 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <span className="text-[11px] font-bold">{lvl.label}</span>
                        <span className="text-[9px] text-slate-400 mt-0.5 leading-tight">
                          {lvl.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Bouton Tester la vibration & le son */}
                <button
                  type="button"
                  onClick={handleTestVibrationAndSound}
                  className={`w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-bold text-white flex items-center justify-center gap-2 transition-transform ${
                    isShaking ? 'scale-95 ring-2 ring-[#10B981]' : ''
                  }`}
                >
                  <Sparkles className="w-4 h-4 text-[#10B981]" />
                  <span>Tester la vibration & le signal sonore</span>
                </button>
              </div>

              {/* Son d'alerte */}
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#0F1115] border border-white/10">
                <div className="flex items-center gap-2.5">
                  <Volume2 className="w-4 h-4 text-blue-400" />
                  <div>
                    <div className="text-xs font-bold text-white">Effets sonores d'alerte</div>
                    <div className="text-[11px] text-slate-400">
                      Joue un bip discret à la réception d'une alerte
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.notifications.soundEnabled !== false}
                  onChange={(e) => updateNotifPref('soundEnabled', e.target.checked)}
                  className="w-4 h-4 accent-[#10B981] rounded cursor-pointer"
                />
              </div>

              {/* Style de carte par défaut */}
              <div className="p-3.5 rounded-2xl bg-[#0F1115] border border-white/10 space-y-2.5">
                <div className="text-xs font-bold text-white">Thème de la carte par défaut</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => updateDisplayPref('defaultMapStyle', 'dark')}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition-all ${
                      prefs.display.defaultMapStyle === 'dark'
                        ? 'bg-[#10B981]/20 border-[#10B981] text-white'
                        : 'bg-[#181B22] border-white/5 text-slate-400'
                    }`}
                  >
                    <Moon className="w-4 h-4 text-emerald-400" />
                    <span>Mode Tactical</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => updateDisplayPref('defaultMapStyle', 'light')}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition-all ${
                      prefs.display.defaultMapStyle === 'light'
                        ? 'bg-[#10B981]/20 border-[#10B981] text-white'
                        : 'bg-[#181B22] border-white/5 text-slate-400'
                    }`}
                  >
                    <Sun className="w-4 h-4 text-amber-400" />
                    <span>Plan Clair OSM</span>
                  </button>
                </div>
              </div>

              {/* Afficher le nickname sur le Radar */}
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#0F1115] border border-white/10">
                <div>
                  <div className="text-xs font-bold text-white">
                    Afficher mon @nickname sur la carte Radar
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Les autres étudiants verront @{nickname || currentUser.nickname} sous votre bulle
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.display.showNicknameOnRadar !== false}
                  onChange={(e) => updateDisplayPref('showNicknameOnRadar', e.target.checked)}
                  className="w-4 h-4 accent-[#10B981] rounded cursor-pointer"
                />
              </div>
            </div>
          )}

          {/* ONGLET 3 : NOTIFICATIONS & FILTRES D'ALERTES */}
          {activeSection === 'notifs' && (
            <div className="space-y-3">
              {/* Permission navigateur / mobile */}
              {browserNotifPerm !== 'unsupported' && (
                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-blue-500/10 border border-blue-500/25">
                  <div>
                    <div className="text-xs font-bold text-blue-200">
                      Notifications Système du Téléphone / Navigateur
                    </div>
                    <div className="text-[11px] text-blue-300/80">
                      Statut actuel :{' '}
                      <span className="font-bold uppercase">
                        {browserNotifPerm === 'granted'
                          ? 'Autorisées ✅'
                          : browserNotifPerm === 'denied'
                          ? 'Bloquées ❌'
                          : 'Non configurées'}
                      </span>
                    </div>
                  </div>
                  {browserNotifPerm !== 'granted' && (
                    <button
                      type="button"
                      onClick={handleRequestBrowserNotifications}
                      className="px-3 py-1.5 rounded-xl bg-blue-500 hover:bg-blue-400 text-white text-[11px] font-bold transition-colors shrink-0"
                    >
                      Activer
                    </button>
                  )}
                </div>
              )}

              {/* Interrupteur général */}
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#0F1115] border border-white/10">
                <div>
                  <div className="text-xs font-bold text-white">
                    Recevoir les notifications Campush
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Active ou coupe toutes les alertes en temps réel
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.notifications.pushEnabled !== false}
                  onChange={(e) => updateNotifPref('pushEnabled', e.target.checked)}
                  className="w-4 h-4 accent-[#10B981] rounded cursor-pointer"
                />
              </div>

              {/* Détail par catégorie */}
              <div
                className={`space-y-2 transition-opacity ${
                  prefs.notifications.pushEnabled === false ? 'opacity-40 pointer-events-none' : ''
                }`}
              >
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1 pt-1">
                  Types d'alertes autorisées
                </div>

                {[
                  {
                    key: 'adminAnnouncements',
                    title: '📢 Annonces Direction',
                    desc: 'Alertes officielles de l’administration L’IDEM',
                  },
                  {
                    key: 'incidents',
                    title: '🔧 Pannes & Incidents',
                    desc: 'Nouvelles pannes et résolutions techniques sur le campus',
                  },
                  {
                    key: 'lostObjects',
                    title: '🔍 Objets trouvés / perdus',
                    desc: 'Signalements d’objets oubliés dans les salles',
                  },
                  {
                    key: 'bdeEvents',
                    title: '🎉 Événements BDE',
                    desc: 'Soirées, tournois et activités de la vie étudiante',
                  },
                  {
                    key: 'chatMessages',
                    title: '💬 Messages privés & Boosts',
                    desc: 'Quand un étudiant ou agent répond à votre Push',
                  },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between p-3 rounded-2xl bg-[#0F1115] border border-white/5 cursor-pointer hover:border-white/15 transition-colors"
                  >
                    <div>
                      <div className="text-xs font-semibold text-white">{item.title}</div>
                      <div className="text-[11px] text-slate-400">{item.desc}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={prefs.notifications[item.key] !== false}
                      onChange={(e) => updateNotifPref(item.key, e.target.checked)}
                      className="w-4 h-4 accent-[#10B981] rounded cursor-pointer"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Barre d'actions inférieure : Sauvegarder + Déconnexion */}
          <div className="pt-2 flex items-center gap-2.5">
            <button
              type="button"
              onClick={onLogout}
              className="px-3.5 py-3 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-1.5 transition-colors shrink-0"
              title="Se déconnecter de Campush"
            >
              <LogOut className="w-4 h-4" />
              <span>Sortir</span>
            </button>

            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-3 px-4 rounded-2xl bg-gradient-to-r from-[#10B981] to-emerald-500 text-[#0F1115] font-extrabold text-xs tracking-wide shadow-lg shadow-emerald-500/25 hover:brightness-110 transition-all disabled:opacity-50"
            >
              {saving ? 'Enregistrement...' : 'Enregistrer mes paramètres'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SettingsSheet;

