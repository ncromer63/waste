import { BrowserRouter, Route, Routes } from 'react-router';
import { AuthProvider } from './AuthContext.tsx';
import { AppLayout } from '../layouts/AppLayout.tsx';
import { StatusPage } from '../features/status/StatusPage.tsx';
import { AuthPage } from '../features/auth/AuthPage.tsx';
import { CitizenDashboardPage } from '../features/citizen/CitizenDashboardPage.tsx';
import { DepositPage } from '../features/deposits/DepositPage.tsx';
import { OperatorPage } from '../features/operator/OperatorPage.tsx';
import { AdminDashboardPage } from '../features/admin/AdminDashboardPage.tsx';
import { KvkkPage } from '../features/legal/KvkkPage.tsx';

// Rotalar MIMARI.md §11 ekranlarina ve T-24 (/kvkk) gorevine karsilik gelir.
export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<StatusPage />} />
            <Route path="giris" element={<AuthPage />} />
            <Route path="vatandas" element={<CitizenDashboardPage />} />
            <Route path="teslim" element={<DepositPage />} />
            <Route path="gorevli" element={<OperatorPage />} />
            <Route path="yonetim" element={<AdminDashboardPage />} />
            <Route path="kvkk" element={<KvkkPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
