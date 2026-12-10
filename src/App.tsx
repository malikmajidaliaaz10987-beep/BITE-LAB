import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { WhatsAppFloatingButton } from './components/WhatsAppFloatingButton';
import { HomePage } from './pages/HomePage';
import { MenuPage } from './pages/MenuPage';
import { AboutPage } from './pages/AboutPage';
import { OffersPage } from './pages/OffersPage';
import { ContactOrderPage } from './pages/ContactOrderPage';
import { FaqPage } from './pages/FaqPage';
import { AdminDashboard } from './pages/AdminDashboard';
import { MenuCategory } from './types';

function AppShell() {
  const { route, toast } = useApp();
  const [menuCategory, setMenuCategory] = useState<MenuCategory | 'All'>('All');

  if (route === '/admin') {
    return (
      <>
        <AdminDashboard />
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-50 bg-[#1B1716] text-[#FFF0DC] px-4 py-3 rounded-xl text-sm font-medium shadow-2xl border border-[#FF4B16]/50"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#101010] text-white">
      <Navbar />
      <main className="flex-1">
        {route === '/' && (
          <HomePage onSelectCategory={(cat) => setMenuCategory(cat)} />
        )}
        {route === '/menu' && (
          <MenuPage
            initialCategory={menuCategory}
            onCategoryChange={setMenuCategory}
          />
        )}
        {route === '/about' && <AboutPage />}
        {route === '/offers' && <OffersPage />}
        {route === '/contact' && <ContactOrderPage />}
        {route === '/faq' && <FaqPage />}
      </main>
      <Footer />
      <CartDrawer />
      <WhatsAppFloatingButton />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-50 bg-[#1B1716] text-[#FFF0DC] px-4 py-3 rounded-xl text-sm font-medium shadow-2xl border border-[#FF4B16]/50"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
