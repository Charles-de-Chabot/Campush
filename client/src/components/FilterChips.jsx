import React, { useState } from 'react';
import {
  Wrench,
  Search,
  Calendar,
  Megaphone,
  Layers,
  ChevronDown,
  Settings,
} from 'lucide-react';
import { triggerHaptic } from '../utils/campusGeo';

const FILTERS = [
  {
    id: 'all',
    label: 'Tous',
    icon: Layers,
    activeClass: 'bg-slate-100 text-[#0F1115] font-bold shadow-lg',
  },
  {
    id: 'incident',
    label: 'Pannes',
    icon: Wrench,
    activeClass: 'bg-[#E11D48] text-white font-bold shadow-lg shadow-rose-600/30',
  },
  {
    id: 'lost_object',
    label: 'Objets',
    icon: Search,
    activeClass: 'bg-[#F59E0B] text-[#0F1115] font-bold shadow-lg shadow-amber-500/30',
  },
  {
    id: 'event',
    label: 'Events BDE',
    icon: Calendar,
    activeClass: 'bg-[#10B981] text-[#0F1115] font-bold shadow-lg shadow-emerald-500/30',
  },
  {
    id: 'admin_announcement',
    label: 'Direction',
    icon: Megaphone,
    activeClass: 'bg-[#3B82F6] text-white font-bold shadow-lg shadow-blue-500/30',
  },
];

/**
 * Retourne la couleur exacte correspondant au polygone du bâtiment/zone sur la carte
 */
const getZoneTextColor = (currentBuilding, isUserInsideCampus) => {
  if (!isUserInsideCampus) return '#E11D48'; // Rouge Hors-Zone
  if (!currentBuilding) return '#10B981'; // Émeraude (Polygone global Campus)

  const label = (currentBuilding.label || '').toLowerCase();
  if (currentBuilding.floors && currentBuilding.floors.length > 1) {
    return '#3B82F6'; // Bleu Électrique (Bâtiment Principal)
  }
  if (label.includes('studio')) {
    return '#A855F7'; // Violet (Studios)
  }
  if (label.includes('caf')) {
    return '#06B6D4'; // Cyan / Turquoise (Cafétéria)
  }
  if (label.includes('parking')) {
    return '#F59E0B'; // Ambre / Or (Parking Étudiant)
  }
  return '#10B981';
};

const FilterChips = ({
  activeFilter,
  onSelectFilter,
  currentBuilding,
  isUserInsideCampus,
  totalVisiblePushes,
  onOpenSettings,
  isSettingsOpen = false,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const currentFilterObj =
    FILTERS.find((f) => f.id === activeFilter) || FILTERS[0];
  const ActiveIcon = currentFilterObj.icon;
  const zoneColor = getZoneTextColor(currentBuilding, isUserInsideCampus);

  return (
    <div className="fixed top-3 left-3 right-3 z-[500] flex flex-col items-start gap-2 pointer-events-none">
      {/* Ligne supérieure : Logo Campush + Compteur simple + Nom du bâtiment + Bouton Réglages */}
      <div className="w-full flex items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-[#181B22]/85 backdrop-blur-md border border-white/10 shadow-xl shrink-0">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-500 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#E11D48]"></span>
          </span>
          <span className="font-extrabold tracking-tight text-white text-xs sm:text-sm">
            CAMPUSH
          </span>
          <span className="px-2 py-0.5 text-[11px] font-extrabold rounded-full bg-white/10 text-slate-100">
            {totalVisiblePushes}
          </span>
        </div>

        {/* Pastille du bâtiment / zone + Bouton Réglages en haut à droite */}
        <div className="pointer-events-auto flex items-center gap-1.5 min-w-0">
          <div
            style={{
              color: zoneColor,
              borderColor: `${zoneColor}55`,
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-[#181B22]/85 backdrop-blur-md border text-xs font-extrabold tracking-wide shadow-xl truncate max-w-[155px] sm:max-w-[240px]"
          >
            <span
              style={{ backgroundColor: zoneColor }}
              className="w-2 h-2 rounded-full shrink-0"
            />
            <span className="truncate">
              {!isUserInsideCampus
                ? 'Hors-Zone Campus'
                : currentBuilding
                ? currentBuilding.label
                : 'Campus L’IDEM'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic(30);
              onOpenSettings?.();
            }}
            title="Profil & Réglages"
            className={`p-2 rounded-2xl backdrop-blur-md border shadow-xl transition-all shrink-0 ${
              isSettingsOpen
                ? 'bg-[#10B981]/20 border-[#10B981]/50 text-[#10B981]'
                : 'bg-[#181B22]/85 border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bouton de filtre compact ("Tous" par défaut) + Menu déroulant vertical */}
      <div className="pointer-events-auto relative flex flex-col items-start">
        <button
          type="button"
          onClick={() => {
            triggerHaptic(25);
            setIsDropdownOpen((prev) => !prev);
          }}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs transition-all border border-transparent ${currentFilterObj.activeClass}`}
        >
          <ActiveIcon className="w-3.5 h-3.5" />
          <span>{currentFilterObj.label}</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-200 ${
              isDropdownOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {isDropdownOpen && (
          <div className="mt-1.5 flex flex-col gap-1.5 p-1.5 rounded-2xl bg-[#181B22]/95 backdrop-blur-xl border border-white/10 shadow-2xl min-w-[140px]">
            {FILTERS.filter((f) => f.id !== activeFilter).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic(30);
                    onSelectFilter(item.id);
                    setIsDropdownOpen(false);
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-white/10 hover:text-white transition-colors text-left"
                >
                  <Icon className="w-3.5 h-3.5 text-slate-400" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default FilterChips;
