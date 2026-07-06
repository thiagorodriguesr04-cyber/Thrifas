import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

// Credentials from firebase-applet-config.json
const firebaseConfig = {
  projectId: "gen-lang-client-0316927709",
  appId: "1:385998020178:web:301878daa9656b530ec98b",
  apiKey: "AIzaSyAVllvx3miSzNffOPWwNCJIDVS4N432iMo",
  authDomain: "gen-lang-client-0316927709.firebaseapp.com",
  storageBucket: "gen-lang-client-0316927709.firebasestorage.app",
  messagingSenderId: "385998020178",
};

const app = initializeApp(firebaseConfig);

// Initialize Firestore with the custom database ID provided in the config
export const db = getFirestore(app, "ai-studio-737db46c-d3a2-4f50-a57d-3a39e01797fe");
