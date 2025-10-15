// src/pages/Auth.jsx
import React, { useState, useEffect } from "react";

import { useNavigate } from "react-router-dom";
import { getDatabase, onDisconnect, set, ref } from "firebase/database";
import { FaGoogle, FaFacebook, FaUpload } from "react-icons/fa";
import "../styles/Login.css";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithPopup,
  GoogleAuthProvider,
  FacebookAuthProvider,
  updateProfile,
  onAuthStateChanged,
} from "firebase/auth";
import { auth, db, storage } from "../Firebase/Firebase";
import { doc, setDoc, serverTimestamp, updateDoc } from "firebase/firestore";
import { uploadBytes, getDownloadURL } from "firebase/storage";
import { ToastContainer, toast } from "react-toastify";

export default function AuthPage() {
  const navigate = useNavigate();
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [user, setUser] = useState(null);

  const toggleMode = () => setIsSignup(!isSignup);

  // تحديث حالة المستخدم Online
  const setUserOnline = async (user) => {
    if (!user) return;
    const userRef = doc(db, "users", user.uid);
    await updateDoc(userRef, {
      isOnline: true,
      lastSeen: serverTimestamp(),
    });
  };

  // تحديث حالة المستخدم Offline
  const setUserOffline = async (user) => {
    if (!user) return;
    const userRef = doc(db, "users", user.uid);
    await updateDoc(userRef, {
      isOnline: false,
      lastSeen: serverTimestamp(),
    });
  };

  // متابعة حالة المستخدم وتحديث Online/Offline
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        await setUserOnline(currentUser);
      }
    });

    const handleBeforeUnload = async () => {
      if (user) {
        await setUserOffline(user);
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      unsubscribe();
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [user]);

  // ✅ ربط Realtime DB لما يكون فيه user
  useEffect(() => {
    if (!user) return;

    const dbRealtime = getDatabase();
    const userStatusRef = ref(dbRealtime, "status/" + user.uid);

    set(userStatusRef, { online: true, lastSeen: Date.now() });

    onDisconnect(userStatusRef).set({
      online: false,
      lastSeen: Date.now(),
    });
  }, [user]);

  // اختيار الصورة
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        toast.error("❌ Please select an image file!");
        return;
      }

      setPhotoFile(file);
      const reader = new FileReader();
      reader.onload = () => {
        setPhotoPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // تسجيل الدخول / التسجيل
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsUploading(true);

    try {
      if (isSignup) {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        let photoURL = "";
        if (photoFile) {
          const storageRef = ref(storage, `users_images/${user.uid}`);
          const snapshot = await uploadBytes(storageRef, photoFile);
          photoURL = await getDownloadURL(snapshot.ref);
        }

        await updateProfile(user, {
          displayName: name,
          photoURL: photoURL,
        });

        await setDoc(doc(db, "users", user.uid), {
          id: user.uid,
          name: user.displayName,
          email: user.email,
          photoUrl: user.photoURL,
          isOnline: true,
          lastSeen: serverTimestamp(),
          createdAt: serverTimestamp(),
        });

        toast.success("✅ Account created Successfully!");
        navigate("/home");
      } else {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        await setUserOnline(user);

        toast.success("✅ Logged in successfully!");
        navigate("/home");
      }
    } catch (err) {
      toast.error("❌ " + err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleReset = async () => {
    if (!email) {
      toast.error("❌ Please enter your email!");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email);
      toast.success("✅ Password reset email sent successfully!");
    } catch (err) {
      toast.error("❌ " + err.message);
    }
  };

  // Google login
  const loginGoogle = async () => {
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      await setDoc(doc(db, "users", user.uid), {
        id: user.uid,
        email: user.email,
        photoUrl: user.photoURL,
        name: user.displayName,
        isOnline: true,
        lastSeen: serverTimestamp(),
        createdAt: serverTimestamp(),
      });

      toast.success("✅ Logged in with Google!");
      navigate("/home");
    } catch (err) {
      toast.error("❌ " + err.message);
    }
  };

  // Facebook login
  const loginFacebook = async () => {
    try {
      const provider = new FacebookAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      await setDoc(doc(db, "users", user.uid), {
        id: user.uid,
        email: user.email,
        photoURL: user.photoURL,
        name: user.displayName,
        isOnline: true,
        lastSeen: serverTimestamp(),
        createdAt: serverTimestamp(),
      });

      toast.success("✅ Logged in with Facebook!");
      navigate("/home");
    } catch (err) {
      toast.error("❌ " + err.message);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-box">
        <h2>{isSignup ? "Sign Up" : "Login"}</h2>
        <form onSubmit={handleSubmit}>
          {isSignup && (
            <>
              <input
                type="text"
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />

              <div className="file-upload-container">
                <label htmlFor="photo-upload" className="file-upload-label">
                  <FaUpload className="icon" />
                  {photoFile ? "Change Profile Image" : "Upload Profile Image"}
                </label>
                <input
                  id="photo-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  style={{ display: "none" }}
                />
                {photoPreview && (
                  <div className="image-preview">
                    <img src={photoPreview} alt="Profile preview" />
                  </div>
                )}
              </div>
            </>
          )}

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit" disabled={isUploading}>
            {isUploading ? "Processing..." : (isSignup ? "Sign Up" : "Login")}
          </button>
        </form>

        <button onClick={handleReset} className="link-btn">
          Forgot Password?
        </button>

        <div className="social-login">
          <button onClick={loginGoogle} className="google-btn">
            <FaGoogle className="icon" />
            Continue with Google
          </button>
          <button onClick={loginFacebook} className="facebook-btn">
            <FaFacebook className="icon" />
            Continue with Facebook
          </button>
        </div>

        <p>
          {isSignup ? "Already have an account?" : "Don't have an account?"}{" "}
          <button onClick={toggleMode} className="link-btn">
            {isSignup ? "Login" : "Sign Up"}
          </button>
        </p>
      </div>
    </div>
  );
}
