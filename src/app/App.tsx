import { BrowserRouter, Route, Routes } from 'react-router';
import { AuthProvider } from './AuthContext.tsx';
import { RequireRole } from './RequireRole.tsx';
import { EmptyState } from '../components/ui/Feedback.tsx';
import { AppLayout } from '../layouts/AppLayout.tsx';
import { StatusPage } from '../features/status/StatusPage.tsx';
import { AuthPage } from '../features/auth/AuthPage.tsx';
import { CitizenDashboardPage } from '../features/citizen/CitizenDashboardPage.tsx';
import { DepositPage } from '../features/deposits/DepositPage.tsx';
import { OperatorPage } from '../features/operator/OperatorPage.tsx';
import { AdminDashboardPage } from '../features/admin/AdminDashboardPage.tsx';
import { KvkkPage } from '../features/legal/KvkkPage.tsx';

// Rotalar MIMARI.md §11 ekranlarina ve T-24 (/kvkk) gorevine karsilik gelir.
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<StatusPage />} />
        <Route path="giris" element={<AuthPage />} />
        <Route path="kvkk" element={<KvkkPage />} />
        <Route element={<RequireRole roles={['CITIZEN']} label="Vatandaş" />}>
          <Route path="vatandas" element={<CitizenDashboardPage />} />
          <Route path="teslim" element={<DepositPage />} />
        </Route>
        <Route element={<RequireRole roles={['OPERATOR', 'ADMIN']} label="Görevli veya Yönetici" />}>
          <Route path="gorevli" element={<OperatorPage />} />
        </Route>
        <Route element={<RequireRole roles={['ADMIN']} label="Yönetici" />}>
          <Route path="yonetim" element={<AdminDashboardPage />} />
        </Route>
        <Route
          path="*"
          element={
            <EmptyState
              title="Sayfa bulunamadı"
              description="Aradığınız adres yok veya taşınmış."
              actionTo="/"
              actionLabel="Ana sayfaya dön"
            />
          }
        />
      </Route>
    </Routes>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
