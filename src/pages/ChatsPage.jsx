import { useEffect, useState } from "react";
import { db } from "../Firebase/Firebase";
import {
  collection,
  query,
  where,
  onSnapshot,
  setDoc,
  getDoc,
  getDocs,
  doc,
  serverTimestamp,
} from "firebase/firestore";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router-dom";

import {
  Box,
  Typography,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Divider,
  Paper,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Avatar,
  ListItemAvatar,
} from "@mui/material";

function ChatsPage() {
  const { currentUser } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [users, setUsers] = useState([]);
  const navigate = useNavigate();

  // ✅ دالة لعمل roomId ثابت بين شخصين
  const generateRoomId = (uid1, uid2) => {
    return [uid1, uid2].sort().join("_");
  };

  // ✅ هات كل المحادثات الخاصة باليوزر الحالي
  useEffect(() => {
    if (!currentUser) return;

    const q = query(
      collection(db, "rooms"),
      where("users", "array-contains", currentUser.uid)
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const convs = await Promise.all(
        snapshot.docs.map(async (docSnap) => {
          const data = docSnap.data();
          const users = data.users || [];
          const receiverId = users.find((id) => id !== currentUser.uid);

          let receiverData = {};
          if (receiverId) {
            const receiverDoc = await getDoc(doc(db, "users", receiverId));
            receiverData = receiverDoc.exists() ? receiverDoc.data() : {};
          }

          return {
            id: docSnap.id,
            receiverId,
            receiverName: receiverData.name || "Unknown User",
            receiverImage: receiverData.photoUrl || null,
            ...data,
          };
        })
      );

      setConversations(convs);
    });

    return () => unsubscribe();
  }, [currentUser]);

  // ✅ هات كل اليوزرز ماعدا نفسك
  useEffect(() => {
    if (!currentUser) return;

    const fetchUsers = async () => {
      const usersSnap = await getDocs(collection(db, "users"));
      const allUsers = usersSnap.docs
        .map((doc) => ({ id: doc.id, ...doc.data() }))
        .filter((user) => user.id !== currentUser.uid);

      setUsers(allUsers);
    };

    fetchUsers();
  }, [currentUser]);

  // ✅ إنشاء أو فتح روم مع يوزر
  const handleCreateRoom = async (otherUID) => {
    if (!currentUser || !otherUID) return;

    const roomId = generateRoomId(currentUser.uid, otherUID);

    try {
      const roomRef = doc(db, "rooms", roomId);
      const roomSnap = await getDoc(roomRef);

      if (!roomSnap.exists()) {
        await setDoc(roomRef, {
          users: [currentUser.uid, otherUID],
          createdAt: serverTimestamp(),
          lastMessage: "",
          lastMessageAt: serverTimestamp(),
        });
        console.log("✅ New room created:", roomId);
      } else {
        console.log("ℹ️ Room already exists:", roomId);
      }

      setOpenDialog(false);
      navigate(`/home/chat/${roomId}`);
    } catch (error) {
      console.error("❌ Error creating room:", error);
    }
  };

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
          maxWidth: 500,
          borderRadius: 3,
          boxShadow: 3,
        }}
      >
        <Typography variant="h5" align="center" gutterBottom color="primary">
          Chats
        </Typography>

        <Box sx={{ display: "flex", justifyContent: "center", mb: 2 }}>
          <Button
            variant="contained"
            color="primary"
            onClick={() => setOpenDialog(true)}
          >
            Create New Room
          </Button>
        </Box>

        <Divider />
        <List>
          {conversations.map((conv) => (
            <ListItem key={conv.id} disablePadding>
              <ListItemButton onClick={() => navigate(`/home/chat/${conv.id}`)}>
                <ListItemAvatar>
                  <Avatar src={conv.receiverImage || ""}>
                    {conv.receiverName?.[0] || "?"}
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  primary={conv.receiverName}
                  secondary={
                    conv.lastMessage
                      ? `${conv.lastMessage} • ${
                          conv.lastMessageAt?.seconds
                            ? new Date(
                                conv.lastMessageAt.seconds * 1000
                              ).toLocaleString()
                            : ""
                        }`
                      : "No messages yet"
                  }
                />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      </Paper>

      {/* Dialog لعرض اليوزرز */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)}>
        <DialogTitle>Select User to Chat</DialogTitle>
        <DialogContent>
          <List>
            {users.map((user) => (
              <ListItem
                key={user.id}
                button
                onClick={() => handleCreateRoom(user.id)}
              >
                <ListItemAvatar>
                  <Avatar src={user.photoUrl || ""}>
                    {user.name?.[0] || "?"}
                  </Avatar>
                </ListItemAvatar>
                <ListItemText primary={user.name} secondary={user.email} />
              </ListItem>
            ))}
          </List>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default ChatsPage;
