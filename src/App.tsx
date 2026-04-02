import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabase';

import AuthScreen from './screens/AuthScreen';
import HomeScreen from './screens/HomeScreen';
import SetupScreen from './screens/SetupScreen';
import ScheduleScreen from './screens/ScheduleScreen';
import LiveMatchScreen from './screens/LiveMatchScreen';
import SummaryScreen from './screens/SummaryScreen';
import SharedViewScreen from './screens/SharedViewScreen';

function AuthGate({ session, children }: { session: Session | null; children: React.ReactNode }) {
  if (!session) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) navigate('/home', { replace: true });
    });

    return () => subscription.unsubscribe();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (session === undefined) return <p className="loading">Loading…</p>;

  return (
    <Routes>
      <Route path="/login" element={session ? <Navigate to="/home" replace /> : <AuthScreen />} />
      <Route path="/view/:shareToken" element={<SharedViewScreen />} />
      <Route path="/" element={<Navigate to={session ? '/home' : '/login'} replace />} />
      <Route path="/home" element={<AuthGate session={session}><HomeScreen /></AuthGate>} />
      <Route path="/tournament/new" element={<AuthGate session={session}><SetupScreen /></AuthGate>} />
      <Route path="/tournament/:id" element={<AuthGate session={session}><ScheduleScreen /></AuthGate>} />
      <Route path="/tournament/:id/live" element={<AuthGate session={session}><LiveMatchScreen /></AuthGate>} />
      <Route path="/tournament/:id/done" element={<AuthGate session={session}><SummaryScreen /></AuthGate>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
