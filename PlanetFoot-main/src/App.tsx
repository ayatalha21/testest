import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Index from "./pages/Index.tsx";
import NotFound from "./pages/NotFound.tsx";
import Login from "./pages/auth/Login.tsx";
import Register from "./pages/auth/Register.tsx";
import ForgotPassword from "./pages/auth/ForgotPassword.tsx";
import Booking from "./pages/Booking.tsx";
import MyReservations from "./pages/client/MyReservations.tsx";

import { AdminLayout } from "./components/admin/AdminLayout.tsx";
import AdminLogin from "./pages/admin/Login.tsx";
import AdminDashboard from "./pages/admin/Dashboard.tsx";
import AdminReservations from "./pages/admin/Reservations.tsx";
import AdminClients from "./pages/admin/Clients.tsx";
import AdminCalendar from "./pages/admin/Calendar.tsx";
import AdminProfile from "./pages/admin/Profile.tsx";
import ClientDetails from "./pages/admin/ClientDetails.tsx";
import ReservationDetails from "./pages/admin/ReservationDetails.tsx";
import AdminTerrains from "./pages/admin/Terrains.tsx";
import TerrainForm from "./pages/admin/TerrainForm.tsx";
import TerrainDetails from "./pages/admin/TerrainDetails.tsx";
import AdminPricing from "./pages/admin/Pricing.tsx";
import AdminSchedule from "./pages/admin/BusinessHours";
import AdminSubscriptions from "./pages/admin/Subscriptions.tsx";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/booking" element={<Booking />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/my-reservations" element={<MyReservations />} />
          
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="reservations" element={<AdminReservations />} />
            <Route path="reservations/:id" element={<ReservationDetails />} />
            <Route path="clients" element={<AdminClients />} />
            <Route path="clients/:id" element={<ClientDetails />} />
            <Route path="calendar" element={<AdminCalendar />} />
            <Route path="terrains" element={<AdminTerrains />} />
            <Route path="terrains/new" element={<TerrainForm />} />
            <Route path="terrains/edit/:id" element={<TerrainForm />} />
            <Route path="terrains/:id" element={<TerrainDetails />} />
            <Route path="pricing" element={<AdminPricing />} />
            <Route path="schedule" element={<AdminSchedule />} />
            <Route path="subscriptions" element={<AdminSubscriptions />} />
            <Route path="profile" element={<AdminProfile />} />
          </Route>

          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
