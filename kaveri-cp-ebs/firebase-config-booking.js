// firebase-config-booking.js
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

// Razorpay Configuration - USE TEST KEY FIRST!
const RAZORPAY_CONFIG = {
    key: 'rzp_live_RATkuZ2tVqqXSj', // ⚠️ Use TEST key first
    theme: {
        color: '#e50914'
    }
};

// ✅ ADD THIS - Application Configuration Constants
const APP_CONFIG = {
    convenienceFeePercentage: 3,
    maxTicketsPerType: 10,
    maxCateringQuantity: 50,
    seatLockDuration: 15 * 60 * 1000, // 15 minutes
    companyName: 'Grand Royal Hotel',
    supportEmail: 'support@grandroyalhotel.com',
    minPaymentAmount: 1 // Minimum ₹1
};

// Make it globally accessible
window.APP_CONFIG = APP_CONFIG;
