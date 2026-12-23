import { Link, Route, Routes } from 'react-router-dom';
import { RequireAuth, useAuth } from './auth/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import { Band, Empty } from './components/ui.jsx';
import { CountsProvider } from './lib/counts.jsx';
import Announcements from './pages/Announcements.jsx';
import AuditLog from './pages/AuditLog.jsx';
import Inbox from './pages/Inbox.jsx';
import ListingDetail from './pages/ListingDetail.jsx';
import Listings from './pages/Listings.jsx';
import Login from './pages/Login.jsx';
import Money from './pages/Money.jsx';
import OrderDetail from './pages/OrderDetail.jsx';
import Orders from './pages/Orders.jsx';
import UserDetail from './pages/UserDetail.jsx';
import Overview from './pages/Overview.jsx';
import Users, { RiskFlagsPage, StaffPage } from './pages/Users.jsx';

const PAGES = [
  { path: '/', element: <Overview /> },
  { path: '/inbox', element: <Inbox /> },
  { path: '/listings', element: <Listings /> },
  { path: '/listings/:id', element: <ListingDetail /> },
  { path: '/risk', element: <RiskFlagsPage /> },
  { path: '/staff', element: <StaffPage /> },
  { path: '/users', element: <Users /> },
  { path: '/users/:id', element: <UserDetail /> },
  { path: '/orders', element: <Orders /> },
  { path: '/orders/:ref', element: <OrderDetail /> },
  { path: '/money', element: <Money /> },
  { path: '/announcements', element: <Announcements /> },
  { path: '/audit', element: <AuditLog /> },
];

function Message({ title, children }) {
  return (
    <>
      <Band title={title} />
      <div className="page">
        <div className="pane">
          <Empty icon="lock" title={title} action={<Link className="btn btn-secondary" to="/">Go to the overview</Link>}>
            {children}
          </Empty>
        </div>
      </div>
    </>
  );
}

function Console() {
  const { can, roleLabel } = useAuth();
  return (
    <CountsProvider>
      <Layout>
        <Routes>
          {PAGES.map((p) => (
            <Route
              key={p.path}
              path={p.path}
              element={can(p.path) ? p.element : <Message title="Super admins only">Your role ({roleLabel}) can’t open this page. Ask a Super admin if you need it.</Message>}
            />
          ))}
          <Route path="*" element={<Message title="Page not found">This address doesn’t match any page in the console.</Message>} />
        </Routes>
      </Layout>
    </CountsProvider>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/*"
        element={
          <RequireAuth>
            <Console />
          </RequireAuth>
        }
      />
    </Routes>
  );
}
