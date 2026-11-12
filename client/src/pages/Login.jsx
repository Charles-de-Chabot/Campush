import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapPin, Lock, Mail, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  { label: '🎓 Étudiant (Lucas)', email: 'etudiant@lidem.eu', role: 'user' },
  { label: '🔧 Agent Tech (Marc)', email: 'agent@lidem.eu', role: 'agent' },
  { label: '🎉 Staff / BDE (Thomas)', email: 'staff@lidem.eu', role: 'staff' },
  { label: '👑 Admin (Claire)', email: 'admin@lidem.eu', role: 'admin' },
];

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('etudiant@lidem.eu');
  const [password, setPassword] = useState('Password123!');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Impossible de se connecter. Vérifiez que le serveur et le seed sont lancés.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (demoEmail) => {
    setEmail(demoEmail);
    setPassword('Password123!');
    setError('');
    setLoading(true);
    try {
      await login(demoEmail, 'Password123!');
      navigate('/');
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Compte de démo introuvable. Avez-vous lancé "npm run seed" dans server/ ?'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-screen bg-[#0F1115] flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-md rounded-3xl bg-[#181B22]/95 border border-white/10 p-6 sm:p-8 shadow-2xl">
        {/* Identité Campush */}
        <div className="flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#E11D48] to-[#F43F5E] flex items-center justify-center shadow-lg shadow-rose-600/30 mb-3">
            <MapPin className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">CAMPUSH</h1>
          <p className="text-xs text-emerald-400 font-medium mt-1">
            « La vie du campus en temps réel, à portée de push. »
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Campus L'IDEM Creative Arts School • Le Soler (66270)
          </p>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Email L'IDEM
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="prenom@lidem.eu"
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#0F1115] border border-white/15 text-xs text-white focus:outline-none focus:border-rose-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Mot de passe
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#0F1115] border border-white/15 text-xs text-white focus:outline-none focus:border-rose-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#F43F5E] text-white font-bold text-xs tracking-wide shadow-lg shadow-rose-600/30 hover:opacity-95 disabled:opacity-50 transition-all"
          >
            {loading ? 'Connexion au campus...' : 'Accéder à la Map du Campus'}
          </button>
        </form>

        {/* Accès rapide Démonstration Jury / Soutenance */}
        <div className="mt-6 pt-5 border-t border-white/10">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Accès Rapide Soutenance (1-Clic)</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => handleQuickDemo(acc.email)}
                className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-left text-[11px] font-medium text-slate-200 transition-colors"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-5 text-center text-xs text-slate-400">
          Nouveau sur le campus ?{' '}
          <Link to="/register" className="text-emerald-400 font-semibold hover:underline">
            Créer un compte étudiant
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;

