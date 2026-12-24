import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc, collection, onSnapshot, query, where, getDocs, writeBatch, serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'AIzaSyAWiC9EBUu50BQX6Isyh-Nr0-6qreqdJoU',
  authDomain: 'forte-speed-dating-az.firebaseapp.com',
  projectId: 'forte-speed-dating-az',
  storageBucket: 'forte-speed-dating-az.firebasestorage.app',
  messagingSenderId: '993743492830',
  appId: '1:993743492830:web:20883e54fda13f343d544f'
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export function signedInUser() {
  return new Promise((resolve, reject) => {
    const off = onAuthStateChanged(auth, async (u) => {
      try {
        if (u) { off(); resolve(u); return; }
        const cred = await signInAnonymously(auth);
        off(); resolve(cred.user);
      } catch (e) { off(); reject(e); }
    });
  });
}

export { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, onSnapshot, query, where, getDocs, writeBatch, serverTimestamp };
