import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCnQ8SEgrxLOSPOgWVNTg6gKTahIe6EuXU",
  authDomain: "local-services-pakistan.firebaseapp.com",
  projectId: "local-services-pakistan",
  storageBucket: "local-services-pakistan.firebasestorage.app",
  messagingSenderId: "656453991548",
  appId: "1:656453991548:web:cd8d052c3b5c54457eddf9"
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
