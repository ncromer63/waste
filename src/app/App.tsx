import { BrowserRouter, Link, Route, Routes } from 'react-router';
import { EmptyState } from '../components/ui/feedback.tsx';
import { AuthProvider } from '../features/auth/AuthContext.tsx';
import { AuthPage } from '../features/auth/AuthPage.tsx';
import { HomeRedirect, RequireRole } from '../features/auth/routes.tsx';
import { CitizenPage } from '../features/citizen/CitizenPage.tsx';
import { DepositPage } from '../features/deposits/DepositPage.tsx';
import { KvkkPage } from '../features/legal/KvkkPage.tsx';
import { OperatorPage } from '../features/operator/OperatorPage.tsx';
import { PlaceholderPage } from '../features/status/PlaceholderPage.tsx';
import { StatusPage } from '../features/status/StatusPage.tsx';
import { AppLayout } from '../layouts/AppLayout.tsx';

// Rotalar MIMARI.md §11 ekranlarina karsilik gelir. Yonetim paneli V3'te gelir.
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomeRedirect />} />
        <Route path="giris" element={<AuthPage />} />
        <Route path="kvkk" element={<KvkkPage />} />
        <Route path="durum" element={<StatusPage />} />
        <Route element={<RequireRole roles={['CITIZEN']} />}>
          <Route path="vatandas" element={<CitizenPage />} />
          <Route path="teslim" element={<DepositPage />} />
        </Route>
        <Route element={<RequireRole roles={['OPERATOR', 'ADMIN']} />}>
          <Route path="gorevli" element={<OperatorPage />} />
        </Route>
        <Route element={<RequireRole roles={['ADMIN']} />}>
          <Route path="yonetim" element={<PlaceholderPage title="Yönetici paneli" version="V3" />} />
        </Route>
        <Route
          path="*"
          element={
            <EmptyState title="Sayfa bulunamadı">
              <Link to="/" className="underline">
                Ana sayfaya dönün
              </Link>
            </EmptyState>
          }
        />
      </Route>
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
