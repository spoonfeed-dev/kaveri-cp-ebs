// firebase-config-customer.js
const firebaseConfig = {
    apiKey: "AIzaSyBJqdPSeN_BoGLQXJzijFX823ntYod0biU",
    authDomain: "ebs-online.firebaseapp.com",
    projectId: "ebs-online",
    storageBucket: "ebs-online.firebasestorage.app",
    messagingSenderId: "389051016882",
    appId: "1:389051016882:web:7f5fcbdaf238b6fc494bab",
    measurementId: "G-P8JYE4F536"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
