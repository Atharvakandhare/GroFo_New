importScripts("https://www.gstatic.com/firebasejs/10.7.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.7.0/firebase-messaging-compat.js");

firebase.initializeApp({
    apiKey: "AIzaSyC9mbbdCte6ZoHog3bXfI8M6O--bC4bWSQ",
    authDomain: "gofro-ec850.firebaseapp.com",
    projectId: "gofro-ec850",
    storageBucket: "gofro-ec850.firebasestorage.app",
    messagingSenderId: "1074185418503",
    appId: "1:1074185418503:web:6e8b6fd1dd348a087037a2",
    measurementId: "G-7TMKNKVXL9"
});

const messaging = firebase.messaging();