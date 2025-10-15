import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "../styles/ProfilePage.css";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { doc, setDoc, updateDoc, getDoc } from "firebase/firestore";
import { db } from "../Firebase/Firebase";

function ProfilePage() {
  const { currentUser, logout, updateUserProfile, updateUserPassword } = useAuth();
  const navigate = useNavigate();

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editPhoto, setEditPhoto] = useState("");
  const [newPhotoFile, setNewPhotoFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [editPassword, setEditPassword] = useState("");
  const [saving, setSaving] = useState(false);

  // ✅ تحميل البيانات الحالية
  useEffect(() => {
    if (currentUser) {
      setEditName(currentUser.displayName || "");
      setEditPhoto(currentUser.photoURL || "");
    }
  }, [currentUser]);

  if (!currentUser) {
    return <div className="profile-error">⚠ No user logged in</div>;
  }

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("✅ Logged out successfully!");
      navigate("/login");
    } catch (error) {
      console.error("Failed to log out", error);
      toast.error("❌ Failed to log out");
    }
  };

  // ✅ تحديث Firestore
  const updateUserInFirestore = async (userData) => {
    try {
      const userRef = doc(db, "users", currentUser.uid);
      const userDoc = await getDoc(userRef);

      if (userDoc.exists()) {
        await updateDoc(userRef, {
          name: userData.name,
          photoUrl: userData.photoUrl,
          lastUpdated: new Date(),
        });
      } else {
        await setDoc(userRef, {
          id: currentUser.uid,
          email: currentUser.email,
          name: userData.name,
          photoUrl: userData.photoUrl,
          createdAt: new Date(),
          lastUpdated: new Date(),
        });
      }
    } catch (error) {
      console.error("Error updating Firestore:", error);
      throw error;
    }
  };

  const handleSaveChanges = async () => {
    try {
      setSaving(true);

      let photoUrl = editPhoto;

      // ✅ لو في صورة جديدة، نرفعها ونجيب URL
      if (newPhotoFile) {
        const storage = getStorage();
        const storageRef = ref(storage, `users_images/${currentUser.uid}`);
        await uploadBytes(storageRef, newPhotoFile);
        photoUrl = await getDownloadURL(storageRef);
        setEditPhoto(photoUrl);
      }

      // ✅ تحديث Firebase Auth (لازم displayName و photoURL)
      await updateUserProfile({
        displayName: editName,
        photoURL: photoUrl,
      });

      // ✅ تحديث Firestore (name + photoUrl)
      await updateUserInFirestore({
        name: editName,
        photoUrl: photoUrl,
      });

      // ✅ تحديث الباسورد لو موجود
      if (editPassword.trim()) {
        await updateUserPassword(editPassword);
      }

      toast.success("✅ Profile updated successfully!");
      setIsEditOpen(false);
      setEditPassword("");
      setNewPhotoFile(null);
      setPreviewUrl(null);
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error("❌ Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="profile-container">
      <div className="profile-header">
        <h2>User Profile</h2>
        <p>Manage your account information</p>
      </div>

      <div className="profile-content">
        <div className="profile-image-section">
          <img
            src={previewUrl || currentUser.photoURL || "https://via.placeholder.com/150"}
            alt="Profile"
            className="profile-image"
          />
        </div>

        <div className="profile-details">
          <div className="detail-row">
            <span className="detail-label">Name:</span>
            <span className="detail-value">{currentUser.displayName || "No name provided"}</span>
          </div>

          <div className="detail-row">
            <span className="detail-label">Email:</span>
            <span className="detail-value">{currentUser.email}</span>
          </div>

          <div className="detail-row">
            <span className="detail-label">Account Created:</span>
            <span className="detail-value">
              {currentUser.metadata?.creationTime
                ? new Date(currentUser.metadata.creationTime).toLocaleString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "Unknown"}
            </span>
          </div>
        </div>

        <div className="profile-actions">
          <button className="edit-btn" onClick={() => setIsEditOpen(true)}>
            Edit Profile
          </button>
          <button className="logout-btn" onClick={handleLogout}>
            Log Out
          </button>
        </div>
      </div>

      {/* ✅ Popup للتعديل */}
      {isEditOpen && (
        <div className="popup-overlay">
          <div className="popup">
            <h3>Edit Profile</h3>

            <label>Name:</label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
            />

            <label>Change Photo:</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files[0];
                if (file) {
                  setNewPhotoFile(file);
                  setPreviewUrl(URL.createObjectURL(file));
                }
              }}
            />
{/* 
            <label>New Password:</label>
            <input
              type="password"
              value={editPassword}
              onChange={(e) => setEditPassword(e.target.value)}
            /> */}

            <div className="popup-actions">
              <button onClick={handleSaveChanges} disabled={saving}>
                {saving ? "Saving..." : "Save"}
              </button>
              <button onClick={() => setIsEditOpen(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProfilePage;
