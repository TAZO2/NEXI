import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { db } from "../Firebase/Firebase";
import {
  collection,
  onSnapshot,
  addDoc,
  serverTimestamp,
  doc,
  updateDoc,
  deleteDoc,
  arrayRemove,
  query,
  where,
  getDocs,
  getDoc
} from "firebase/firestore";
import { useAuth } from "../contexts/AuthContext";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "../styles/Groups.css";

const Groups = () => {
  const { currentUser } = useAuth();
  const [groups, setGroups] = useState([]);
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupDesc, setNewGroupDesc] = useState("");
  const [openMenu, setOpenMenu] = useState(null);
  const [manageMembersGroup, setManageMembersGroup] = useState(null);
  const [membersData, setMembersData] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");

  const navigate = useNavigate();

  const filteredGroups = groups.filter((grp) =>
    grp.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // 📌 Fetch groups in realtime (all)
  useEffect(() => {
    const q = collection(db, "groups");
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const groupList = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setGroups(groupList);
    });
    return () => unsubscribe();
  }, []);

  // 📌 Fetch groups in realtime (only groups user is a member of) - optional override
  useEffect(() => {
    if (!currentUser?.uid) return;

    const q = query(
      collection(db, "groups"),
      where("members", "array-contains", currentUser.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const groupList = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setGroups(groupList);
    });

    return () => unsubscribe();
  }, [currentUser]);

  // utility: chunk array into pieces of max n
  const chunkArray = (arr, n = 10) => {
    const out = [];
    for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
    return out;
  };

  // 📌 Fetch members data for Manage Members modal (handles >10 members and fallback)
  const fetchMembersData = async (group) => {
    if (!group?.members?.length) {
      setMembersData([]);
      return;
    }

    try {
      const memberIds = group.members; // assumed to be array of user UIDs or user doc IDs

      // Firestore 'in' supports max 10 items => chunk
      const chunks = chunkArray(memberIds, 10);
      const snaps = await Promise.all(
        chunks.map((chunk) =>
          getDocs(query(collection(db, "users"), where("uid", "in", chunk)))
        )
      );

      const users = [];
      snaps.forEach((snapshot) => {
        snapshot.forEach((d) => {
          const data = d.data();
          users.push({
            id: data.uid || d.id,
            name: data.displayName || data.name || data.email || "Unknown",
            photoUrl: data.photoURL || data.photoUrl || data.avatar || "",
            raw: data,
          });
        });
      });

      // Fallback: if query by uid returned nothing (maybe group.members are doc IDs), try fetching by doc id
      if (users.length === 0) {
        const maybeById = await Promise.all(
          memberIds.map(async (id) => {
            try {
              const ud = await getDoc(doc(db, "users", id));
              if (ud.exists()) {
                const data = ud.data();
                return {
                  id: data.uid || ud.id,
                  name: data.displayName || data.name || data.email || "Unknown",
                  photoUrl: data.photoURL || data.photoUrl || data.avatar || "",
                  raw: data,
                };
              }
              return null;
            // eslint-disable-next-line no-unused-vars
            } catch (e) {
              return null;
            }
          })
        );
        setMembersData(maybeById.filter(Boolean));
        return;
      }

      setMembersData(users);
    } catch (err) {
      console.error("❌ Error fetching members:", err);
      setMembersData([]);
    }
  };

  // 📌 Create a new group
  const createGroup = async (e) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;

    try {
      await addDoc(collection(db, "groups"), {
        name: newGroupName,
        description: newGroupDesc || "",
        groupImage: "",
        adminId: currentUser?.uid,
        members: [currentUser?.uid],
        createdAt: serverTimestamp(),
        lastMessage: "",
        lastMessageAt: serverTimestamp(),
      });

      setNewGroupName("");
      setNewGroupDesc("");
    } catch (err) {
      console.error("❌ Error creating group:", err);
    }
  };

  // 📌 Delete group (only admin)
  const deleteGroup = async (groupId) => {
    try {
      await deleteDoc(doc(db, "groups", groupId));
      toast.info("🗑️ Group deleted");
    } catch (err) {
      console.error("❌ Error deleting group:", err);
      toast.error("❌ Failed to delete group");
    }
  };

  // 📌 Leave group
  const leaveGroup = async (groupId) => {
    try {
      const groupRef = doc(db, "groups", groupId);
      await updateDoc(groupRef, {
        members: arrayRemove(currentUser.uid),
        lastMessage: `${currentUser.displayName} left the group`,
        lastMessageAt: serverTimestamp(),
      });
      toast.info("👋 You left the group");
    } catch (err) {
      console.error("❌ Error leaving group:", err);
      toast.error("❌ Failed to leave group");
    }
  };

  // 📌 Remove member (admin only)
  const removeMember = async (groupId, memberId) => {
    try {
      const removedUser = membersData.find((m) => m.id === memberId) || {};

      const groupRef = doc(db, "groups", groupId);
      await updateDoc(groupRef, {
        members: arrayRemove(memberId),
        lastMessage: `${currentUser.displayName || currentUser.email} removed ${removedUser?.name || "a member"} from group`,
        lastMessageAt: serverTimestamp(),
      });

      // fetch updated group doc and refresh members list
      const updatedGroupSnap = await getDoc(doc(db, "groups", groupId));
      if (updatedGroupSnap.exists()) {
        const updatedGroup = { id: updatedGroupSnap.id, ...updatedGroupSnap.data() };
        setManageMembersGroup(updatedGroup); // keep modal in sync
        fetchMembersData(updatedGroup);
      } else {
        // group deleted or not found -> close modal and clear
        setManageMembersGroup(null);
        setMembersData([]);
      }

      toast.info("👋 Member removed");
    } catch (err) {
      console.error("❌ Error removing member:", err);
      toast.error("❌ Failed to remove member");
    }
  };

  return (
    <div className="groups-page">
      <h2>📌 Groups</h2>

      {/* 🔹 Create group */}
      <form onSubmit={createGroup} className="create-group-form">
        <input
          type="text"
          placeholder="Name"
          value={newGroupName}
          onChange={(e) => setNewGroupName(e.target.value)}
        />
        <input
          type="text"
          placeholder="Description"
          value={newGroupDesc}
          onChange={(e) => setNewGroupDesc(e.target.value)}
        />

        <button type="submit">➕ Create</button>
      </form>
      <input
        type="text"
        placeholder="Search groups..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        style={{
          padding: "8px",
          borderRadius: "6px",
          border: "1px solid #ccc",
          flex: "1",
        }}
      />

      {/* 🔹 Groups list */}
      <div className="groups-list">
        {filteredGroups.length === 0 ? (
          <p>No groups found.</p>
        ) : (
          filteredGroups.map((grp) => (
            <div key={grp.id} className="group-item">
              <img src={grp.groupImage || "https://via.placeholder.com/50"} alt="group" />
              <div
                className="group-info"
                onClick={() => navigate(`/home/group/${grp.id}`)}
              >
                <h3>{grp.name}</h3>
                <p>{grp.description}</p>
                <small>{grp.lastMessage ? grp.lastMessage : "No messages yet"}</small>
              </div>

              {/* 3 dots menu */}
              <div className="group-menu">
                <button
                  onClick={() => setOpenMenu(openMenu === grp.id ? null : grp.id)}
                >
                  ⋮
                </button>
                {openMenu === grp.id && (
                  <div className="menu-dropdown">
                    {currentUser?.uid === grp.adminId && (
                      <>
                        <button onClick={() => deleteGroup(grp.id)}>🗑️ Delete Group</button>
                        <button
                          onClick={() => {
                            // only admin can open manage members
                            setManageMembersGroup(grp);
                            fetchMembersData(grp);
                          }}
                        >
                          👥 Manage Members
                        </button>
                      </>
                    )}
                    <button onClick={() => leaveGroup(grp.id)}>🚪 Leave</button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* 🔹 Manage Members Modal (visible only after admin opens it) */}
      {manageMembersGroup && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Manage Members - {manageMembersGroup.name}</h3>
            <ul>
              {membersData.map((member) => (
                <li key={member.id} className="member-item">
                  <img src={member.photoUrl || "https://via.placeholder.com/40"} alt="user" />
                  <span>{member.name}</span>
                  {member.id !== manageMembersGroup.adminId && (
                    <button onClick={() => removeMember(manageMembersGroup.id, member.id)}>
                      ❌ Remove
                    </button>
                  )}
                </li>
              ))}
            </ul>

            <button
              onClick={() => {
                setManageMembersGroup(null);
                setMembersData([]);
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Groups;
