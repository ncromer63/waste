import { BrowserRouter, Route, Routes } from 'react-router';
import { AppLayout } from '../layouts/AppLayout.tsx';
import { StatusPage } from '../features/status/StatusPage.tsx';
import { PlaceholderPage } from '../features/status/PlaceholderPage.tsx';

// Rotalar MIMARI.md §11 ekranlarina karsilik gelir. Yer tutucular ilgili surumde degistirilir.
export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<StatusPage />} />
          <Route path="giris" element={<PlaceholderPage title="Giriş / kayıt" version="V1" />} />
          <Route path="vatandas" element={<PlaceholderPage title="Vatandaş ana sayfa" version="V2" />} />
          <Route path="teslim" element={<PlaceholderPage title="Teslim oluştur" version="V1" />} />
          <Route path="gorevli" element={<PlaceholderPage title="Görevli paneli" version="V1" />} />
          <Route path="yonetim" element={<PlaceholderPage title="Yönetici paneli" version="V3" />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
