import { StoreProvider, useStore } from './lib/store';
import { useRoute } from './lib/router';
import { ToastProvider } from './components/ui';
import { Layout } from './components/Layout';
import { Login } from './components/Login';
import Dashboard from './pages/Dashboard';
import Marketplace from './pages/Marketplace';
import QuickAccess from './pages/QuickAccess';
import Sponsor from './pages/Sponsor';
import Wallet from './pages/Wallet';
import GroupOrder from './pages/GroupOrder';
import CostLens from './pages/CostLens';
import Cart from './pages/Cart';
import Orders from './pages/Orders';

function Router() {
  const route = useRoute();
  switch (route) {
    case '/meals': return <Marketplace />;
    case '/quick': return <QuickAccess />;
    case '/sponsor': return <Sponsor />;
    case '/wallet': return <Wallet />;
    case '/group': return <GroupOrder />;
    case '/costlens': return <CostLens />;
    case '/cart': return <Cart />;
    case '/orders': return <Orders />;
    default: return <Dashboard />;
  }
}

function Shell() {
  const { state } = useStore();
  if (!state.user) return <Login />;
  return (
    <Layout>
      <Router />
    </Layout>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <StoreProvider>
        <Shell />
      </StoreProvider>
    </ToastProvider>
  );
}
