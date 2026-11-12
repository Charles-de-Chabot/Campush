import React, { useState, useEffect } from 'react';
import {
  X,
  Wrench,
  CheckCircle2,
  Flame,
  MapPin,
  LogOut,
  Users,
  Search,
  Trash2,
  Megaphone,
  Send,
} from 'lucide-react';
import api from '../services/api';
import { triggerHaptic } from '../utils/campusGeo';

const ROLE_OPTIONS = [
  { id: 'user', label: '🎓 Étudiant', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' },
  { id: 'bde', label: '🎉 Membre BDE', cls: 'bg-purple-500/20 text-purple-300 border-purple-500/30' },
  { id: 'agent', label: '🛠️ Réparation', cls: 'bg-amber-500/20 text-amber-300 border-amber-500/30' },
  { id: 'admin', label: '👑 Admin / Prof', cls: 'bg-blue-500/20 text-blue-300 border-blue-500/30' },
];

/**
 * Interface dédiée aux Agents de Maintenance et aux Administrateurs :
 * - Onglet 1 : Suivi et résolution des pannes (Agent & Admin)
 * - Onglet 2 (Admin uniquement) : Diffusion d'une Notification Globale sans Push carte
 * - Onglet 3 (Admin uniquement) : Gestion des Rôles & Validation des membres BDE
 */
const AgentDashboard = ({
  isOpen,
  onClose,
  pushes = [],
  currentUser,
  onUpdateStatus,
  onFocusPush,
  onLogout,
}) => {
  const isAdmin = currentUser?.role === 'admin';
  const isBde = currentUser?.role === 'bde';
  const [mainTab, setMainTab] = useState(
    currentUser?.role === 'bde' ? 'broadcast' : 'incidents'
  ); // 'incidents' | 'broadcast' | 'roles'
  const effectiveTab = isBde ? 'broadcast' : mainTab;
  const [statusFilter, setStatusFilter] = useState('all');

  // Diffusion de notification globale sans Push (Admin)
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [broadcastTarget, setBroadcastTarget] = useState('all');
  const [sendingBroadcast, setSendingBroadcast] = useState(false);
  const [broadcastFeedback, setBroadcastFeedback] = useState(null);

  // Gestion des utilisateurs pour l'Admin
  const [usersList, setUsersList] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [loadingUsers, setLoadingUsers] = useState(false);

  useEffect(() => {
    if (!isOpen || !isAdmin || mainTab !== 'roles') return;
    const fetchUsers = async () => {
      setLoadingUsers(true);
      try {
        const { data } = await api.get('/users/admin/list');
        if (data.success) {
          setUsersList(data.users || []);
        }
      } catch (err) {
        // Ignore
      } finally {
        setLoadingUsers(false);
      }
    };
    fetchUsers();
  }, [isOpen, isAdmin, mainTab]);

  if (!isOpen) return null;

  const incidents = pushes
    .filter((p) => p.type === 'incident')
    .filter((p) =>
      statusFilter === 'all' ? true : p.incidentDetails?.statut === statusFilter
    )
    .sort((a, b) => (b.boosters?.length || 0) - (a.boosters?.length || 0));

  const handleRoleChange = async (targetUserId, newRole) => {
    triggerHaptic(35);
    try {
      const { data } = await api.patch(`/users/${targetUserId}/role`, {
        role: newRole,
      });
      if (data.success) {
        setUsersList((prev) =>
          prev.map((u) =>
            String(u._id) === String(targetUserId)
              ? { ...u, role: newRole, bdeRequest: false }
              : u
          )
        );
      }
    } catch (err) {
      // Ignore
    }
  };

  const handleDeleteUser = async (targetUserId) => {
    triggerHaptic(40);
    try {
      const { data } = await api.delete(`/users/${targetUserId}`);
      if (data.success) {
        setUsersList((prev) => prev.filter((u) => String(u._id) !== String(targetUserId)));
      }
    } catch (err) {
      // Ignore
    }
  };

  const handleSendBroadcast = async (e) => {
    e.preventDefault();
    if (!broadcastMessage.trim()) return;
    setSendingBroadcast(true);
    setBroadcastFeedback(null);
    triggerHaptic(45);
    try {
      const { data } = await api.post('/users/admin/broadcast', {
        title: broadcastTitle.trim(),
        message: broadcastMessage.trim(),
        targetRole: broadcastTarget,
      });
      if (data.success) {
        setBroadcastTitle('');
        setBroadcastMessage('');
        setBroadcastFeedback({
          type: 'success',
          text: data.message || `Notification envoyée (${data.count} membres).`,
        });
      }
    } catch (err) {
      setBroadcastFeedback({
        type: 'error',
        text:
          err.response?.data?.message ||
          "Erreur lors de l'envoi de la notification globale.",
      });
    } finally {
      setSendingBroadcast(false);
    }
  };

  const filteredUsers = usersList.filter((u) => {
    if (!userSearch.trim()) return true;
    const q = userSearch.trim().toLowerCase();
    return (
      u.prenom?.toLowerCase().includes(q) ||
      u.nom?.toLowerCase().includes(q) ||
      u.nickname?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q)
    );
  });

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[700] flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[85dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#181B22] border border-white/10 shadow-2xl text-slate-100 overflow-hidden"
      >
        {/* En-tête */}
        <div className="px-5 pt-4 pb-3 bg-[#14171D] border-b border-white/10 space-y-3 shrink-0">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold tracking-tight text-white">
                {isAdmin
                  ? '👑 Administration & Maintenance Campus'
                  : isBde
                  ? '🎉 Espace BDE — Diffusion Campus'
                  : '🛠️ Poste de Maintenance Technique'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {effectiveTab === 'incidents'
                  ? 'Pannes triées par nombre de Boosts étudiants'
                  : effectiveTab === 'broadcast'
                  ? 'Diffusez une information en direct sans Push sur la carte'
                  : 'Gérez les rôles des membres du campus'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onLogout}
                title="Se déconnecter"
                className="px-2.5 py-1.5 rounded-xl bg-rose-500/15 text-rose-300 text-xs font-semibold flex items-center gap-1"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden xs:inline">Sortir</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Onglets principaux si Admin : [Pannes] / [Diffuser Info] / [Rôles & BDE] */}
          {isAdmin && (
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(20);
                  setMainTab('incidents');
                }}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-[11px] font-bold transition-all ${
                  mainTab === 'incidents'
                    ? 'bg-[#3B82F6] text-white shadow-md shadow-blue-500/20'
                    : 'bg-white/5 text-slate-400 hover:text-white'
                }`}
              >
                <Wrench className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Pannes ({incidents.length})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic(20);
                  setMainTab('broadcast');
                  setBroadcastFeedback(null);
                }}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-[11px] font-bold transition-all ${
                  mainTab === 'broadcast'
                    ? 'bg-emerald-500 text-[#0F1115] shadow-md shadow-emerald-500/20'
                    : 'bg-white/5 text-slate-400 hover:text-white'
                }`}
              >
                <Megaphone className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Diffuser Info</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic(20);
                  setMainTab('roles');
                }}
                className={`relative flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-[11px] font-bold transition-all ${
                  mainTab === 'roles'
                    ? 'bg-purple-500 text-white shadow-md shadow-purple-500/20'
                    : 'bg-white/5 text-slate-400 hover:text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Rôles & BDE</span>
              </button>
            </div>
          )}
        </div>

        {/* =====================================================================
            ONGLET 1 : GESTION DES PANNES (AGENT & ADMIN)
           ===================================================================== */}
        {effectiveTab === 'incidents' ? (
          <div className="flex-1 flex flex-col overflow-hidden p-4 space-y-3">
            {/* Filtres rapides par statut de panne */}
            <div className="flex gap-2 overflow-x-auto no-scrollbar shrink-0">
              {[
                { id: 'all', label: 'Toutes' },
                { id: 'en_attente', label: '🚨 En attente' },
                { id: 'en_cours', label: '🛠️ En cours' },
                { id: 'resolu', label: '✅ Résolues' },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatusFilter(st.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-colors ${
                    statusFilter === st.id
                      ? 'bg-[#3B82F6] text-white'
                      : 'bg-[#0F1115] text-slate-400 hover:text-white border border-white/10'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {/* Liste des pannes qualifiables */}
            <div className="flex-1 overflow-y-auto space-y-2.5">
              {incidents.length === 0 ? (
                <p className="text-center text-xs text-slate-500 py-10">
                  Aucun incident dans cette catégorie.
                </p>
              ) : (
                incidents.map((inc) => {
                  const statut = inc.incidentDetails?.statut || 'en_attente';
                  const floorLabel =
                    inc.id_building?.floors?.find(
                      (f) => String(f._id) === String(inc.id_floor)
                    )?.label || 'RDC / Extérieur';

                  return (
                    <div
                      key={inc._id}
                      className="p-3.5 rounded-2xl bg-[#0F1115] border border-white/10 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div
                          onClick={() => {
                            onFocusPush(inc);
                            onClose();
                          }}
                          className="cursor-pointer"
                        >
                          <div className="text-xs font-bold text-white hover:text-emerald-400">
                            {inc.incidentDetails?.titre}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-2">
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-emerald-400" />
                              {inc.id_building?.label || 'Extérieur'} • {floorLabel}
                            </span>
                          </div>
                        </div>

                        <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[11px] font-bold">
                          <Flame className="w-3 h-3" />
                          {inc.boosters?.length || 0}
                        </span>
                      </div>

                      <p className="text-xs text-slate-300 line-clamp-2">
                        {inc.incidentDetails?.description}
                      </p>

                      <div className="flex items-center justify-between pt-2 border-t border-white/5">
                        <span className="text-[11px] text-slate-400">
                          Statut : <strong className="text-slate-200">{statut}</strong>
                        </span>
                        <div className="flex items-center gap-1.5">
                          {statut !== 'en_cours' && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateStatus(inc._id, {
                                  statut: 'en_cours',
                                  assignToMe: true,
                                })
                              }
                              className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500/20 text-amber-300 text-[11px] font-bold"
                            >
                              <Wrench className="w-3 h-3" />
                              <span>Prendre</span>
                            </button>
                          )}
                          {statut !== 'resolu' && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateStatus(inc._id, {
                                  statut: 'resolu',
                                  assignToMe: true,
                                })
                              }
                              className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-500/20 text-emerald-300 text-[11px] font-bold"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Résoudre</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ) : effectiveTab === 'broadcast' ? (
          /* =====================================================================
              ONGLET 2 : DIFFUSER UNE NOTIFICATION GLOBALE SANS PUSH (ADMIN & BDE)
             ===================================================================== */
          <form
            onSubmit={handleSendBroadcast}
            className="flex-1 overflow-y-auto p-4 space-y-3.5"
          >
            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-200 leading-relaxed">
              📢 <strong>Message direct sans Push carte :</strong> Envoyez une
              notification instantanée dans la cloche{' '}
              <strong>Alertes (🔔)</strong> de tous les membres connectés sans
              créer de point sur la carte.
            </div>

            {broadcastFeedback && (
              <div
                className={`p-3 rounded-2xl text-xs font-semibold border ${
                  broadcastFeedback.type === 'success'
                    ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                    : 'bg-rose-500/20 border-rose-500/40 text-rose-300'
                }`}
              >
                {broadcastFeedback.text}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Destinataires sur le campus
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'all', label: '🌍 Tout le campus' },
                  { id: 'user', label: '🎓 Étudiants seuls' },
                  { id: 'bde', label: '🎉 Membres BDE' },
                  { id: 'agent', label: '🛠️ Équipe Réparation' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setBroadcastTarget(t.id)}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border text-left transition-all ${
                      broadcastTarget === t.id
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : 'bg-[#0F1115] border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Objet / Titre court (optionnel)
              </label>
              <input
                type="text"
                value={broadcastTitle}
                onChange={(e) => setBroadcastTitle(e.target.value)}
                placeholder="Ex: Rappel Horaires / Fermeture Cafétéria / Info Cours..."
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#0F1115] border border-white/15 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Message à diffuser
              </label>
              <textarea
                rows={4}
                required
                value={broadcastMessage}
                onChange={(e) => setBroadcastMessage(e.target.value)}
                placeholder="Écrivez votre information ici (ex: Le Bâtiment Principal fermera exceptionnellement à 18h00 ce soir)..."
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#0F1115] border border-white/15 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <button
              type="submit"
              disabled={sendingBroadcast || !broadcastMessage.trim()}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 text-[#0F1115] font-extrabold text-xs shadow-lg shadow-emerald-500/25 hover:opacity-95 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>
                {sendingBroadcast
                  ? 'Diffusion en cours...'
                  : 'Envoyer la notification globale'}
              </span>
            </button>
          </form>
        ) : (
          /* =====================================================================
              ONGLET 3 : GESTION DES RÔLES & PASSAGE EN BDE (ADMIN UNIQUEMENT)
             ===================================================================== */
          <div className="flex-1 flex flex-col overflow-hidden p-4 space-y-3">
            <div className="relative shrink-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Rechercher un membre (@nickname, nom, email)..."
                className="w-full pl-9 pr-4 py-2.5 rounded-2xl bg-[#0F1115] border border-white/15 text-xs text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5">
              {loadingUsers ? (
                <p className="text-center text-xs text-slate-500 py-8">
                  Chargement des comptes du campus...
                </p>
              ) : filteredUsers.length === 0 ? (
                <p className="text-center text-xs text-slate-500 py-8">
                  Aucun utilisateur trouvé.
                </p>
              ) : (
                filteredUsers.map((u) => {
                  const isMe = String(u._id) === String(currentUser?._id);
                  return (
                    <div
                      key={u._id}
                      className="p-3.5 rounded-2xl bg-[#0F1115] border border-white/10 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-xs text-white">
                              {u.prenom} {u.nom}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              @{u.nickname}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 truncate mt-0.5">
                            {u.email}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {/* Bouton rapide "Passer en BDE" si étudiant */}
                          {u.role === 'user' && (
                            <button
                              type="button"
                              onClick={() => handleRoleChange(u._id, 'bde')}
                              className="px-3 py-1.5 rounded-xl bg-purple-500 hover:bg-purple-400 text-white text-[11px] font-extrabold shadow-md shadow-purple-500/20"
                            >
                              🎉 Passer en BDE
                            </button>
                          )}
                          {u.role === 'bde' && (
                            <button
                              type="button"
                              onClick={() => handleRoleChange(u._id, 'user')}
                              className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-300 text-[10px] font-bold"
                            >
                              Repasser Étudiant
                            </button>
                          )}

                          {!isMe && (
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u._id)}
                              title="Supprimer ce compte utilisateur"
                              className="p-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Sélecteur complet des 4 rôles */}
                      <div className="grid grid-cols-4 gap-1.5 pt-1 border-t border-white/5">
                        {ROLE_OPTIONS.map((opt) => {
                          const isCurrent = u.role === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={isMe && opt.id !== 'admin'}
                              onClick={() => handleRoleChange(u._id, opt.id)}
                              className={`py-1.5 px-1.5 rounded-xl text-[10px] font-bold border text-center truncate transition-all ${
                                isCurrent
                                  ? opt.cls
                                  : 'bg-white/5 border-white/5 text-slate-500 hover:text-slate-300'
                              } ${isMe && opt.id !== 'admin' ? 'opacity-40 cursor-not-allowed' : ''}`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AgentDashboard;
