import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapPin, GraduationCap, ShieldCheck, Wrench, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/**
 * Détecte en direct le rôle qui sera attribué selon l'adresse email saisie :
 * - @lidem.school -> Étudiant (et futur membre BDE sur validation Admin)
 * - @lidem.eu     -> Admin / Professeur
 * - sans @lidem   -> Service de réparation / Maintenance
 */
const detectRolePreview = (rawEmail = '') => {
  const email = rawEmail.trim().toLowerCase();
  if (!email || !email.includes('@')) return null;

  if (email.endsWith('@lidem.school')) {
    return {
      valid: true,
      role: 'user',
      icon: GraduationCap,
      title: 'Rôle attribué : Étudiant (@lidem.school)',
      desc: "Membre du BDE ? Créez votre compte étudiant avec votre @lidem.school puis demandez à l'administrateur de vous passer en BDE.",
      cls: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300',
    };
  }

  if (email.endsWith('@lidem.eu')) {
    return {
      valid: true,
      role: 'admin',
      icon: ShieldCheck,
      title: 'Rôle attribué : Admin & Professeur (@lidem.eu)',
      desc: 'Accès Direction, annonces officielles et validation des membres BDE.',
      cls: 'bg-blue-500/15 border-blue-500/30 text-blue-300',
    };
  }

  if (!email.includes('@lidem')) {
    return {
      valid: true,
      role: 'agent',
      icon: Wrench,
      title: 'Rôle attribué : Service de Réparation',
      desc: 'Adresse externe détectée : accès au poste de maintenance technique du campus.',
      cls: 'bg-amber-500/15 border-amber-500/30 text-amber-300',
    };
  }

  return {
    valid: false,
    icon: AlertCircle,
    title: "Domaine L'IDEM non reconnu",
    desc: 'Utilisez @lidem.school (Étudiant) ou @lidem.eu (Admin / Professeur).',
    cls: 'bg-rose-500/15 border-rose-500/30 text-rose-300',
  };
};

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    prenom: '',
    nom: '',
    nickname: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const rolePreview = useMemo(() => detectRolePreview(form.email), [form.email]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (rolePreview && !rolePreview.valid) {
      setError(rolePreview.desc);
      return;
    }
    setLoading(true);
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la création du compte.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-screen bg-[#0F1115] flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-md rounded-3xl bg-[#181B22]/95 border border-white/10 p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#10B981] to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-600/30 mb-2">
            <MapPin className="w-6 h-6 text-[#0F1115]" />
          </div>
          <h1 className="text-xl font-extrabold text-white">Créer un compte</h1>
          <p className="text-xs text-slate-400 mt-1">
            Renseignez votre adresse email de L'IDEM pour définir automatiquement votre accès
          </p>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Prénom
              </label>
              <input
                type="text"
                required
                value={form.prenom}
                onChange={(e) => setForm({ ...form, prenom: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#0F1115] border border-white/15 text-xs text-white focus:outline-none focus:border-[#10B981]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Nom
              </label>
              <input
                type="text"
                required
                value={form.nom}
                onChange={(e) => setForm({ ...form, nom: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#0F1115] border border-white/15 text-xs text-white focus:outline-none focus:border-[#10B981]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Pseudo Campus (@nickname)
            </label>
            <input
              type="text"
              required
              value={form.nickname}
              onChange={(e) => setForm({ ...form, nickname: e.target.value })}
              placeholder="ex: alex_anim3d"
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#0F1115] border border-white/15 text-xs text-white focus:outline-none focus:border-[#10B981]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Adresse Email L'IDEM (ou email service réparation)
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="prenom.nom@lidem.school"
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#0F1115] border border-white/15 text-xs text-white focus:outline-none focus:border-[#10B981]"
            />
            <div className="mt-1.5 text-[10px] text-slate-400 space-y-0.5 px-1">
              <div>• Étudiant (& futur BDE) : <strong className="text-emerald-400">@lidem.school</strong></div>
              <div>• Admin & Professeurs : <strong className="text-blue-400">@lidem.eu</strong></div>
              <div>• Service réparation : <strong className="text-amber-400">adresse externe (sans @lidem)</strong></div>
            </div>

            {rolePreview && (
              <div
                className={`mt-2 p-2.5 rounded-2xl border text-xs flex items-start gap-2 ${rolePreview.cls}`}
              >
                <rolePreview.icon className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">{rolePreview.title}</div>
                  <div className="text-[11px] opacity-90 mt-0.5 leading-snug">
                    {rolePreview.desc}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Mot de passe
            </label>
            <input
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#0F1115] border border-white/15 text-xs text-white focus:outline-none focus:border-[#10B981]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-2xl bg-[#10B981] text-[#0F1115] font-extrabold text-xs shadow-lg shadow-emerald-600/30 hover:opacity-95 disabled:opacity-50"
          >
            {loading ? 'Création en cours...' : 'Créer un compte'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-400">
          Déjà inscrit ?{' '}
          <Link to="/login" className="text-rose-400 font-semibold hover:underline">
            Se connecter
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
