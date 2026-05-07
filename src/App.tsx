import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Outlet } from 'react-router-dom';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { CollectionsPage } from './pages/CollectionsPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { ProductPage } from './pages/ProductPage';
import { GeoBlock } from './components/GeoBlock';
import { startTracking } from './lib/tracking';
import { initStorefrontPixels } from './lib/pixels';

const AdminApp = lazy(() => import('./admin/AdminApp'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function PublicLayout() {
  // Start visitor tracking + pixel init for the storefront on mount
  useEffect(() => {
    startTracking();
    void initStorefrontPixels();
  }, []);

  return (
    <GeoBlock>
      <div className="font-body bg-background text-foreground min-h-0 flex flex-col">
        <Header />
        <main className="flex-1">
          <Outlet />
        </main>
        <Footer />
      </div>
    </GeoBlock>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        {/* Admin (isolated layout, lazy-loaded) */}
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm text-[#7A5C40]">Chargement…</div>}>
              <AdminApp />
            </Suspense>
          }
        />

        {/* Public storefront */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/products/:slug" element={<ProductPage />} />
          <Route path="/collections" element={<CollectionsPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
