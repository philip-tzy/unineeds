import { Navigate, Route, Routes } from "react-router-dom";
import PublicLayout from "./layouts/PublicLayout.jsx";
import BuyerLayout from "./layouts/BuyerLayout.jsx";
import SellerDashboardLayout from "./layouts/SellerDashboardLayout.jsx";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";
import SellerApprovalRoute from "./routes/SellerApprovalRoute.jsx";
import HomePage from "./pages/HomePage.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Profile from "./pages/Profile.jsx";
import BuyerHome from "./pages/buyer/Home.jsx";
import ProductDetail from "./pages/buyer/ProductDetail.jsx";
import Cart from "./pages/buyer/Cart.jsx";
import Checkout from "./pages/buyer/Checkout.jsx";
import Payment from "./pages/buyer/Payment.jsx";
import MyOrders from "./pages/buyer/MyOrders.jsx";
import OrderDetail from "./pages/buyer/OrderDetail.jsx";
import SellerDashboard from "./pages/seller/SellerDashboard.jsx";
import SellerProducts from "./pages/seller/SellerProducts.jsx";
import SellerOrders from "./pages/seller/SellerOrders.jsx";
import SellerOrderDetail from "./pages/seller/SellerOrderDetail.jsx";
import WaitingApproval from "./pages/seller/WaitingApproval.jsx";
import AdminSellerApprovals from "./pages/admin/AdminSellerApprovals.jsx";

function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
      </Route>

      <Route
        path="buyer"
        element={
          <ProtectedRoute allowedRoles={["buyer"]}>
            <BuyerLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/buyer/home" replace />} />
        <Route path="home" element={<BuyerHome />} />
        <Route path="products/:productId" element={<ProductDetail />} />
        <Route path="cart" element={<Cart />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="orders" element={<MyOrders />} />
        <Route path="orders/:orderId" element={<OrderDetail />} />
        <Route path="orders/:orderId/payment" element={<Payment />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      <Route
        path="seller"
        element={
          <ProtectedRoute allowedRoles={["seller"]}>
            <SellerDashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/seller/dashboard" replace />} />
        <Route path="waiting-approval" element={<WaitingApproval />} />
        <Route path="dashboard" element={<SellerApprovalRoute><SellerDashboard /></SellerApprovalRoute>} />
        <Route path="products" element={<SellerApprovalRoute><SellerProducts /></SellerApprovalRoute>} />
        <Route path="orders" element={<SellerApprovalRoute><SellerOrders /></SellerApprovalRoute>} />
        <Route path="orders/:orderId" element={<SellerApprovalRoute><SellerOrderDetail /></SellerApprovalRoute>} />
        <Route path="profile" element={<Profile />} />
      </Route>

      <Route
        path="admin/seller-approvals"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <AdminSellerApprovals />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
