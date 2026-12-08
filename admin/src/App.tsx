import React from 'react';
import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
    mutations: { retry: 0 },
  },
});

// ── Auth pages ──────────────────────────────────────────────────────────────
import LoginPage from './pages/auth/LoginPage';
import GoogleCallbackPage from './pages/auth/GoogleCallbackPage';
import GoogleLinkCallbackPage from './pages/auth/GoogleLinkCallbackPage';
import SignupPage from './pages/auth/SignupPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';

// ── Dashboard ────────────────────────────────────────────────────────────────
import AdminDashboard from './pages/dashboard/AdminDashboard';

// ── Catalog (sidebar group) ──────────────────────────────────────────────────
import KatalogPage from './pages/catalog/KatalogPage';
const KatalogFormPage = lazy(() => import('./pages/catalog/KatalogFormPage'));
const PricingPage = lazy(() => import('./pages/catalog/PricingPage'));
const GalleryPage = lazy(() => import('./pages/catalog/GalleryPage'));
const GalleryEditPage = lazy(() => import('./pages/catalog/GalleryEditPage'));
const CalendarPage = lazy(() => import('./pages/catalog/CalendarPage'));
const CalendarExportPage = lazy(() => import('./pages/catalog/CalendarExportPage'));
const CalendarBlockPage = lazy(() => import('./pages/catalog/CalendarBlockPage'));
const CalendarPricePage  = lazy(() => import('./pages/catalog/CalendarPricePage'));
const JsonSyncPage       = lazy(() => import('./pages/catalog/JsonSyncPage'));
const OtaSyncListPage    = lazy(() => import('./pages/catalog/OtaSyncListPage'));
const OtaSyncDetailPage  = lazy(() => import('./pages/catalog/OtaSyncDetailPage'));
const OtaIcsPage         = lazy(() => import('./pages/ota/OtaIcsPage'));
const OtaApiPage         = lazy(() => import('./pages/ota/OtaApiPage'));
const OtaGoogleCalendarPage = lazy(() => import('./pages/ota/OtaGoogleCalendarPage'));
// const TaxonomiesPage      = lazy(() => import('./pages/settings/TaxonomiesPage'));
// const TaxonomyFormPage    = lazy(() => import('./pages/settings/TaxonomyFormPage'));

const ForbiddenPage = lazy(() => import('./pages/Forbidden').then(m => ({ default: m.ForbiddenPage })));
const EditorSurveyTaskPage = lazy(() => import('./pages/tasks/EditorSurveyTaskPage'));
const TaskAdminPage = lazy(() => import('./pages/tasks/TaskAdminPage'));

const BlogPostsPage       = lazy(() => import('./pages/catalog/BlogPostsPage'));
const BlogPostFormPage    = lazy(() => import('./pages/catalog/BlogPostFormPage'));

// Channel Manager
const PropertiesPage      = lazy(() => import('./pages/channel-manager/PropertiesPage'));
const PropertyPricingPage = lazy(() => import('./pages/channel-manager/PropertyPricingPage'));
const PropertyChannelsPage= lazy(() => import('./pages/channel-manager/PropertyChannelsPage'));
const AvailabilityPage    = lazy(() => import('./pages/channel-manager/AvailabilityPage'));
const OtaBookingsPage     = lazy(() => import('./pages/channel-manager/OtaBookingsPage'));

// Operations
const LinkBookingsListPage      = lazy(() => import('./pages/operations/LinkBookingsListPage'));
const GenerateBookingLinksPage  = lazy(() => import('./pages/operations/BookingLinks'));
const CheckAvailabilityPage     = lazy(() => import('./pages/operations/CheckAvailabilityPage'));
const VillaBasePricesPage       = lazy(() => import('./pages/operations/VillaBasePricesPage'));
const VillaBasePriceFormPage    = lazy(() => import('./pages/operations/VillaBasePriceFormPage'));
const FixedPriceQuotesPage      = lazy(() => import('./pages/operations/FixedPriceQuotesPage'));
const FixedPriceQuoteFormPage   = lazy(() => import('./pages/operations/FixedPriceQuoteFormPage'));
const ChatPage                  = lazy(() => import('./pages/operations/ChatPage'));

// Reservations
const ReservationListPage               = lazy(() => import('./pages/reservations/ReservationListPage'));
const ReservationWorkspacePage          = lazy(() => import('./pages/reservations/ReservationWorkspacePage'));
const ReservationRequestsPage           = lazy(() => import('./pages/reservations/ReservationRequestsPage'));
const ReservationRequestWorkspacePage   = lazy(() => import('./pages/reservations/ReservationRequestWorkspacePage'));
const ReservationOffersPage             = lazy(() => import('./pages/reservations/ReservationOffersPage'));
const ReservationOfferCreatePage        = lazy(() => import('./pages/reservations/ReservationOfferCreatePage'));
const ReservationOfferDetailPage        = lazy(() => import('./pages/reservations/ReservationOfferDetailPage'));
const BookingReviewsPage                = lazy(() => import('./pages/bookings/BookingReviewsPage'));
const BookingTracesPage                 = lazy(() => import('./pages/bookings/BookingTracesPage'));

// Invoices
const InvoicesPage = lazy(() => import('./pages/invoices/InvoicesPage'));
const InvoicePdfPreviewPage = lazy(() => import('./pages/invoices/InvoicePdfPreviewPage'));
const InvoiceArchivesPage   = lazy(() => import('./pages/invoices/InvoiceArchivesPage'));

// System
const UsersPage     = lazy(() => import('./pages/system/UsersPage'));
const RolesPage     = lazy(() => import('./pages/system/RolesPage'));
const RoleFormPage  = lazy(() => import('./pages/system/RoleFormPage'));
const CustomersPage = lazy(() => import('./pages/system/CustomersPage'));
const UserSettingsPage = lazy(() => import('./pages/draft/UserSettingsPage'));

// Public pages
const BookingPage = lazy(() => import('./pages/public/BookingPage'));
const CancelBookingPage = lazy(() => import('./pages/public/CancelBookingPage'));
const BookingTracePage = lazy(() => import('./pages/public/BookingTracePage'));
const ReviewPage = lazy(() => import('./pages/public/ReviewPage'));
const PublicPaymentPage = lazy(() => import('./pages/PublicPaymentPage'));
const PaymentFinishPage = lazy(() => import('./pages/public/PaymentFinishPage'));
const PaymentErrorPage = lazy(() => import('./pages/public/PaymentErrorPage'));
const PaymentRedirectPage = lazy(() => import('./pages/public/PaymentRedirectPage'));
const BookingSuccessPage = lazy(() => import('./pages/public/BookingSuccessPage'));

function AppRoutes() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-primary" />
          <p className="text-sm text-muted-foreground animate-pulse">Loading...</p>
        </div>
      </div>
    }>
      <Routes>
        {/* Auth & Error Pages */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/auth/google/callback" element={<GoogleCallbackPage />} />
        <Route path="/auth/google/link/callback" element={<GoogleLinkCallbackPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/403" element={<ForbiddenPage />} />

        {/* Task Wizard for Editor (Full Screen, outside standard sidebar) */}
        <Route path="/editor/survey-task" element={<EditorSurveyTaskPage />} />

        {/* Protected Routes */}
        <Route element={<ProtectedRoute />}>
          {/* Dashboard */}
          <Route path="/admin" element={<AdminDashboard />} />

          {/* Catalog */}
          <Route path="/katalog" element={<KatalogPage />} />
          <Route path="/katalog/create" element={<KatalogFormPage />} />
          <Route path="/katalog/:slug/edit" element={<KatalogFormPage />} />
          <Route path="/gallery" element={<GalleryPage />} />
          <Route path="/gallery/:villaSlug/:mediaId" element={<GalleryEditPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/calendar/export" element={<CalendarExportPage />} />
          <Route path="/calendar/block" element={<CalendarBlockPage />} />
          <Route path="/calendar/update-price" element={<CalendarPricePage />} />
          {/* Sync OTA Split Routes */}
          <Route path="/ota/ics" element={<OtaIcsPage />} />
          <Route path="/ota/ics/:villaId" element={<OtaIcsPage />} />
          <Route path="/ota/api" element={<OtaApiPage />} />
          <Route path="/ota/api/:villaId" element={<OtaApiPage />} />
          <Route path="/ota/google-calendar" element={<OtaGoogleCalendarPage />} />

          {/* Legacy aliases */}
          <Route path="/ota-sync" element={<OtaIcsPage />} />
          <Route path="/ota-sync/:villaId" element={<OtaIcsPage />} />
          <Route path="/admin/json-sync" element={<JsonSyncPage />} />
          {/* <Route path="/admin/settings/taxonomies" element={<TaxonomiesPage />} /> */}
          {/* <Route path="/admin/settings/taxonomies/create" element={<TaxonomyFormPage />} /> */}
          {/* <Route path="/admin/settings/taxonomies/:id/edit" element={<TaxonomyFormPage />} /> */}

          {/* Legacy alias */}
          <Route path="/admin/villas" element={<KatalogPage />} />

{/* Task monitoring (admin → editor) */}
           <Route path="/admin/tasks" element={<TaskAdminPage />} />

           // ── [TEMPORARILY COMMENTED UNUSED ROUTES] ──
           // Blog
           <Route path="/admin/blog-posts" element={<BlogPostsPage />} />
           <Route path="/admin/blog-posts/create" element={<BlogPostFormPage />} />
           <Route path="/admin/blog-posts/:id/edit" element={<BlogPostFormPage />} />

           // Channel Manager
           <Route path="/ota/properties" element={<PropertiesPage />} />
           <Route path="/ota/properties/:id/pricing" element={<PropertyPricingPage />} />
           <Route path="/ota/properties/:id/channels" element={<PropertyChannelsPage />} />
           <Route path="/ota/properties/:id/calendar" element={<PropertyPricingPage />} />
           <Route path="/ota/availability" element={<AvailabilityPage />} />
           <Route path="/ota/bookings" element={<OtaBookingsPage />} />

           // Operations
           <Route path="/admin/booking-links" element={<LinkBookingsListPage />} />
           <Route path="/admin/booking-links/check-availability" element={<CheckAvailabilityPage />} />
           <Route path="/admin/booking-links/generate" element={<GenerateBookingLinksPage />} />
           <Route path="/admin/villa-base-prices" element={<VillaBasePricesPage />} />
           <Route path="/admin/villa-base-prices/create" element={<VillaBasePriceFormPage />} />
           <Route path="/admin/villa-base-prices/:id/edit" element={<VillaBasePriceFormPage />} />
           <Route path="/admin/fixed-price-quotes" element={<FixedPriceQuotesPage />} />
           <Route path="/admin/fixed-price-quotes/create" element={<FixedPriceQuoteFormPage />} />
           <Route path="/admin/fixed-price-quotes/:id/edit" element={<FixedPriceQuoteFormPage />} />
           <Route path="/admin/chat" element={<ChatPage />} />

           // Reservations
           <Route path="/admin/reservations" element={<ReservationListPage />} />
           <Route path="/admin/reservations/:id" element={<ReservationWorkspacePage />} />
           <Route path="/admin/reservation-requests" element={<ReservationRequestsPage />} />
           <Route path="/admin/reservation-requests/:id" element={<ReservationRequestWorkspacePage />} />
           <Route path="/admin/reservation-offers" element={<ReservationOffersPage />} />
           <Route path="/admin/reservation-offers/create" element={<ReservationOfferCreatePage />} />
           <Route path="/admin/reservation-offers/:id" element={<ReservationOfferDetailPage />} />
           <Route path="/admin/bookings" element={<ReservationListPage />} />
           <Route path="/admin/booking-reviews" element={<BookingReviewsPage />} />
           <Route path="/admin/booking-traces" element={<BookingTracesPage />} />

           // Invoices
           <Route path="/admin/invoices" element={<InvoicesPage />} />
           <Route path="/admin/invoice/:id/preview" element={<InvoicePdfPreviewPage />} />
           <Route path="/admin/invoice-archives" element={<InvoiceArchivesPage />} />

           // System
           <Route path="/admin/users" element={<UsersPage />} />
           <Route path="/admin/customers" element={<CustomersPage />} />
           <Route path="/admin/roles" element={<RolesPage />} />
           <Route path="/admin/roles/create" element={<RoleFormPage />} />
           <Route path="/admin/roles/:id/edit" element={<RoleFormPage />} />

           // Misc
           <Route path="/admin/settings" element={<UserSettingsPage />} />

           // Public
           <Route path="/booking/:villaId" element={<BookingPage />} />
           <Route path="/cancel-booking" element={<CancelBookingPage />} />
           <Route path="/bktrace" element={<BookingTracePage />} />
           <Route path="/booking/trace" element={<BookingTracePage />} />
           <Route path="/review" element={<ReviewPage />} />
           <Route path="/pay/invoice" element={<PublicPaymentPage />} />
           <Route path="/booking/pay" element={<PaymentRedirectPage />} />
           <Route path="/booking/success" element={<BookingSuccessPage />} />
           <Route path="/booking/payment-finish" element={<PaymentFinishPage />} />
           <Route path="/booking/payment-error" element={<PaymentErrorPage />} />
        </Route>

        {/* Default redirects */}
        <Route path="/" element={<Navigate to="/admin" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Suspense>
  );
}

import { Toaster } from 'sonner';
import { TooltipProvider } from '@/components/ui/tooltip';

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={0}>
        <Router>
          <GoogleOAuthProvider clientId="970152196417-5klnvob7qpuo7uapaqru0p4k7kvofhnj.apps.googleusercontent.com">
            <AuthProvider>
              <AppRoutes />
              <Toaster position="top-right" richColors />
            </AuthProvider>
          </GoogleOAuthProvider>
        </Router>
      </TooltipProvider>
    </QueryClientProvider>
  );
}
