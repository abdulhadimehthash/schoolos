import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { SchoolOSProvider } from './store/SchoolOSContext';
import { ToastProvider } from './components/ui/Toast';
import { AppShell } from './layout/AppShell';
import { BottomNav } from './layout/BottomNav';
import type { FeatureRoute, TabRoute } from './types';
import { HomeScreen } from './features/home/HomeScreen';
import {
  CampusTabScreen,
  HostelTabScreen,
  MoneyTabScreen,
  ProfileTabScreen,
} from './features/home/TabHubs';
import { WalletScreen } from './features/wallet/WalletScreen';
import { SplitBillScreen } from './features/split-bill/SplitBillScreen';
import { SavingsScreen } from './features/savings/SavingsScreen';
import { BorrowScreen } from './features/borrow/BorrowScreen';
import { GroupFundsScreen } from './features/group-funds/GroupFundsScreen';
import { FindItScreen } from './features/findit/FindItScreen';
import { MessMenuScreen } from './features/mess-menu/MessMenuScreen';
import { ComplaintsScreen } from './features/complaints/ComplaintsScreen';
import { RoommatesScreen } from './features/roommates/RoommatesScreen';

function getActiveTab(pathname: string): TabRoute {
  if (pathname.startsWith('/money')) return 'money';
  if (pathname.startsWith('/campus')) return 'campus';
  if (pathname.startsWith('/hostel')) return 'hostel';
  if (pathname.startsWith('/profile')) return 'profile';
  return 'home';
}

const TAB_PATHS: Record<TabRoute, string> = {
  home: '/',
  money: '/money',
  campus: '/campus',
  hostel: '/hostel',
  profile: '/profile',
};

const SchoolOSRouter: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const isFeatureScreen = location.pathname.startsWith('/app/');

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  const openFeature = (feature: FeatureRoute) => {
    navigate(`/app/${feature}`);
  };

  const goBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  return (
    <AppShell
      bottomNav={
        !isFeatureScreen ? (
          <BottomNav
            activeTab={getActiveTab(location.pathname)}
            onSelect={(tab) => navigate(TAB_PATHS[tab])}
          />
        ) : undefined
      }
    >
      <Routes>
        <Route
          path="/"
          element={
            <HomeScreen
              onOpenFeature={openFeature}
              onOpenProfile={() => navigate('/profile')}
            />
          }
        />
        <Route path="/money" element={<MoneyTabScreen onOpenFeature={openFeature} />} />
        <Route path="/campus" element={<CampusTabScreen onOpenFeature={openFeature} />} />
        <Route path="/hostel" element={<HostelTabScreen onOpenFeature={openFeature} />} />
        <Route path="/profile" element={<ProfileTabScreen />} />

        <Route path="/app/wallet" element={<WalletScreen onBack={goBack} />} />
        <Route path="/app/split-bill" element={<SplitBillScreen onBack={goBack} />} />
        <Route path="/app/savings" element={<SavingsScreen onBack={goBack} />} />
        <Route path="/app/borrow" element={<BorrowScreen onBack={goBack} />} />
        <Route path="/app/group-funds" element={<GroupFundsScreen onBack={goBack} />} />
        <Route path="/app/findit" element={<FindItScreen onBack={goBack} />} />
        <Route path="/app/mess-menu" element={<MessMenuScreen onBack={goBack} />} />
        <Route path="/app/complaints" element={<ComplaintsScreen onBack={goBack} />} />
        <Route path="/app/roommates" element={<RoommatesScreen onBack={goBack} />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
};

export function App() {
  return (
    <SchoolOSProvider>
      <ToastProvider>
        <BrowserRouter>
          <SchoolOSRouter />
        </BrowserRouter>
      </ToastProvider>
    </SchoolOSProvider>
  );
}

export default App;
