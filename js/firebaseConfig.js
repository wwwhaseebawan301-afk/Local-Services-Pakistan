import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "<script type="module">
  // Import the functions you need from the SDKs you need
  import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
  // TODO: Add SDKs for Firebase products that you want to use
  // https://firebase.google.com/docs/web/setup#available-libraries

  // Your web app's Firebase configuration
  const firebaseConfig = {
    apiKey: "AIzaSyCnQ8SEgrxLOSPOgWVNTg6gKTahIe6EuXU",
    authDomain: "local-services-pakistan.firebaseapp.com",
    projectId: "local-services-pakistan",
    storageBucket: "local-services-pakistan.firebasestorage.app",
    messagingSenderId: "656453991548",
    appId: "1:656453991548:web:cd8d052c3b5c54457eddf9"
  };

  // Initialize Firebase
  const app = initializeApp(firebaseConfig);
</script>"
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
