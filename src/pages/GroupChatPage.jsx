// src/pages/GroupChatPage.jsx
import { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import EmojiPicker from "emoji-picker-react";
import { db } from "../Firebase/Firebase";
import {
  collection,
  addDoc,
  orderBy,
  query,
  onSnapshot,
  serverTimestamp,
  doc,
  updateDoc,
  getDoc,
  getDocs,
  limit,
  arrayUnion,
  deleteDoc,
} from "firebase/firestore";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { useAuth } from "../contexts/AuthContext";
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  Divider,
  Avatar,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
} from "@mui/material";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import EditIcon from "@mui/icons-material/Edit";
import InsertPhotoIcon from "@mui/icons-material/InsertPhoto";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import { DeleteIcon } from "lucide-react";
import InsertEmoticonIcon from "@mui/icons-material/InsertEmoticon";
import "../styles/GroupChatPage.css";

const storage = getStorage();

const formatTimeAgo = (timestamp) => {
  if (!timestamp?.seconds) return "";
  const date = new Date(timestamp.seconds * 1000);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const getStatusIcon = (status) => {
  switch (status) {
    case "sent":
      return <span style={{ color: "gray" }}>✔</span>;
    case "delivered":
      return <span style={{ color: "gray" }}>✔✔</span>;
    case "seen":
      return <span style={{ color: "#1976d2", fontWeight: "bold" }}>✔✔</span>;
    default:
      return "";
  }
};

function GroupChatPage() {
  const { currentUser } = useAuth();
  const { groupId } = useParams();
  const [group, setGroup] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMsg, setNewMsg] = useState("");
  const [allUsers, setAllUsers] = useState([]);
  const [openAddUser, setOpenAddUser] = useState(false);
  const [editingMsgId, setEditingMsgId] = useState(null);
  const [editingMsgText, setEditingMsgText] = useState("");
  const messagesEndRef = useRef(null);
  const groupImageInputRef = useRef(null);
  const imageInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const [openImage, setOpenImage] = useState(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const [recording, setRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const chunks = useRef([]);


 const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      setMediaRecorder(recorder);

      chunks.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.current.push(e.data);
      };

      recorder.onstop = async () => {
        const blob = new Blob(chunks.current, { type: "audio/webm" });
        const fileName = `audio_${Date.now()}.webm`;
        const fileRef = ref(storage, `groups_media/${groupId}/${fileName}`);



         // ✅ احسب المدة باستخدام AudioContext
        const arrayBuffer = await blob.arrayBuffer();
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
        const durationMs = Math.round(audioBuffer.duration * 1000); // المدة بالملي ثانية

        // upload to firebase storage
        const snapshot = await uploadBytes(fileRef, blob);
        const downloadURL = await getDownloadURL(snapshot.ref);



      

        // save message in firestore
        await addDoc(collection(db, "groups", groupId, "messages"), {
          id: Date.now().toString(),
          authorId: currentUser.uid,
          authorName: currentUser.displayName,
          authorImage: currentUser.photoURL || "",
          type: "audio",
          fileName,
          mediaUrl: downloadURL,
          mediaSize: blob.size,
          mimeType: blob.type,   
          audioDuration: durationMs,
          status: "sent",
          createdAt: serverTimestamp(),
        });

        // Update last message in group
        await updateDoc(doc(db, "groups", groupId), {
          lastMessage: "🎤 Audio",
          lastMessageAt: serverTimestamp(),
        });

        // Clean up
        stream.getTracks().forEach(track => track.stop());
      };

      recorder.start();
      setRecording(true);
    } catch (err) {
      console.error("❌ Error starting recording:", err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && recording) {
      mediaRecorder.stop();
      setRecording(false);
    }
  };


        const formatDuration = (ms) => {
        const totalSec = Math.floor(ms / 1000);
        const min = Math.floor(totalSec / 60);
        const sec = totalSec % 60;
        return `${min}:${sec < 10 ? "0" : ""}${sec}`;
        };


  const handleEmojiClick = (emojiData) => {
    setNewMsg((prev) => prev + emojiData.emoji);
  };

  // حذف رسالة
  const deleteMessage = async (messageId) => {
    try {
      const msgRef = doc(db, "groups", groupId, "messages", messageId);
      await deleteDoc(msgRef);

      // جلب آخر رسالة بعد الحذف
      const messagesRef = collection(db, "groups", groupId, "messages");
      const q = query(messagesRef, orderBy("createdAt", "desc"), limit(1));
      const snapshot = await getDocs(q);

      let lastMsg = "";
      if (!snapshot.empty) {
        const last = snapshot.docs[0].data();
        if (last.type === "text") lastMsg = last.text;
        else if (last.type === "image") lastMsg = "📷 Image";
        else if (last.type === "file") lastMsg = `📎 ${last.fileName}`;
      }

      // تحديث آخر رسالة في الجروب
      const groupRef = doc(db, "groups", groupId);
      await updateDoc(groupRef, {
        lastMessage: lastMsg || "",
        lastMessageAt: serverTimestamp(),
      });
    } catch (err) {
      console.error("❌ Error deleting message:", err);
    }
  };

  // 🔹 جلب بيانات الجروب
  useEffect(() => {
    if (!groupId) return;
    const fetchGroup = async () => {
      const groupRef = doc(db, "groups", groupId);
      const snap = await getDoc(groupRef);
      if (snap.exists()) {
        setGroup({ id: snap.id, ...snap.data() });
      }
    };
    fetchGroup();
  }, [groupId]);

  // 🔹 جلب اليوزرز
  useEffect(() => {
    const q = query(collection(db, "users"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const usersList = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }));
      setAllUsers(usersList);
    });
    return () => unsubscribe();
  }, []);

  // 🔹 جلب الرسائل realtime
  useEffect(() => {
    if (!groupId) return;
    const q = query(
      collection(db, "groups", groupId, "messages"),
      orderBy("createdAt", "asc")
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }));
      setMessages(msgs);
    });
    return () => unsubscribe();
  }, [groupId]);

  // 🔹 إضافة يوزر للجروب
  const addUserToGroup = async (user) => {
    try {
      const groupRef = doc(db, "groups", groupId);
      await updateDoc(groupRef, {
        members: arrayUnion(user.id),
      });
      setOpenAddUser(false);
    } catch (err) {
      console.error("❌ Error adding user to group:", err);
    }
  };

  // 🔹 فلتر اليوزرز اللي ممكن نضيفهم (اللي مش موجودين في الجروب)
const usersToAdd = allUsers.filter(user => 
  !group?.members?.includes(user.id) && user.id !== currentUser?.uid
);
  // 🔹 تغيير صورة الجروب
  const changeGroupImage = async (file) => {
    if (!file) return;
    try {
      const fileName = `group_${groupId}_${Date.now()}.jpg`;
      const storageRef = ref(storage, `groups_images/${fileName}`);
      await uploadBytes(storageRef, file);
      const imageUrl = await getDownloadURL(storageRef);

      const groupRef = doc(db, "groups", groupId);
      await updateDoc(groupRef, {
        groupImage: imageUrl,
      });

      setGroup((prev) => ({ ...prev, groupImage: imageUrl }));
    } catch (err) {
      console.error("❌ Error uploading group image:", err);
    }
  };

  // 🔹 إرسال رسالة نصية
  const sendMessage = async (e) => {
    if (e) e.preventDefault();
    if (!newMsg.trim() || !currentUser) return;

    try {
      const docRef = await addDoc(collection(db, "groups", groupId, "messages"), {
        authorId: currentUser.uid,
        authorName: currentUser.displayName || "Anonymous",
        authorImage: currentUser.photoURL || "",
        text: newMsg,
        type: "text",
        status: "sent",
        createdAt: serverTimestamp(),
      });

      await updateDoc(docRef, { id: docRef.id });
      await updateLastMessage(newMsg, "text");
      setNewMsg("");
    } catch (err) {
      console.error("❌ Error sending message:", err);
    }
  };

  // 🔹 تحديث آخر رسالة في الجروب
  const updateLastMessage = async (message, type = "text") => {
    try {
      const groupRef = doc(db, "groups", groupId);
      let preview = "";

      if (type === "text") preview = message;
      if (type === "image") preview = "📷 Image";
      if (type === "file") preview = `📎 ${message}`;
      if (type === "audio") preview = "🎤 Audio";


      await updateDoc(groupRef, {
        lastMessage: preview,
        lastMessageAt: serverTimestamp(),
      });
    } catch (err) {
      console.error("❌ Error updating last message:", err);
    }
  };

  // 🔹 إرسال صورة
  const sendImage = async (file) => {
    if (!file) return;
    try {
      const fileName = `image_${Date.now()}.jpg`;
      const storageRef = ref(storage, `groups_media/${groupId}/${fileName}`);
      await uploadBytes(storageRef, file);
      const mediaUrl = await getDownloadURL(storageRef);

      const docRef = await addDoc(
        collection(db, "groups", groupId, "messages"),
        {
          authorId: currentUser.uid,
          authorName: currentUser.displayName || "Anonymous",
          authorImage: currentUser.photoURL || "",
          type: "image",
          fileName,
          mediaUrl,
          status: "sent",
          createdAt: serverTimestamp(),
        }
      );

      await updateDoc(docRef, { id: docRef.id });
      await updateLastMessage(null, "image");

    } catch (err) {
      console.error("❌ Error sending image:", err);
    }
  };

  // 🔹 إرسال ملف
  const sendFile = async (file) => {
    if (!file) return;
    try {
      const fileName = file.name;
      const storageRef = ref(storage, `groups_media/${groupId}/${fileName}`);
      await uploadBytes(storageRef, file);
      const fileUrl = await getDownloadURL(storageRef);

      const docRef = await addDoc(
        collection(db, "groups", groupId, "messages"),
        {
          authorId: currentUser.uid,
          authorName: currentUser.displayName || "Anonymous",
          authorImage: currentUser.photoURL || "",
          type: "file",
          fileName,
          fileUrl,
          fileSize: file.size,
          status: "sent",
          createdAt: serverTimestamp(),
        }
      );

      await updateDoc(docRef, { id: docRef.id });
      await updateLastMessage(fileName, "file");

    } catch (err) {
      console.error("❌ Error sending file:", err);
    }
  };

  // Scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // تعديل رسالة
  const saveEditedMessage = async (messageId) => {
    try {
      if (!editingMsgText.trim()) return;
      const msgRef = doc(db, "groups", groupId, "messages", messageId);
      await updateDoc(msgRef, { text: editingMsgText });

      // تحديث آخر رسالة في الجروب بعد التعديل
      const messagesRef = collection(db, "groups", groupId, "messages");
      const q = query(messagesRef, orderBy("createdAt", "desc"), limit(1));
      const snapshot = await getDocs(q);

      let lastMsg = "";
      if (!snapshot.empty) {
        const last = snapshot.docs[0].data();
        if (last.type === "text") lastMsg = last.text;
        else if (last.type === "image") lastMsg = "📷 Image";
        else if (last.type === "file") lastMsg = `📎 ${last.fileName}`;
      }

      const groupRef = doc(db, "groups", groupId);
      await updateDoc(groupRef, {
        lastMessage: lastMsg || "",
        lastMessageAt: serverTimestamp(),
      });

      setEditingMsgId(null);
      setEditingMsgText("");
    } catch (err) {
      console.error("❌ Error editing message:", err);
    }
  };

  if (!group) return <p>⏳ Loading group...</p>;

  return (
    <Box
      sx={{
        p: 2,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        bgcolor: "#f0f6ff",
        minHeight: "100vh",
      }}
    >
      <Paper
        sx={{
          p: 2,
          width: "100%",
          maxWidth: 700,
          height: "80vh",
          display: "flex",
          flexDirection: "column",
          borderRadius: 3,
          boxShadow: 3,
        }}
      >
        {/* Group Header */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}>
          <Avatar src={group.groupImage || ""} sx={{ width: 50, height: 50 }}>
            {group.name?.[0]}
          </Avatar>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h6">{group.name}</Typography>
          </Box>
          <IconButton onClick={() => groupImageInputRef.current.click()}>
            <EditIcon />
          </IconButton>
          <IconButton onClick={() => setOpenAddUser(true)}>
            <AddCircleOutlineIcon />
          </IconButton>
          <input
            type="file"
            hidden
            ref={groupImageInputRef}
            accept="image/*"
            onChange={(e) => changeGroupImage(e.target.files[0])}
          />
        </Box>
        <Divider />

        {/* Messages Container */}
        <Box
          sx={{
            flex: 1,
            overflowY: "auto",
            my: 2,
            display: "flex",
            flexDirection: "column",
            gap: 1,
          }}
        >
          {messages.map((msg) => (
            <Box
              key={msg.id}
              sx={{
                display: "flex",
                flexDirection: msg.authorId === currentUser.uid ? "row-reverse" : "row",
                alignItems: "flex-start",
                gap: 1,
                position: "relative",
              }}
            >
              <Avatar src={msg.authorImage || ""}>{msg.authorName[0]}</Avatar>

              <Box
                sx={{
                  bgcolor: msg.authorId === currentUser.uid ? "#1976d2" : "#e0e0e0",
                  color: msg.authorId === currentUser.uid ? "#fff" : "#000",
                  px: 2,
                  py: 1,
                  borderRadius: 2,
                  maxWidth: "70%",
                  position: "relative",
                }}
              >
                <Typography variant="body2" fontWeight="bold">
                  {msg.authorName}
                </Typography>

                {/* ✏️ تعديل النص */}
                {editingMsgId === msg.id ? (
                  <Box sx={{ mt: 1 }}>
                    <TextField
                      fullWidth
                      size="small"
                      value={editingMsgText}
                      onChange={(e) => setEditingMsgText(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && saveEditedMessage(msg.id)}
                      sx={{
                        bgcolor: "#fff",
                        borderRadius: 1,
                        "& .MuiOutlinedInput-root": {
                          color: "#000",
                        }
                      }}
                    />

                        {/* Voice Recording Button */}
          <Button
            variant={recording ? "contained" : "outlined"}
            color={recording ? "error" : "primary"}
            onClick={recording ? stopRecording : startRecording}
            sx={{ px: 2 }}
          >
            {recording ? "⏹ Stop" : "🎙 Record"}
          </Button>
                    <Box sx={{ display: "flex", gap: 1, mt: 1 }}>
                      <Button 
                        size="small" 
                        variant="contained"
                        onClick={() => saveEditedMessage(msg.id)}
                      >
                        Save
                      </Button>
                      <Button
                        size="small"
                        color="error"
                        variant="outlined"
                        onClick={() => deleteMessage(msg.id)}
                        sx={{
                          bgcolor: "#fff",
                          borderRadius: 1,
                          "& .MuiOutlinedInput-root": {
                            color: "#000",
                            fontWeight: "bold"
                          }
                        }}
                      >
                        Delete
                      </Button>
                      <Button 
                        size="small" 
                        variant="outlined"
                        onClick={() => setEditingMsgId(null)}
                      >
                        Cancel
                      </Button>
                    </Box>
                  </Box>
                ) : msg.type === "image" ? (
                  <img
                    src={msg.mediaUrl}
                    alt={msg.fileName}
                    style={{ maxWidth: "100%", borderRadius: "8px", marginTop: 4 }}
                    onClick={() => setOpenImage(msg.mediaUrl)}
                  />
                ) : msg.type === "file" ? (
                  <a
                    href={msg.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ 
                      color: "inherit", 
                      textDecoration: "none",
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                      marginTop: 4
                    }}
                  >
                    <AttachFileIcon /> {msg.fileName} (
                    {(msg.fileSize / 1024).toFixed(1)} KB)
                  </a>
                  ) : msg.type === "audio" ? (
                <Box sx={{ mt: 1 }}>
                  <audio controls style={{ maxWidth: "100%" }}>
                    <source src={msg.mediaUrl} type={msg.mimeType || "audio/webm"} />
                    Your browser does not support the audio element.
                  </audio>
                  <Typography variant="caption" sx={{ display: "block", mt: 0.5 }}>
                    ⏱ {formatDuration(msg.audioDuration)}
                  </Typography>
                </Box>
                ) : (
                  <Typography sx={{ mt: 0.5 }}>{msg.text}</Typography>
                )}

                <Typography
                  variant="caption"
                  sx={{
                    display: "flex",
                    justifyContent: "flex-end",
                    alignItems: "center",
                    gap: 0.5,
                    mt: 0.5,
                  }}
                >
                  {formatTimeAgo(msg.createdAt)}
                  {msg.authorId === currentUser.uid && <>  {getStatusIcon(msg.status)}</>}
                </Typography>

                {/* ثلاث نقاط للتحكم بالرسالة - للرسائل النصية فقط */}
                {msg.authorId === currentUser.uid && editingMsgId !== msg.id && msg.type === "text" && (
                  <Box sx={{ position: "absolute", top: 4, right: 4 }}>
                    <IconButton
                      size="small"
                      onClick={() => {
                        setEditingMsgId(msg.id);
                        setEditingMsgText(msg.text || "");
                      }}
                      sx={{ 
                        color: msg.authorId === currentUser.uid ? "#fff" : "#000",
                        fontSize: "16px"
                      }}
                    >
                      ⋮
                    </IconButton>
                  </Box>
                )}
              </Box>
            </Box>
          ))}
          <div ref={messagesEndRef} />
        </Box>

        {/* Input */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <IconButton onClick={() => imageInputRef.current.click()}>
            <InsertPhotoIcon />
          </IconButton>
          <input
            type="file"
            hidden
            ref={imageInputRef}
            accept="image/*"
            onChange={(e) => sendImage(e.target.files[0])}
          />

          <IconButton onClick={() => fileInputRef.current.click()}>
            <AttachFileIcon />
          </IconButton>
          <input
            type="file"
            hidden
            ref={fileInputRef}
            onChange={(e) => sendFile(e.target.files[0])}
          />

          <TextField
            fullWidth
            variant="outlined"
            placeholder="Type a message..."
            value={newMsg}
            onChange={(e) => setNewMsg(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          />

          <Box sx={{ position: "relative" }}>
            <IconButton color="primary" onClick={() => setShowEmoji((prev) => !prev)}>
              <InsertEmoticonIcon />
            </IconButton>

            {showEmoji && (
              <Box sx={{ position: "absolute", bottom: "80px", left: 0, zIndex: 500 }}>
                <EmojiPicker onEmojiClick={handleEmojiClick} />
              </Box>
            )}
          </Box>
          
           <Button
            variant={recording ? "contained" : "outlined"}
            color={recording ? "error" : "primary"}
            onClick={recording ? stopRecording : startRecording}
            sx={{ px: 2 }}
          >
            {recording ? "⏹ Stop" : "🎙 Record"}
          </Button>

          <Button variant="contained" color="primary" onClick={sendMessage}>
            Send
          </Button>

          
        </Box>
      </Paper>

      {/* Dialog لإضافة يوزر */}
      <Dialog
        open={openAddUser}
        onClose={() => setOpenAddUser(false)}
        fullWidth
      >
        <DialogTitle>Add New User</DialogTitle>
        <DialogContent>
          <List>
            {usersToAdd.map((user) => (
              <ListItem
                button
                key={user.id}
                onClick={() => addUserToGroup(user)}
              >
                <ListItemAvatar>
                  <Avatar src={user.photoURL || user.photoUrl || ""}>
                    {user.displayName?.[0] || user.name?.[0] || user.email?.[0]}
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  primary={user.displayName || user.name || "No Name"}
                  secondary={user.email || ""}
                />
              </ListItem>
            ))}
                {usersToAdd.length === 0 && (
        <Typography sx={{ p: 2, textAlign: 'center', color: 'text.secondary' }}>
          No users available to add
        </Typography>
      )}
          </List>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenAddUser(false)}>Cancel</Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={Boolean(openImage)}
        onClose={() => setOpenImage(null)}
        maxWidth="md"
      >
        <img
          src={openImage}
          alt="preview"
          style={{
            maxWidth: "100%",
            maxHeight: "90vh",
            objectFit: "contain",
          }}
        />
      </Dialog>
      
    </Box>
  );
}

export default GroupChatPage;