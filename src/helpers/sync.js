// Firebase Sync Functionality
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import {
  doc,
  setDoc,
  getDoc,
  serverTimestamp
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';

const SYNC_STORAGE_KEY = 'pennywise-sync-settings';

// Get sync settings from localStorage
export const getSyncSettings = () => {
  try {
    const settings = localStorage.getItem(SYNC_STORAGE_KEY);
    return settings ? JSON.parse(settings) : {
      enabled: false,
      userId: null,
      lastSync: null,
      deviceId: generateDeviceId()
    };
  } catch (error) {
    console.error('Error getting sync settings:', error);
    return { enabled: false, userId: null, lastSync: null, deviceId: generateDeviceId() };
  }
};

// Save sync settings to localStorage
export const setSyncSettings = (settings) => {
  try {
    localStorage.setItem(SYNC_STORAGE_KEY, JSON.stringify(settings));
    return true;
  } catch (error) {
    console.error('Error saving sync settings:', error);
    return false;
  }
};

// Generate unique device ID
const generateDeviceId = () => {
  return 'device_' + Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
};

// Get all app data for sync
export const getAppData = () => {
  try {
    return {
      userName: JSON.parse(localStorage.getItem('userName') || 'null'),
      budgets: JSON.parse(localStorage.getItem('budgets') || '[]'),
      expenses: JSON.parse(localStorage.getItem('expenses') || '[]'),
      theme: localStorage.getItem('pennywise-theme') || 'light',
      lastModified: Date.now()
    };
  } catch (error) {
    console.error('Error getting app data:', error);
    return null;
  }
};

// Set app data from sync
export const setAppData = (data) => {
  try {
    if (data.userName) localStorage.setItem('userName', JSON.stringify(data.userName));
    if (data.budgets) localStorage.setItem('budgets', JSON.stringify(data.budgets));
    if (data.expenses) localStorage.setItem('expenses', JSON.stringify(data.expenses));
    if (data.theme) localStorage.setItem('pennywise-theme', data.theme);
    return true;
  } catch (error) {
    console.error('Error setting app data:', error);
    return false;
  }
};

// Sync data to Firebase
export const syncToCloud = async (userData) => {
  const settings = getSyncSettings();

  if (!settings.enabled || !settings.userId) {
    throw new Error('Sync not enabled or user not authenticated');
  }

  try {
    // Create document reference
    const userDocRef = doc(db, 'userData', settings.userId);

    // Add device info and timestamp
    const dataToSync = {
      ...userData,
      deviceId: settings.deviceId,
      lastSync: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    // Save to Firestore
    await setDoc(userDocRef, dataToSync, { merge: true });

    // Update local sync settings
    setSyncSettings({
      ...settings,
      lastSync: Date.now()
    });

    return {
      success: true,
      message: 'Data synced to Firebase successfully',
      timestamp: Date.now()
    };
  } catch (error) {
    console.error('Error syncing to Firebase:', error);
    throw new Error(`Sync failed: ${error.message}`);
  }
};

// Sync data from Firebase
export const syncFromCloud = async () => {
  const settings = getSyncSettings();

  if (!settings.enabled || !settings.userId) {
    throw new Error('Sync not enabled or user not authenticated');
  }

  try {
    // Get document reference
    const userDocRef = doc(db, 'userData', settings.userId);
    const docSnap = await getDoc(userDocRef);

    if (docSnap.exists()) {
      const cloudData = docSnap.data();

      // Extract relevant data (exclude Firebase metadata)
      const userData = {
        userName: cloudData.userName,
        budgets: cloudData.budgets || [],
        expenses: cloudData.expenses || [],
        theme: cloudData.theme || 'light'
      };

      return {
        success: true,
        data: userData,
        timestamp: Date.now(),
        lastSync: cloudData.lastSync?.toDate?.() || null
      };
    } else {
      throw new Error('No data found in cloud');
    }
  } catch (error) {
    console.error('Error syncing from Firebase:', error);
    throw new Error(`Download failed: ${error.message}`);
  }
};

// Enable sync with Firebase authentication
export const enableSync = async (email, password, isNewUser = false) => {
  try {
    let userCredential;

    if (isNewUser) {
      // Create new user
      userCredential = await createUserWithEmailAndPassword(auth, email, password);
    } else {
      // Sign in existing user
      userCredential = await signInWithEmailAndPassword(auth, email, password);
    }

    const user = userCredential.user;
    const deviceId = generateDeviceId();

    const syncSettings = {
      enabled: true,
      userId: user.uid,
      deviceId,
      email: user.email,
      lastSync: null
    };

    setSyncSettings(syncSettings);

    return {
      success: true,
      message: `Sync ${isNewUser ? 'enabled' : 'connected'} successfully`,
      userId: user.uid,
      email: user.email
    };
  } catch (error) {
    console.error('Error enabling sync:', error);

    // Handle specific Firebase auth errors
    let errorMessage = 'Authentication failed';
    switch (error.code) {
      case 'auth/email-already-in-use':
        errorMessage = 'Email already in use. Try signing in instead.';
        break;
      case 'auth/invalid-email':
        errorMessage = 'Invalid email address.';
        break;
      case 'auth/weak-password':
        errorMessage = 'Password should be at least 6 characters.';
        break;
      case 'auth/user-not-found':
        errorMessage = 'No account found. Try creating a new account.';
        break;
      case 'auth/wrong-password':
        errorMessage = 'Incorrect password.';
        break;
      default:
        errorMessage = error.message;
    }

    throw new Error(errorMessage);
  }
};

// Disable sync and sign out from Firebase
export const disableSync = async () => {
  try {
    // Sign out from Firebase
    await signOut(auth);

    // Clear local sync settings
    const settings = getSyncSettings();
    setSyncSettings({
      ...settings,
      enabled: false,
      userId: null,
      email: null,
      lastSync: null
    });

    return { success: true, message: 'Sync disabled and signed out' };
  } catch (error) {
    console.error('Error disabling sync:', error);
    throw new Error(`Failed to disable sync: ${error.message}`);
  }
};

// Auto sync (call this periodically)
export const autoSync = async () => {
  const settings = getSyncSettings();

  if (!settings.enabled) return;

  try {
    const appData = getAppData();
    if (appData) {
      await syncToCloud(appData);
      console.log('Auto sync completed');
    }
  } catch (error) {
    console.error('Auto sync failed:', error);
  }
};

// Check if sync is available
export const isSyncAvailable = () => {
  return navigator.onLine && 'localStorage' in window;
};

// Get current Firebase auth user
export const getCurrentUser = () => {
  return auth.currentUser;
};

// Listen to auth state changes
export const onAuthStateChange = (callback) => {
  return onAuthStateChanged(auth, callback);
};