import { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import "../styles/ChatRoom.css"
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
  writeBatch,
  deleteDoc,
} from "firebase/firestore";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { useAuth } from "../contexts/AuthContext";
import DescriptionIcon from "@mui/icons-material/Description";
import { DeleteIcon } from "lucide-react";
import { Dialog } from "@mui/material"; // فوق مع باقي الـ imports


import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  Divider,
  Avatar,
  IconButton,
  Menu,
  MenuItem,
} from "@mui/material";
import InsertEmoticonIcon from "@mui/icons-material/InsertEmoticon";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import EmojiPicker from "emoji-picker-react";

// 🔹 format الوقت
const formatTimeAgo = (timestamp) => {
  if (!timestamp?.seconds) return "";
  const date = new Date(timestamp.seconds * 1000);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

// 🔹 status icons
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
// ⏱️ format duration mm:ss
const formatDuration = (ms) => {
  const totalSec = Math.floor(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec < 10 ? "0" : ""}${sec}`;
};

function ChatRoom() {
  const { currentUser } = useAuth();
  const { chatId } = useParams();
  const [messages, setMessages] = useState([]);
  const [newMsg, setNewMsg] = useState("");
  const [usersCache, setUsersCache] = useState({});
  const messagesEndRef = useRef(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const [editingMsgId, setEditingMsgId] = useState(null);
  const [editingMsgText, setEditingMsgText] = useState("");
  const [openImage, setOpenImage] = useState(null);
  // في الـ ChatRoom component بعد الـ states الموجودة
  const [otherUser, setOtherUser] = useState(null);
  const [userStatus, setUserStatus] = useState("offline");
  const [lastSeen, setLastSeen] = useState(""); 


  // Voice recording states
  const [recording, setRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const chunks = useRef([]);
  const storage = getStorage();

  // حذف رسالة
  const deleteMessage = async (messageId) => {
    try {
      const msgRef = doc(db, "rooms", chatId, "messages", messageId);
      await deleteDoc(msgRef);

      // جلب آخر رسالة بعد الحذف
      const messagesRef = collection(db, "rooms", chatId, "messages");
      const q = query(messagesRef, orderBy("createdAt", "desc"), limit(1));
      const snapshot = await getDocs(q);

      let lastMsg = "";
      if (!snapshot.empty) {
        const last = snapshot.docs[0].data();
        if (last.type === "text") lastMsg = last.text;
        else if (last.type === "image") lastMsg = "📷 Image";
        else if (last.type === "file") lastMsg = `📎 ${last.fileName}`;
        else if (last.type === "audio") lastMsg = "🎤 Audio";
      }

      // تحديث آخر رسالة في الجروب
      const groupRef = doc(db, "rooms", chatId);
      await updateDoc(groupRef, {
        lastMessage: lastMsg || "",
        lastMessageAt: serverTimestamp(),
      });
    } catch (err) {
      console.error("❌ Error deleting message:", err);
    }
  };

  // edit messages 
  const saveEditedMessage = async (messageId) => {
    try {
      if (!editingMsgText.trim()) return;
      const msgRef = doc(db, "rooms", chatId, "messages", messageId);
      await updateDoc(msgRef, { text: editingMsgText });

      // تحديث آخر رسالة في الجروب بعد التعديل
      const messagesRef = collection(db, "rooms", chatId, "messages");
      const q = query(messagesRef, orderBy("createdAt", "desc"), limit(1));
      const snapshot = await getDocs(q);

      let lastMsg = "";
      if (!snapshot.empty) {
        const last = snapshot.docs[0].data();
        if (last.type === "text") lastMsg = last.text;
        else if (last.type === "image") lastMsg = "📷 Image";
        else if (last.type === "file") lastMsg = `📎 ${last.fileName}`;
        else if (last.type === "audio") lastMsg = "🎤 Audio";
      }

      const groupRef = doc(db, "rooms", chatId);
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

  // Voice recording functions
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
        const fileRef = ref(storage, `rooms_media/${chatId}_${currentUser.uid}/${fileName}`);



         // ✅ احسب المدة باستخدام AudioContext
        const arrayBuffer = await blob.arrayBuffer();
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
        const durationMs = Math.round(audioBuffer.duration * 1000); // المدة بالملي ثانية

        // upload to firebase storage
        const snapshot = await uploadBytes(fileRef, blob);
        const downloadURL = await getDownloadURL(snapshot.ref);

      

        // save message in firestore
        await addDoc(collection(db, "rooms", chatId, "messages"), {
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
        await updateDoc(doc(db, "rooms", chatId), {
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

  
  

  const handleEmojiClick = (emojiData) => {
    setNewMsg((prev) => prev + emojiData.emoji);
  };
  

  // refs للفايلات والصور
  const imageInputRef = useRef(null);
  const fileInputRef = useRef(null);

  // menu للزرار +
  const [anchorEl, setAnchorEl] = useState(null);
  const handleMenuOpen = (e) => setAnchorEl(e.currentTarget);
  const handleMenuClose = () => setAnchorEl(null);

  // 🔹 تحديث حالة الرسائل إلى delivered و seen
  useEffect(() => {
    if (!messages.length || !currentUser) return;

    const batch = writeBatch(db);
    let needsUpdate = false;

    messages.forEach((msg) => {
      if (msg.authorId !== currentUser.uid) {
        if (msg.status === "sent") {
          const msgRef = doc(db, "rooms", chatId, "messages", msg.id);
          batch.update(msgRef, { status: "delivered" });
          needsUpdate = true;
        }
        if (msg.status !== "seen") {
          const msgRef = doc(db, "rooms", chatId, "messages", msg.id);
          batch.update(msgRef, { status: "seen" });
          needsUpdate = true;
        }
      }
    });

    if (needsUpdate) {
      batch.commit().catch(console.error);
    }
  }, [messages, currentUser, chatId]);

  // 🔹 جلب الرسائل
  useEffect(() => {
    if (!chatId) return;

    const q = query(
      collection(db, "rooms", chatId, "messages"),
      orderBy("createdAt", "asc")
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const msgs = await Promise.all(
        snapshot.docs.map(async (docSnap) => {
          const data = docSnap.data();
          let userData = usersCache[data.authorId];

          if (!userData) {
            const userDoc = await getDoc(doc(db, "users", data.authorId));
            if (userDoc.exists()) {
              userData = userDoc.data();
              setUsersCache((prev) => ({
                ...prev,
                [data.authorId]: userData,
              }));
            }
          }

          return {
            id: docSnap.id,
            ...data,
            authorName: userData?.name || "Unknown",
            authorImage: userData?.photoUrl || null,
          };
        })
      );

      setMessages(msgs);
    });

    return () => unsubscribe();
  }, [chatId, usersCache]);

  // 🔹 إرسال رسالة نصية
  const sendMessage = async () => {
    if (!newMsg.trim()) return;

    const msgRef = collection(db, "rooms", chatId, "messages");

    const docRef = await addDoc(msgRef, {
      authorId: currentUser.uid,
      text: newMsg,
      type: "text",
      authorName: currentUser.displayName || "Anonymous",
      authorImage: currentUser.photoURL || "",
      status: "sent",
      createdAt: serverTimestamp(),
    });

    await updateDoc(docRef, { id: docRef.id });

    await updateDoc(doc(db, "rooms", chatId), {
      lastMessage: newMsg,
      lastMessageAt: serverTimestamp(),
    });

    setNewMsg("");
  };

  // 🔹 إرسال صورة
  const sendImage = async (file) => {
    if (!file) return;

    const fileName = `image_${Date.now()}.jpg`;
    const storageRef = ref(
      storage,
      `rooms_media/${chatId}/${fileName}`
    );

    await uploadBytes(storageRef, file);
    const mediaUrl = await getDownloadURL(storageRef);

    const msgRef = collection(db, "rooms", chatId, "messages");
    const docRef = await addDoc(msgRef, {
      authorId: currentUser.uid,
      type: "image",
      authorName: currentUser.displayName || "Anonymous",
      authorImage: currentUser.photoURL || "",
      fileName,
      mediaUrl,
      mediaSize: file.size,
      status: "sent",
      createdAt: serverTimestamp(),
    });

    await updateDoc(docRef, { id: docRef.id });

    await updateDoc(doc(db, "rooms", chatId), {
      lastMessage: "📷 Image",
      lastMessageAt: serverTimestamp(),
    });
  };

  // 🔹 إرسال ملف
  const sendFile = async (file) => {
    if (!file) return;

    const fileName = file.name;
    const storageRef = ref(
      storage,
      `rooms_media/${chatId}/${fileName}`
    );

    await uploadBytes(storageRef, file);
    const fileUrl = await getDownloadURL(storageRef);

    const msgRef = collection(db, "rooms", chatId, "messages");
    const docRef = await addDoc(msgRef, {
      authorId: currentUser.uid,
      type: "file",
      fileName,
      authorName: currentUser.displayName || "Anonymous",
      authorImage: currentUser.photoURL || "",
      fileUrl,
      fileSize: file.size,
      status: "sent",
      createdAt: serverTimestamp(),
    });

    await updateDoc(docRef, { id: docRef.id });

    await updateDoc(doc(db, "rooms", chatId), {
      lastMessage: `📎 ${fileName}`,
      lastMessageAt: serverTimestamp(),
    });
  };

  // 🔹 Scroll لآخر رسالة
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

// في الـ ChatRoom component



useEffect(() => {
  if (!chatId || !currentUser) return;
  
  const userIds = chatId.split('_');
  const otherUserId = userIds.find(id => id !== currentUser.uid);
  
  if (otherUserId) {
    const userRef = doc(db, "users", otherUserId);
    
    // realtime listener علشان يتابع أي تحديثات
    const unsubscribe = onSnapshot(userRef, (doc) => {
      if (doc.exists()) {
        const userData = { id: doc.id, ...doc.data() };
        setOtherUser(userData);
        
        // جلب حالة المستخدم من البيانات المخزنة
        const isOnline = userData.isOnline; // مباشرة من الفايرستور
        const lastSeenTimestamp = userData.lastSeen;
        
        setUserStatus(isOnline ? "online" : "offline");
        
        // حساب آخر ظهور
        if (!isOnline && lastSeenTimestamp) {
          const lastSeenDate = lastSeenTimestamp.toDate();
          const now = new Date();
          const diffMs = now - lastSeenDate;
          const diffMins = Math.floor(diffMs / 60000);
          const diffHours = Math.floor(diffMins / 60);
          const diffDays = Math.floor(diffHours / 24);

          if (diffDays > 0) {
            setLastSeen(`${diffDays} day${diffDays > 1 ? 's' : ''} ago`);
          } else if (diffHours > 0) {
            setLastSeen(`${diffHours} hour${diffHours > 1 ? 's' : ''} ago`);
          } else if (diffMins > 0) {
            setLastSeen(`${diffMins} minute${diffMins > 1 ? 's' : ''} ago`);
          } else {
            setLastSeen("just now");
          }
        } else {
          setLastSeen("");
        }
      }
    });

    return () => unsubscribe();
  }
}, [chatId, currentUser]);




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
          maxWidth: 600,
          height: "80vh",
          display: "flex",
          flexDirection: "column",
          borderRadius: 3,
          boxShadow: 3,
        }}
      >
<Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2, p: 1 }}>
  <Avatar 
    src={otherUser?.photoURL || otherUser?.photoUrl || ""} 
    sx={{ width: 50, height: 50 }}
  >
    {otherUser?.displayName?.[0] || otherUser?.name?.[0] || "U"}
  </Avatar>
  <Box sx={{ flex: 1 }}>
    <Typography variant="h6" fontWeight="bold">
      {otherUser?.displayName || otherUser?.name || "Unknown User"}
    </Typography>
    <Typography variant="body2" color="text.secondary">
      {userStatus === "online" ? (
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
          <Box 
            sx={{ 
              width: 8, 
              height: 8, 
              borderRadius: '50%', 
              bgcolor: 'green' 
            }} 
          />
          Online
        </Box>
      ) : (
        `Last seen ${lastSeen}`
      )}
    </Typography>
  </Box>
</Box>
        <Divider />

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
                flexDirection:
                  msg.authorId === currentUser.uid ? "row-reverse" : "row",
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
  style={{ maxWidth: "100%", borderRadius: "8px", marginTop: 4, cursor: "pointer" }}
  onClick={() => setOpenImage(msg.mediaUrl)} // 👈 لما يدوس يفتح البوب اب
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
    <DescriptionIcon /> {msg.fileName} (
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

{/* ثلاث نقاط للتحكم بالرسالة - مش للرسائل الصوتية */}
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

        {/* Input Area */}
        <Box sx={{ position: "relative" }}>
          <IconButton 
            color="primary" 
            onClick={() => setShowEmoji((prev) => !prev)}
            sx={{ position: "absolute", left: 8, bottom: 8, zIndex: 10 }}
          >
            <InsertEmoticonIcon />
          </IconButton>

          {showEmoji && (
            <Box sx={{ 
              position: "absolute", 
              bottom: "60px", 
              left: 0, 
              zIndex: 1000 
            }}>
              <EmojiPicker onEmojiClick={handleEmojiClick} />
            </Box>
          )}
        </Box>

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            mt: 2,
            px: 1,
            position: "relative",
          }}
        >
          {/* زرار + يفتح menu */}
          <IconButton color="primary" onClick={handleMenuOpen}>
            <AddCircleOutlineIcon />
          </IconButton>
          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleMenuClose}
          >
            <MenuItem
              onClick={() => {
                imageInputRef.current.click();
                handleMenuClose();
              }}
            >
              Image
            </MenuItem>
            <MenuItem
              onClick={() => {
                fileInputRef.current.click();
                handleMenuClose();
              }}
            >
              File
            </MenuItem>
          </Menu>

          {/* inputs hidden */}
          <input
            type="file"
            accept="image/*"
            hidden
            ref={imageInputRef}
            onChange={(e) => sendImage(e.target.files[0])}
          />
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
            sx={{ ml: 1 }}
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

          <Button
            variant="contained"
            color="primary"
            onClick={sendMessage}
            sx={{ px: 3 }}
          >
            Send
          </Button>
        </Box>
      </Paper>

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

export default ChatRoom;