import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

// Configuration with fixed credentials to run directly on Vercel or any other hosting
const firebaseConfig = {
  projectId: "gen-lang-client-0316927709",
  appId: "1:385998020178:web:301878daa9656b530ec98b",
  apiKey: "AIzaSyAVllvx3miSzNffOPWwNCJIDVS4N432iMo",
  authDomain: "gen-lang-client-0316927709.firebaseapp.com",
  storageBucket: "gen-lang-client-0316927709.firebasestorage.app",
  messagingSenderId: "385998020178",
};

const app = initializeApp(firebaseConfig);

const databaseId = "ai-studio-remixrifakitchur-7fb0a144-1475-4872-97f3-f0c9d3b5c540";

// Initialize Firestore with the database ID
export const db = getFirestore(app, databaseId);
