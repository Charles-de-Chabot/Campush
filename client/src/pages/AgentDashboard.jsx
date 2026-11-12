import React, { useState } from 'react';
import { X, Wrench, CheckCircle2, Flame, MapPin, LogOut } from 'lucide-react';

/**
 * Interface dédiée aux Agents de Maintenance, au Staff et aux Admins
 * Permet de trier les pannes par urgence (Boosts) et de mettre à jour leur statut en 1 clic.
 */
const AgentDashboard = ({
  isOpen,
  onClose,
  pushes = [],
  onUpdateStatus,
  onFocusPush,
  onLogout,
}) => {
  const [statusFilter, setStatusFilter] = useState('all');

  if (!isOpen) return null;

  const incidents = pushes
    .filter((p) => p.type === 'incident')
    .filter((p) =>
      statusFilter === 'all' ? true : p.incidentDetails?.statut === statusFilter
    )
    .sort((a, b) => (b.boosters?.length || 0) - (a.boosters?.length || 0));

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[700] flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[85dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#181B22] border border-white/10 p-5 shadow-2xl text-slate-100"
      >
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div>
            <h3 className="text-base font-extrabold text-white">
              🛠️ Poste de Contrôle Agent & Admin ({incidents.length})
            </h3>
            <p className="text-xs text-slate-400">
              Pannes triées par nombre de Boosts étudiants (priorité terrain)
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
              <span>Déconnexion</span>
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

        {/* Filtres rapides par statut de panne */}
        <div className="flex gap-2 mt-3 pb-2 overflow-x-auto">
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
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                statusFilter === st.id
                  ? 'bg-[#3B82F6] text-white'
                  : 'bg-white/5 text-slate-400 hover:text-white'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        {/* Liste des pannes qualifiables */}
        <div className="flex-1 overflow-y-auto py-2 space-y-2.5">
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
                  className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-2"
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
    </div>
  );
};

export default AgentDashboard;

