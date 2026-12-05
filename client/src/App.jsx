import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/layout/ProtectedRoute';
import { PageLoader } from './components/ui/feedback';

/* ------------------------------ Public pages ------------------------------ */
const Home = lazy(() => import('./pages/Home'));
const About = lazy(() => import('./pages/About'));
const MenuPage = lazy(() => import('./pages/MenuPage'));
const FoodDetail = lazy(() => import('./pages/FoodDetail'));
const OrderOnline = lazy(() => import('./pages/OrderOnline'));
const CartPage = lazy(() => import('./pages/CartPage'));
const Checkout = lazy(() => import('./pages/Checkout'));
const PaymentResult = lazy(() => import('./pages/PaymentResult'));
const Reservations = lazy(() => import('./pages/Reservations'));
const Events = lazy(() => import('./pages/Events'));
const Gallery = lazy(() => import('./pages/Gallery'));
const Contact = lazy(() => import('./pages/Contact'));
const QRMenu = lazy(() => import('./pages/QRMenu'));
const NotFound = lazy(() => import('./pages/NotFound'));

/* --------------------------------- Auth ---------------------------------- */
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));
const VerifyEmail = lazy(() => import('./pages/auth/VerifyEmail'));

/* --------------------------- Customer dashboard --------------------------- */
const AccountLayout = lazy(() => import('./pages/customer/AccountLayout'));
const AccountOverview = lazy(() => import('./pages/customer/Overview'));
const AccountOrders = lazy(() => import('./pages/customer/Orders'));
const AccountOrderDetail = lazy(() => import('./pages/customer/OrderDetail'));
const AccountReservations = lazy(() => import('./pages/customer/Reservations'));
const AccountEvents = lazy(() => import('./pages/customer/Events'));
const AccountPayments = lazy(() => import('./pages/customer/Payments'));
const AccountAddresses = lazy(() => import('./pages/customer/Addresses'));
const AccountFavorites = lazy(() => import('./pages/customer/Favorites'));
const AccountReviews = lazy(() => import('./pages/customer/Reviews'));
const AccountNotifications = lazy(() => import('./pages/customer/Notifications'));
const AccountRewards = lazy(() => import('./pages/customer/Rewards'));
const AccountSettings = lazy(() => import('./pages/customer/Settings'));

/* ------------------------------ Admin panel ------------------------------- */
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const AdminOverview = lazy(() => import('./pages/admin/Overview'));
const AdminOrders = lazy(() => import('./pages/admin/Orders'));
const AdminOrderDetail = lazy(() => import('./pages/admin/OrderDetail'));
const AdminReservations = lazy(() => import('./pages/admin/Reservations'));
const AdminTables = lazy(() => import('./pages/admin/Tables'));
const AdminEvents = lazy(() => import('./pages/admin/Events'));
const AdminCustomers = lazy(() => import('./pages/admin/Customers'));
const AdminFoods = lazy(() => import('./pages/admin/Foods'));
const AdminCoupons = lazy(() => import('./pages/admin/Coupons'));
const AdminReviews = lazy(() => import('./pages/admin/Reviews'));
const AdminContent = lazy(() => import('./pages/admin/Content'));
const AdminMessages = lazy(() => import('./pages/admin/Messages'));
const AdminReports = lazy(() => import('./pages/admin/Reports'));
const AdminSettings = lazy(() => import('./pages/admin/Settings'));

function Loader() {
  return (
    <div className="pt-28">
      <PageLoader />
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<Loader />}>
      <Routes>
        <Route element={<Layout />}>
          {/* Public */}
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/menu/:slug" element={<FoodDetail />} />
          <Route path="/order" element={<OrderOnline />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/reservations" element={<Reservations />} />
          <Route path="/events" element={<Events />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/qr/:tableNumber" element={<QRMenu />} />

          {/* Auth */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/verify-email" element={<VerifyEmail />} />

          {/* Checkout (auth required) */}
          <Route element={<ProtectedRoute />}>
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/payment/:result" element={<PaymentResult />} />
          </Route>

          {/* Customer dashboard */}
          <Route element={<ProtectedRoute />}>
            <Route path="/account" element={<AccountLayout />}>
              <Route index element={<AccountOverview />} />
              <Route path="orders" element={<AccountOrders />} />
              <Route path="orders/:id" element={<AccountOrderDetail />} />
              <Route path="reservations" element={<AccountReservations />} />
              <Route path="events" element={<AccountEvents />} />
              <Route path="payments" element={<AccountPayments />} />
              <Route path="addresses" element={<AccountAddresses />} />
              <Route path="favorites" element={<AccountFavorites />} />
              <Route path="reviews" element={<AccountReviews />} />
              <Route path="notifications" element={<AccountNotifications />} />
              <Route path="rewards" element={<AccountRewards />} />
              <Route path="settings" element={<AccountSettings />} />
            </Route>
          </Route>

          {/* Admin */}
          <Route element={<ProtectedRoute role="admin" />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminOverview />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="orders/:id" element={<AdminOrderDetail />} />
              <Route path="reservations" element={<AdminReservations />} />
              <Route path="tables" element={<AdminTables />} />
              <Route path="events" element={<AdminEvents />} />
              <Route path="customers" element={<AdminCustomers />} />
              <Route path="foods" element={<AdminFoods />} />
              <Route path="coupons" element={<AdminCoupons />} />
              <Route path="reviews" element={<AdminReviews />} />
              <Route path="content" element={<AdminContent />} />
              <Route path="messages" element={<AdminMessages />} />
              <Route path="reports" element={<AdminReports />} />
              <Route path="settings" element={<AdminSettings />} />
            </Route>
          </Route>

          <Route path="/404" element={<NotFound />} />
          <Route path="*" element={<Navigate to="/404" replace />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
