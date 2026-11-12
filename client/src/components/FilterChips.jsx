import React from 'react';
import {
  Wrench,
  Search,
  Calendar,
  Megaphone,
  Layers,
  ShieldAlert,
  MapPin,
  Settings,
} from 'lucide-react';
import { triggerHaptic } from '../utils/campusGeo';
import { resolveMediaUrl } from '../services/api';

const FILTERS = [
  { id: 'all', label: 'Tout', icon: Layers, activeClass: 'bg-slate-100 text-[#0F1115]' },
  {
    id: 'incident',
    label: 'Pannes',
    icon: Wrench,
    activeClass: 'bg-[#E11D48] text-white shadow-lg shadow-rose-600/30',
  },
  {
    id: 'lost_object',
    label: 'Objets',
    icon: Search,
    activeClass: 'bg-[#F59E0B] text-[#0F1115] font-semibold shadow-lg shadow-amber-500/30',
  },
  {
    id: 'event',
    label: 'Events BDE',
    icon: Calendar,
    activeClass: 'bg-[#10B981] text-[#0F1115] font-semibold shadow-lg shadow-emerald-500/30',
  },
  {
    id: 'admin_announcement',
    label: 'Direction',
    icon: Megaphone,
    activeClass: 'bg-[#3B82F6] text-white font-semibold shadow-lg shadow-blue-500/30',
  },
];

const FilterChips = ({
  activeFilter,
  onSelectFilter,
  currentBuilding,
  isUserInsideCampus,
  totalVisiblePushes,
  currentUser,
  onOpenSettings,
}) => {
  const avatarSrc = currentUser?.avatar ? resolveMediaUrl(currentUser.avatar) : null;
  const initials = `${currentUser?.prenom?.[0] || ''}${currentUser?.nom?.[0] || ''}`.toUpperCase();

  return (
    <div className="fixed top-3 left-3 right-3 z-[500] flex flex-col gap-2 pointer-events-none">
      {/* Ligne supérieure : Logo Campush + Badge de Zone Géospatiale + Bouton Profil/Paramètres */}
      <div className="flex items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-[#181B22]/85 backdrop-blur-md border border-white/10 shadow-xl">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-500 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-[#E11D48]"></span>
          </span>
          <div>
            <span className="font-extrabold tracking-tight text-white text-sm">CAMPUSH</span>
            <span className="hidden sm:inline-block ml-2 text-[11px] text-slate-400">
              L'IDEM • Le Soler
            </span>
          </div>
          <span className="ml-1 px-2 py-0.5 text-[11px] font-bold rounded-full bg-white/10 text-slate-200">
            {totalVisiblePushes} {totalVisiblePushes > 1 ? 'Pushes' : 'Push'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Badge de statut Géofencing / Bâtiment détecté */}
          {!isUserInsideCampus ? (
            <div className="pointer-events-auto flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-[#E11D48]/90 backdrop-blur-md border border-rose-400/40 text-white text-xs font-bold shadow-lg animate-pulse">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span className="hidden xs:inline">Hors-Zone Campus</span>
            </div>
          ) : (
            <div className="pointer-events-auto flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-[#181B22]/85 backdrop-blur-md border border-emerald-500/30 text-emerald-400 text-xs font-medium shadow-lg">
              <MapPin className="w-3.5 h-3.5 shrink-0 text-[#10B981]" />
              <span className="truncate max-w-[140px] sm:max-w-[180px]">
                {currentBuilding ? currentBuilding.label : 'Campus Extérieur / RDC'}
              </span>
            </div>
          )}

          {/* Bouton Profil & Paramètres (Avatar + @nickname) */}
          {onOpenSettings && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic(30);
                onOpenSettings();
              }}
              title="Mon profil et mes paramètres"
              className="pointer-events-auto flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 rounded-2xl bg-[#181B22]/90 backdrop-blur-md border border-white/10 hover:border-[#10B981]/50 text-white shadow-xl transition-all"
            >
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt="Avatar"
                  className="w-6 h-6 rounded-full object-cover border border-[#10B981]"
                />
              ) : (
                <span className="w-6 h-6 rounded-full bg-emerald-500/20 border border-[#10B981] text-[#10B981] text-[10px] font-extrabold flex items-center justify-center">
                  {initials || '👤'}
                </span>
              )}
              <span className="hidden md:inline text-xs font-bold text-slate-200 max-w-[100px] truncate">
                @{currentUser?.nickname || currentUser?.prenom}
              </span>
              <Settings className="w-3.5 h-3.5 text-slate-400" />
            </button>
          )}
        </div>
      </div>

      {/* Barre de filtres rapide (Chips) */}
      <div className="pointer-events-auto flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
        {FILTERS.map((item) => {
          const Icon = item.icon;
          const isActive = activeFilter === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                triggerHaptic(30);
                onSelectFilter(item.id);
              }}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium transition-all duration-200 shrink-0 border ${
                isActive
                  ? `${item.activeClass} border-transparent scale-[1.02]`
                  : 'bg-[#181B22]/85 text-slate-300 border-white/10 hover:bg-[#181B22] backdrop-blur-md'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default FilterChips;

