// src/contexts/AuthContext.jsx
import { createContext, useContext, useEffect, useState } from "react";
import {
  onAuthStateChanged,
  signOut,
  updateProfile,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
} from "firebase/auth";
import { auth, db } from "../Firebase/Firebase";
import { doc, updateDoc } from "firebase/firestore";
import {
  getDatabase,
  ref,
  set,
  onDisconnect,
  serverTimestamp as rtdbServerTimestamp,
} from "firebase/database";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const dbRealtime = getDatabase();

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user);

        const userStatusRef = ref(dbRealtime, `status/${user.uid}`);

        // ✅ حاول تحدث حالة المستخدم بدون ما توقف المشروع لو حصل خطأ
        try {
          await set(userStatusRef, {
            isOnline: true,
            lastSeen: rtdbServerTimestamp(),
          });

          onDisconnect(userStatusRef).set({
            isOnline: false,
            lastSeen: rtdbServerTimestamp(),
          });
        } catch (err) {
          console.warn("Realtime DB update failed:", err.message);
        }

        // تحديث Firestore (اختياري)
        try {
          const userRef = doc(db, "users", user.uid);
          await updateDoc(userRef, { isOnline: true });
        } catch (err) {
          console.warn("Firestore update failed:", err.message);
        }
      } else {
        setCurrentUser(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const handleLogout = async () => {
    if (currentUser) {
      const dbRealtime = getDatabase();
      const userStatusRef = ref(dbRealtime, `status/${currentUser.uid}`);

      try {
        await set(userStatusRef, {
          isOnline: false,
          lastSeen: rtdbServerTimestamp(),
        });
      } catch (err) {
        console.warn("Realtime DB logout update failed:", err.message);
      }

      try {
        const userRef = doc(db, "users", currentUser.uid);
        await updateDoc(userRef, {
          isOnline: false,
        });
      } catch (err) {
        console.warn("Firestore logout update failed:", err.message);
      }
    }

    await signOut(auth);
  };

  const updateUserProfile = (profileData) => {
    if (!auth.currentUser) return Promise.reject("No user logged in");
    return updateProfile(auth.currentUser, profileData);
  };

  const updateUserPassword = (newPassword) => {
    if (!auth.currentUser) return Promise.reject("No user logged in");
    return updatePassword(auth.currentUser, newPassword);
  };

  const reauthenticateUser = (email, password) => {
    if (!auth.currentUser) return Promise.reject("No user logged in");
    const credential = EmailAuthProvider.credential(email, password);
    return reauthenticateWithCredential(auth.currentUser, credential);
  };

  const value = {
    currentUser,
    logout: handleLogout,
    updateUserProfile,
    updateUserPassword,
    reauthenticateUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
