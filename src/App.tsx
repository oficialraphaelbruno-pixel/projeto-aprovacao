import { lazy, Suspense, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { getToken, onAuthChange } from './lib/auth';
import { PageLoader, Toaster } from './components/ui';
import { AppLayout } from './components/AppLayout';
import { ContestProvider, useContest } from './hooks/useContest';

// Carregamento sob demanda: cada módulo vira um chunk separado (jogos, gráficos, PDF etc. só carregam quando usados).
const Login = lazy(() => import('./pages/Login'));
const ContestPicker = lazy(() => import('./pages/ContestPicker'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Tracks = lazy(() => import('./pages/Tracks'));
const TrackDetail = lazy(() => import('./pages/TrackDetail'));
const Library = lazy(() => import('./pages/Library'));
const Questions = lazy(() => import('./pages/Questions'));
const PastExams = lazy(() => import('./pages/PastExams'));
const Simulations = lazy(() => import('./pages/Simulations'));
const SimulationRun = lazy(() => import('./pages/SimulationRun'));
const SimulationResult = lazy(() => import('./pages/SimulationResult'));
const ErrorNotebook = lazy(() => import('./pages/ErrorNotebook'));
const Review = lazy(() => import('./pages/Review'));
const Decks = lazy(() => import('./pages/Decks'));
const Planning = lazy(() => import('./pages/Planning'));
const Focus = lazy(() => import('./pages/Focus'));
const Mentor = lazy(() => import('./pages/Mentor'));
const Summaries = lazy(() => import('./pages/Summaries'));
const Glossary = lazy(() => import('./pages/Glossary'));
const Formulas = lazy(() => import('./pages/Formulas'));
const Essays = lazy(() => import('./pages/Essays'));
const News = lazy(() => import('./pages/News'));
const BankXray = lazy(() => import('./pages/BankXray'));
const Analytics = lazy(() => import('./pages/Analytics'));
const Arena = lazy(() => import('./pages/Arena'));
const GamePlay = lazy(() => import('./pages/GamePlay'));
const Achievements = lazy(() => import('./pages/Achievements'));
const WhyPass = lazy(() => import('./pages/WhyPass'));
const Writing = lazy(() => import('./pages/Writing'));
const Placement = lazy(() => import('./pages/Placement'));
const Conversation = lazy(() => import('./pages/Conversation'));
const Settings = lazy(() => import('./pages/Settings'));
const AdminCosts = lazy(() => import('./pages/admin/Costs'));
const AdminMaterials = lazy(() => import('./pages/admin/Materials'));
const AdminSystem = lazy(() => import('./pages/admin/System'));
const AdminUsers = lazy(() => import('./pages/admin/Users'));

/** Área autenticada: exige um concurso escolhido; cada concurso é uma área isolada. */
function ContestGate() {
  const { ready, needsChoice } = useContest();
  if (!ready) return <div className="flex h-full items-center justify-center"><PageLoader /></div>;
  if (needsChoice) return <ContestPicker />;
  return <AppLayout />;
}
function Authed() { return <ContestProvider><ContestGate /></ContestProvider>; }

function useAuthState() {
  const [state, setState] = useState<'loading' | 'in' | 'out'>('loading');
  useEffect(() => {
    getToken().then((t) => setState(t ? 'in' : 'out'));
    return onAuthChange((s) => setState(s ? 'in' : 'out'));
  }, []);
  return state;
}

export default function App() {
  const auth = useAuthState();
  const loc = useLocation();
  if (auth === 'loading') return <div className="flex h-full items-center justify-center bg-hero"><PageLoader /></div>;
  const publicPaths = ['/login', '/redefinir-senha'];
  if (auth === 'out' && !publicPaths.includes(loc.pathname)) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  return (
    <>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/login" element={auth === 'in' ? <Navigate to="/" replace /> : <Login />} />
          <Route path="/redefinir-senha" element={<ResetPassword />} />
          <Route path="/escolher-concurso" element={<ContestProvider><ContestPicker /></ContestProvider>} />
          <Route element={<Authed />}>
            <Route index element={<Dashboard />} />
            <Route path="trilhas" element={<Tracks />} />
            <Route path="trilhas/:slug" element={<TrackDetail />} />
            <Route path="biblioteca" element={<Library />} />
            <Route path="questoes" element={<Questions />} />
            <Route path="provas-anteriores" element={<PastExams />} />
            <Route path="simulados" element={<Simulations />} />
            <Route path="simulados/:id" element={<SimulationRun />} />
            <Route path="simulados/resultado/:sid" element={<SimulationResult />} />
            <Route path="caderno-de-erros" element={<ErrorNotebook />} />
            <Route path="revisao" element={<Review />} />
            <Route path="flashcards" element={<Decks />} />
            <Route path="planejamento" element={<Planning />} />
            <Route path="foco" element={<Focus />} />
            <Route path="mentor" element={<Mentor />} />
            <Route path="resumos" element={<Summaries />} />
            <Route path="glossario" element={<Glossary />} />
            <Route path="formulas" element={<Formulas />} />
            <Route path="redacao" element={<Essays />} />
            <Route path="atualidades" element={<News />} />
            <Route path="raio-x" element={<BankXray />} />
            <Route path="desempenho" element={<Analytics />} />
            <Route path="arena" element={<Arena />} />
            <Route path="arena/:slug" element={<GamePlay />} />
            <Route path="conquistas" element={<Achievements />} />
            <Route path="por-que-eu-quero-passar" element={<WhyPass />} />
            <Route path="escrita" element={<Writing />} />
            <Route path="nivelamento" element={<Placement />} />
            <Route path="conversa" element={<Conversation />} />
            <Route path="configuracoes" element={<Settings />} />
            <Route path="admin/custos" element={<AdminCosts />} />
            <Route path="admin/materiais" element={<AdminMaterials />} />
            <Route path="admin/sistema" element={<AdminSystem />} />
            <Route path="admin/usuarios" element={<AdminUsers />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Suspense>
      <Toaster />
    </>
  );
}
