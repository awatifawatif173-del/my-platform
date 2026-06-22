import { lazy, Suspense, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Outlet } from 'react-router-dom';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { ProductPage } from './pages/ProductPage';
import { GeoBlock } from './components/GeoBlock';
import { startTracking } from './lib/tracking';
import { initStorefrontPixels, trackPageView } from './lib/pixels';
import { StorefrontChromeProvider } from './components/StorefrontChrome';

// Landing pages (Home, Product) stay eager so ad traffic paints instantly.
// Secondary pages are split out of the initial bundle.
const CollectionsPage = lazy(() => import('./pages/CollectionsPage').then((m) => ({ default: m.CollectionsPage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const ContactPage = lazy(() => import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })));
const AdminApp = lazy(() => import('./admin/AdminApp'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

/** Re-fire the pixels' PageView on every client-side navigation. The first
 *  load is already covered by init, so we skip the initial mount and only fire
 *  on subsequent route changes (no double-count). */
function PixelPageViews() {
  const { pathname } = useLocation();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    trackPageView();
  }, [pathname]);
  return null;
}

function PublicLayout() {
  useEffect(() => {
    startTracking();
    void initStorefrontPixels();
  }, []);

  return (
    <GeoBlock>
      <StorefrontChromeProvider>
        <PixelPageViews />
        <div className="font-body bg-background text-foreground min-h-0 flex flex-col">
          <Header />
          <main className="flex-1">
            <Suspense fallback={<div className="min-h-[50vh]" aria-hidden="true" />}>
              <Outlet />
            </Suspense>
          </main>
          <Footer />
        </div>
      </StorefrontChromeProvider>
    </GeoBlock>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm text-[#7A5C40]">Chargement…</div>}>
              <AdminApp />
            </Suspense>
          }
        />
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
