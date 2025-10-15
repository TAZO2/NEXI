// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "./pages/Login";
import SignupPage from "./pages/Signup";
import Home from "./pages/Home";
import ProfilePage from "./pages/ProfilePage";
import MessagesPage from "./pages/Message";
import GroupsPage from "./pages/Groups";
import GroupChatPage from "./pages/GroupChatPage";
import DraftsPage from "./pages/Drafts";
import SettingsPage from "./pages/Setting";
import Chatroom from "./pages/ChatRoom";
import ChatsPage from "./pages/ChatsPage";
import AboutUs from "./pages/AboutUs";
import ContactUs from "./pages/ContactUs";
import PersistentDrawerLeft from "./components/layouts/Navbar";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { AuthProvider, useAuth } from "../../react_structure_template/src/contexts/AuthContext";

// ✨ Route محمي
function PrivateRoute({ children }) {
  const { currentUser, loading } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  return currentUser ? children : <Navigate to="/login" />;
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* ✅ بدلنا الشرط: لو فيه يوزر يروح /home، لو مفيش يروح /login */}
          <Route
            path="/"
            element={
              <PrivateRoute>
                <Navigate to="/home" replace />
              </PrivateRoute>
            }
          />

          {/* صفحات الـ Auth */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />

          {/* الصفحات جوه الـ Drawer */}
          <Route
            path="/home"
            element={
              <PrivateRoute>
                <PersistentDrawerLeft />
              </PrivateRoute>
            }
          >
            <Route index element={<Home />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="groups" element={<GroupsPage />} />
            <Route path="group/:groupId" element={<GroupChatPage />} />
            <Route path="drafts" element={<DraftsPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="chats" element={<ChatsPage />} />
            <Route path="chat/:chatId" element={<Chatroom />} />
            <Route path="contact" element={<ContactUs />} />
            <Route path="about" element={<AboutUs />} />
          </Route>

          {/* 404 لأي صفحة مش موجودة */}
          <Route path="*" element={<h2>404 - Page Not Found</h2>} />
        </Routes>
      </AuthProvider>

      {/* Toast Notifications */}
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        pauseOnHover
        draggable
        theme="colored"
      />
    </BrowserRouter>
  );
}

export default App;
