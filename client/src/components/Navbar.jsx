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
  Settings,
} from 'lucide-react';
import { triggerHaptic } from '../utils/campusGeo';

/**
 * Barre de navigation inférieure "Thumb-Zone" avec le bouton central flottant (FAB) "+ Push"
 * Adaptée aux petits écrans mobiles (aucun débordement même avec 6 boutons pour Admin / Tech / BDE)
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
    <nav className="fixed bottom-3 left-2.5 right-2.5 z-[500] max-w-xl mx-auto">
      <div className="flex items-center justify-between gap-0.5 px-1.5 py-1.5 rounded-3xl bg-[#181B22]/90 backdrop-blur-xl border border-white/10 shadow-2xl">
        {/* 1. Carte Campus */}
        <button
          type="button"
          onClick={() => {
            triggerHaptic(30);
            onChangeTab('map');
          }}
          className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 py-1 px-0.5 rounded-2xl text-[10px] font-semibold transition-colors ${
            activeTab === 'map'
              ? 'text-[#10B981]'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Map className="w-4 h-4 shrink-0" />
          <span className="truncate max-w-full">Map</span>
        </button>

        {/* 2. Liste des Pushes (All Push & Mes Push) */}
        <button
          type="button"
          onClick={() => {
            triggerHaptic(30);
            onChangeTab('my-pushes');
          }}
          className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 py-1 px-0.5 rounded-2xl text-[10px] font-semibold transition-colors ${
            activeTab === 'my-pushes'
              ? 'text-[#10B981]'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <ClipboardList className="w-4 h-4 shrink-0" />
          <span className="truncate max-w-full">Liste</span>
        </button>

        {/* 3. Bouton Flottant Central (FAB) "+ Push" */}
        <div className="shrink-0 mx-0.5 -mt-6">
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
            className={`flex items-center gap-1 px-3.5 py-2.5 rounded-full font-extrabold text-xs tracking-wide shadow-2xl transition-all ${
              isUserInsideCampus
                ? 'bg-gradient-to-r from-[#E11D48] to-[#F43F5E] text-white shadow-rose-600/40 hover:scale-105 active:scale-95'
                : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
            }`}
          >
            <Plus className="w-4 h-4 stroke-[2.75]" />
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
          className={`relative flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 py-1 px-0.5 rounded-2xl text-[10px] font-semibold transition-colors ${
            activeTab === 'chat'
              ? 'text-[#10B981]'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <div className="relative">
            {unreadNotifsCount > 0 ? (
              <Bell className="w-4 h-4 text-[#F59E0B] shrink-0" />
            ) : (
              <MessageSquare className="w-4 h-4 shrink-0" />
            )}
            {unreadNotifsCount > 0 && (
              <span className="absolute -top-1.5 -right-2 px-1 py-0 bg-[#E11D48] text-white text-[8px] font-bold rounded-full leading-tight">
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
            className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 py-1 px-0.5 rounded-2xl text-[10px] font-semibold transition-colors ${
              activeTab === 'agent'
                ? 'text-[#3B82F6]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <RoleIcon className="w-4 h-4 shrink-0" />
            <span className="truncate max-w-full">{roleLabel}</span>
          </button>
        )}

        {/* 6. Réglages / Profil */}
        <button
          type="button"
          onClick={() => {
            triggerHaptic(30);
            onChangeTab('settings');
          }}
          title="Profil & Paramètres"
          className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 py-1 px-0.5 rounded-2xl text-[10px] font-semibold transition-colors ${
            activeTab === 'settings'
              ? 'text-[#10B981]'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Settings className="w-4 h-4 shrink-0" />
          <span className="truncate max-w-full">Réglages</span>
        </button>
      </div>
    </nav>
  );
};

export default Navbar;

