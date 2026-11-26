import Layout from '@/components/Layout';
import { useRoute } from '@/lib/router';
import DashboardPage from '@/pages/DashboardPage';
import BalancerPage from '@/pages/BalancerPage';
import MatrixPage from '@/pages/MatrixPage';
import HistoryPage from '@/pages/HistoryPage';
import AboutPage from '@/pages/AboutPage';

export default function App() {
  const route = useRoute();
  return (
    <Layout>
      {route === 'dashboard' && <DashboardPage />}
      {route === 'balancer' && <BalancerPage />}
      {route === 'matrix' && <MatrixPage />}
      {route === 'history' && <HistoryPage />}
      {route === 'about' && <AboutPage />}
    </Layout>
  );
}
