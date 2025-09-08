// firebase-configCustomer.js
const firebaseConfig = {
    apiKey: "AIzaSyBJqdPSeN_BoGLQXJzijFX823ntYod0biU",
    authDomain: "ebs-online.firebaseapp.com",
    projectId: "ebs-online",
    storageBucket: "ebs-online.firebasestorage.app",
    messagingSenderId: "389051016882",
    appId: "1:389051016882:web:7f5fcbdaf238b6fc494bab",
    measurementId: "G-P8JYE4F536"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize Firebase services
const db = firebase.firestore();
window.db = db; // This line is crucial

// Optional: Enable offline persistence
db.enablePersistence()
    .catch((err) => {
        if (err.code == 'failed-precondition') {
            console.log('Multiple tabs open, persistence can only be enabled in one tab at a time.');
        } else if (err.code == 'unimplemented') {
            console.log('The current browser does not support all of the features required to enable persistence');
        }
    });
