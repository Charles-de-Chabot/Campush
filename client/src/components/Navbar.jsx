import React from 'react';
import {
  Map,
  ClipboardList,
  Plus,
  MessageSquare,
  Bell,
  ShieldCheck,
  Wrench,
  Megaphone,
} from 'lucide-react';
import { triggerHaptic } from '../utils/campusGeo';

/**
 * Barre de navigation inférieure "Thumb-Zone" avec le bouton central flottant (FAB) "+ Push"
 * (Le bouton Réglages est désormais en haut à droite pour aérer la barre inférieure)
 */
const Navbar = ({
  activeTab,
  onChangeTab,
  onOpenCreatePush,
  unreadNotifsCount = 0,
  userRole = 'user',
  isUserInsideCampus = true,
}) => {
  const hasRolePanel = ['agent', 'admin', 'bde'].includes(userRole);

  const RoleIcon =
    userRole === 'admin'
      ? ShieldCheck
      : userRole === 'bde'
      ? Megaphone
      : Wrench;

  const roleLabel =
    userRole === 'admin' ? 'Admin' : userRole === 'bde' ? 'BDE' : 'Tech';

  return (
    <nav className="fixed bottom-3 left-3 right-3 z-[500] max-w-xl mx-auto">
      <div className="flex items-center justify-around px-2 py-2 rounded-3xl bg-[#181B22]/90 backdrop-blur-xl border border-white/10 shadow-2xl">
        {/* 1. Carte Campus */}
        <button
          type="button"
          onClick={() => {
            triggerHaptic(30);
            onChangeTab('map');
          }}
          className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-1 py-1 px-1 rounded-2xl text-[11px] font-medium transition-colors ${
            activeTab === 'map'
              ? 'text-[#10B981]'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Map className="w-5 h-5 shrink-0" />
          <span className="truncate max-w-full">Map</span>
        </button>

        {/* 2. Liste des Pushes (All Push & Mes Push) */}
        <button
          type="button"
          onClick={() => {
            triggerHaptic(30);
            onChangeTab('my-pushes');
          }}
          className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-1 py-1 px-1 rounded-2xl text-[11px] font-medium transition-colors ${
            activeTab === 'my-pushes'
              ? 'text-[#10B981]'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <ClipboardList className="w-5 h-5 shrink-0" />
          <span className="truncate max-w-full">Liste</span>
        </button>

        {/* 3. Bouton Flottant Central (FAB) "+ Push" */}
        <div className="shrink-0 mx-1 -mt-7">
          <button
            type="button"
            disabled={!isUserInsideCampus}
            onClick={() => {
              triggerHaptic(50);
              onOpenCreatePush();
            }}
            title={
              isUserInsideCampus
                ? 'Faire un Push sur la carte'
                : 'Vous êtes hors du périmètre autorisé du campus'
            }
            className={`flex items-center gap-1.5 px-5 py-3.5 rounded-full font-bold text-xs tracking-wide shadow-2xl transition-all ${
              isUserInsideCampus
                ? 'bg-gradient-to-r from-[#E11D48] to-[#F43F5E] text-white shadow-rose-600/40 hover:scale-105 active:scale-95'
                : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
            }`}
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            <span>Push</span>
          </button>
        </div>

        {/* 4. Messagerie Live / Notifications */}
        <button
          type="button"
          onClick={() => {
            triggerHaptic(30);
            onChangeTab('chat');
          }}
          className={`relative flex-1 min-w-0 flex flex-col items-center justify-center gap-1 py-1 px-1 rounded-2xl text-[11px] font-medium transition-colors ${
            activeTab === 'chat'
              ? 'text-[#10B981]'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <div className="relative">
            {unreadNotifsCount > 0 ? (
              <Bell className="w-5 h-5 text-[#F59E0B] shrink-0" />
            ) : (
              <MessageSquare className="w-5 h-5 shrink-0" />
            )}
            {unreadNotifsCount > 0 && (
              <span className="absolute -top-1.5 -right-2 px-1.5 py-0.2 bg-[#E11D48] text-white text-[9px] font-bold rounded-full">
                {unreadNotifsCount}
              </span>
            )}
          </div>
          <span className="truncate max-w-full">
            {unreadNotifsCount > 0 ? 'Alertes' : 'Chat'}
          </span>
        </button>

        {/* 5. Espace Admin / Tech / BDE */}
        {hasRolePanel && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic(30);
              onChangeTab('agent');
            }}
            className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-1 py-1 px-1 rounded-2xl text-[11px] font-medium transition-colors ${
              activeTab === 'agent'
                ? 'text-[#3B82F6]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <RoleIcon className="w-5 h-5 shrink-0" />
            <span className="truncate max-w-full">{roleLabel}</span>
          </button>
        )}
      </div>
    </nav>
  );
};

export default Navbar;

