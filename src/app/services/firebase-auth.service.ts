import { Injectable } from '@angular/core';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendEmailVerification,
  onAuthStateChanged,
  User as FirebaseUser,
  Auth,
  signInWithPopup,
  GoogleAuthProvider
} from 'firebase/auth';
import { getFirestore, collection, addDoc, query, where, getDocs, Firestore } from 'firebase/firestore';
import { BehaviorSubject, Observable } from 'rxjs';
import { firebaseConfig } from '../config/firebase.config';

export interface User {
  uid: string;
  email: string;
  displayName?: string;
  emailVerified: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class FirebaseAuthService {
  private auth: Auth;
  private db: Firestore;
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor() {
    // Check if Firebase app already exists, if not initialize it
    const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    this.auth = getAuth(app);
    this.db = getFirestore(app);

    // Listen to auth state changes
    onAuthStateChanged(this.auth, (firebaseUser) => {
      if (firebaseUser) {
        const user: User = {
          uid: firebaseUser.uid,
          email: firebaseUser.email || '',
          displayName: firebaseUser.displayName || '',
          emailVerified: firebaseUser.emailVerified
        };
        this.currentUserSubject.next(user);
      } else {
        this.currentUserSubject.next(null);
      }
    });
  }

  async signup(email: string, password: string, displayName: string): Promise<{ success: boolean; message: string }> {
    try {
      const userCredential = await createUserWithEmailAndPassword(this.auth, email, password);
      const user = userCredential.user;

      // Send verification email
      await sendEmailVerification(user);

      // Save user data to Firestore
      await addDoc(collection(this.db, 'users'), {
        uid: user.uid,
        email: user.email,
        displayName: displayName,
        createdAt: new Date(),
        emailVerified: false
      });

      return {
        success: true,
        message: 'Signup successful! Verification email sent to ' + email
      };
    } catch (error: any) {
      return {
        success: false,
        message: this.getErrorMessage(error.code)
      };
    }
  }

  async login(email: string, password: string): Promise<{ success: boolean; message: string }> {
    try {
      console.log('Firebase login attempt:', { email, passwordLength: password.length });
      const userCredential = await signInWithEmailAndPassword(this.auth, email, password);
      const user = userCredential.user;

      // Temporarily disabled email verification check for testing
      // if (!user.emailVerified) {
      //   await signOut(this.auth);
      //   return {
      //     success: false,
      //     message: 'Please verify your email first. Check your inbox for verification link.'
      //   };
      // }

      console.log('Login successful:', user.email);
      return {
        success: true,
        message: 'Login successful!'
      };
    } catch (error: any) {
      console.error('Login error:', error.code, error.message);
      return {
        success: false,
        message: this.getErrorMessage(error.code)
      };
    }
  }

  async logout(): Promise<void> {
    await signOut(this.auth);
  }

  async loginWithGoogle(): Promise<{ success: boolean; message: string }> {
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(this.auth, provider);
      const user = result.user;

      // Check if user already exists in Firestore
      const usersRef = collection(this.db, 'users');
      const q = query(usersRef, where('uid', '==', user.uid));
      const querySnapshot = await getDocs(q);

      // If user doesn't exist, create new user document
      if (querySnapshot.empty) {
        await addDoc(usersRef, {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || 'Google User',
          createdAt: new Date(),
          emailVerified: true
        });
      }

      console.log('Google login successful:', user.email);
      return {
        success: true,
        message: 'Login successful!'
      };
    } catch (error: any) {
      console.error('Google login error:', error.code, error.message);
      return {
        success: false,
        message: this.getErrorMessage(error.code)
      };
    }
  }

  async resendVerificationEmail(): Promise<{ success: boolean; message: string }> {
    try {
      const user = this.auth.currentUser;
      if (!user) {
        return {
          success: false,
          message: 'No user logged in'
        };
      }

      await sendEmailVerification(user);
      return {
        success: true,
        message: 'Verification email sent to ' + user.email
      };
    } catch (error: any) {
      return {
        success: false,
        message: this.getErrorMessage(error.code)
      };
    }
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  isLoggedIn(): boolean {
    return this.currentUserSubject.value !== null;
  }

  isEmailVerified(): boolean {
    return this.currentUserSubject.value?.emailVerified || false;
  }

  private getErrorMessage(errorCode: string): string {
    const errorMessages: { [key: string]: string } = {
      'auth/email-already-in-use': 'Email already registered',
      'auth/invalid-email': 'Invalid email address',
      'auth/weak-password': 'Password should be at least 6 characters',
      'auth/user-not-found': 'User not found',
      'auth/wrong-password': 'Invalid password',
      'auth/invalid-credential': 'Invalid email or password',
      'auth/too-many-requests': 'Too many login attempts. Try again later.',
      'auth/operation-not-allowed': 'Operation not allowed'
    };

    return errorMessages[errorCode] || 'An error occurred. Please try again.';
  }
}
