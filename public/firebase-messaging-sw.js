/* eslint-disable no-undef */
importScripts("https://www.gstatic.com/firebasejs/10.14.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.14.0/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyAe1VF3ttoH51joExOiFMxTrjErRNDo8qc",
  authDomain: "chat-b6488.firebaseapp.com",
  projectId: "chat-b6488",
  messagingSenderId: "69806751354",
  appId: "1:69806751354:web:b32628c3ec4a4be94445c3",
});

const messaging = firebase.messaging();

// استقبال الإشعار لما يكون المستخدم قافل التبويب
messaging.onBackgroundMessage(function (payload) {
  console.log("🔕 Received background message ", payload);
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: "/logo192.png",
  };
  self.registration.showNotification(notificationTitle, notificationOptions);
});
