import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import Dashboard from "../components/pages/dashboard/Dashboard";

import BusinessList from "../components/pages/Business/BusinessList";
import CreateBusiness from "../components/pages/Business/CreateBusiness";
import BusinessView from "../components/pages/Business/BusinessView";

import WhatsAppAccounts from "../components/pages/WhatsApp/WhatsAppAccounts";

import Templates from "../components/pages/dashboard/Templates"; // ✅ Template List (use your list component)
import CreateTemplate from "../components/pages/Templates/CreateTemplate";

// import Campaigns from "../components/pages/dashboard/Campaigns"; // ✅ Campaign List
// import CreateCampaign from "../components/pages/Campaigns/CreateCampaign"; // ✅ create page (make this file)

import Chatbot from "../components/pages/dashboard/Chatbot";

import NotFound from "../components/pages/NotFound";
import AuthLayout from "../components/layout/AuthLayout";
import LayoutShell from "../components/layout/LayoutShell";
import { useAuth } from "../hooks/useAuth";
import AuthSlide from "../components/pages/auth/AuthSlide";
import TemplateList from "../components/pages/Templates/TemplateList";
import TemplateView from "../components/pages/Templates/TemplateView";
import EditTemplate from "../components/pages/Templates/EditTemplate";
import WhatsAppCampaignForm from "../components/pages/Campaigns/WhatsAppCampaignForm";
import CampaignsList from "../components/pages/Campaigns/Campaignslist";
import ChatbotFlowBuilder from "../components/pages/ChatbotFlow/ChatbotFlowBuilder";
import InboxPage from "../components/Inbox/InboxPage";
import AgentManagementPage from "../components/Inbox/AgentManagementPage.jsx/AgentManagementPage";
import UsersPage from "../components/UserManagement/UsersPage";
import PermissionPage from "../components/Permission/PermissionPage";
import ShopTimingSettings from "../components/bussinessSetting/bussinessSetting";
import ProductsPage from "../components/pages/CreateProductModal/CreateProductModal";
import CategoriesPage from "../components/pages/CategoriesPage/CategoriesPage";
import ContactsPage from "../components/pages/contect/Contects";
import SendCampaignForm from "../components/pages/Campaigns/SendCampaignForm";

// ✅ NEW: QR menu + orders
// import PublicMenuPage from "../components/pages/PublicMenu/PublicMenuPage";
// import OrdersPage from "../components/pages/Orders/OrdersPage";
import PublicMenuPage from "../components/pages/PublicMenuPage";
import OrdersPage from "../components/pages/OrdersPage";

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;

  const token = localStorage.getItem("token");
  return user || token ? children : <Navigate to="/login" replace />;
}

// TODO: asli Contacts page component banne par isse replace karein
function Contacts() {
  return <div>Contacts</div>;
}

function RootRedirect() {
  const { user, loading } = useAuth();
  const token = localStorage.getItem("token");
  if (loading) return null;

  return user || token ? (
    <Navigate to="/dashboard" replace />
  ) : (
    <Navigate to="/login" replace />
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />

      {/* ✅ NEW: PUBLIC customer menu (bina login, Protected ke bahar) */}
      <Route path="/menu/:businessId" element={<PublicMenuPage />} />

      <Route element={<AuthLayout />}>
        <Route path="/login" element={<AuthSlide />} />
        <Route path="/signup" element={<AuthSlide />} />
      </Route>

      <Route
        element={
          <Protected>
            <LayoutShell />
          </Protected>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />

        {/* Business */}
        <Route path="/business">
          <Route index element={<BusinessList />} />
          <Route path="create" element={<CreateBusiness />} />
          <Route path=":id" element={<BusinessView />} />
        </Route>

        {/* WhatsApp */}
        <Route path="/whatsapp" element={<WhatsAppAccounts />} />
        <Route
          path="/campaigns/campaign-builder/:flowId"
          element={<ChatbotFlowBuilder />}
        />

        {/* ✅ Templates (List + Create) */}
        <Route path="/templates">
          <Route index element={<TemplateList />} />

          {/* static routes first */}
          <Route path="edit/:id" element={<EditTemplate />} />
          <Route path="create" element={<CreateTemplate />} />

          {/* dynamic last */}
          <Route path=":id" element={<TemplateView />} />
        </Route>

        {/* ✅ Campaigns (List + Create) */}
        <Route path="/campaigns">
          <Route index element={<CampaignsList />} />
          {/* Template-based create */}
          <Route path="create" element={<WhatsAppCampaignForm />} />
          {/* Simple send form */}
          <Route path="send" element={<SendCampaignForm />} />
        </Route>

        {/* ✅ Contacts */}
        <Route path="/contacts" element={<ContactsPage />} />

        {/* ✅ NEW: Orders (live order management) */}
        <Route path="/orders" element={<OrdersPage />} />

        <Route path="/inbox" element={<InboxPage />} />
        <Route path="/chatbot-inbox" element={<InboxPage />} />
        <Route path="/category-view" element={<CategoriesPage />} />
        <Route path="/Product-View" element={<ProductsPage />} />
        <Route path="/agents" element={<AgentManagementPage />} />
        <Route path="/user-management" element={<UsersPage />} />
        <Route path="/permission-management" element={<PermissionPage />} />
        <Route path="/settings" element={<ShopTimingSettings />} />

        {/* <Route path="/chatbot" element={<Chatbot />} /> */}
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}