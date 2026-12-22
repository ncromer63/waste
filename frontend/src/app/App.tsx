import { BrowserRouter, Route, Routes } from 'react-router';
import { EmptyState } from '../components/ui/Feedback.tsx';
import { AccountPage } from '../features/account/AccountPage.tsx';
import { AdminDashboardPage } from '../features/admin/AdminDashboardPage.tsx';
import { AuthPage } from '../features/auth/AuthPage.tsx';
import { CitizenDashboardPage } from '../features/citizen/CitizenDashboardPage.tsx';
import { DepositPage } from '../features/deposits/DepositPage.tsx';
import { HomePage } from '../features/home/HomePage.tsx';
import { KvkkPage } from '../features/legal/KvkkPage.tsx';
import { OperatorPage } from '../features/operator/OperatorPage.tsx';
import { OrgPage } from '../features/orgs/OrgPage.tsx';
import { StatusPage } from '../features/status/StatusPage.tsx';
import { StorePage } from '../features/store/StorePage.tsx';
import { TransparencyPage } from '../features/transparency/TransparencyPage.tsx';
import { WalletPage } from '../features/wallet/WalletPage.tsx';
import { AppLayout } from '../layouts/AppLayout.tsx';
import { AuthProvider } from './AuthContext.tsx';
import { RequireRole } from './RequireRole.tsx';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="seffaflik" element={<TransparencyPage />} />
        <Route path="giris" element={<AuthPage />} />
        <Route path="kvkk" element={<KvkkPage />} />
        <Route path="durum" element={<StatusPage />} />

        <Route element={<RequireRole roles={['CITIZEN']} label="Vatandaş" />}>
          <Route path="vatandas" element={<CitizenDashboardPage />} />
          <Route path="cuzdan" element={<WalletPage />} />
          <Route path="teslim" element={<DepositPage />} />
          <Route path="magaza" element={<StorePage />} />
        </Route>

        <Route element={<RequireRole roles={['CITIZEN', 'OPERATOR', 'ADMIN']} label="Kayıtlı Kullanıcı" />}>
          <Route path="kurum" element={<OrgPage />} />
          <Route path="hesabim" element={<AccountPage />} />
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
              heading="h1"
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
