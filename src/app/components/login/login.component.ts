import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { FirebaseAuthService } from '../../services/firebase-auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  email = signal('');
  password = signal('');
  displayName = signal('');
  isSignup = signal(false);
  message = signal('');
  messageType = signal<'success' | 'error'>('success');
  isLoading = signal(false);
  showPassword = signal(false);
  isSubmitting = false; // Prevent double submission

  constructor(private authService: FirebaseAuthService, private router: Router) {}

  toggleMode(): void {
    this.isSignup.set(!this.isSignup());
    this.message.set('');
    this.email.set('');
    this.password.set('');
    this.displayName.set('');
  }

  togglePasswordVisibility(): void {
    this.showPassword.set(!this.showPassword());
  }

  async loginWithGoogle(): Promise<void> {
    this.isLoading.set(true);
    const result = await this.authService.loginWithGoogle();
    this.showMessage(result.message, result.success ? 'success' : 'error');
    if (result.success) {
      setTimeout(() => {
        this.router.navigate(['/dashboard']);
      }, 1000);
    }
    this.isLoading.set(false);
  }

  async submit(): Promise<void> {
    // Prevent double submission
    if (this.isSubmitting) {
      return;
    }

    const emailVal = this.email().trim();
    const passwordVal = this.password();

    console.log('Form submission:', { 
      email: emailVal, 
      passwordLength: passwordVal.length,
      isSignup: this.isSignup()
    });

    if (!emailVal || !passwordVal) {
      this.showMessage('Please fill all fields', 'error');
      return;
    }

    if (this.isSignup() && !this.displayName().trim()) {
      this.showMessage('Please enter your name', 'error');
      return;
    }

    this.isSubmitting = true;
    this.isLoading.set(true);

    try {
      if (this.isSignup()) {
        const result = await this.authService.signup(emailVal, passwordVal, this.displayName());
        this.showMessage(result.message, result.success ? 'success' : 'error');
        if (result.success) {
          // Don't clear password so user can login immediately
          setTimeout(() => {
            this.isSignup.set(false);
            this.displayName.set('');
            this.isSubmitting = false;
          }, 2000);
        } else {
          this.isSubmitting = false;
        }
      } else {
        console.log('Attempting login with:', { email: emailVal, passwordLength: passwordVal.length });
        const result = await this.authService.login(emailVal, passwordVal);
        console.log('Login result:', result);
        this.showMessage(result.message, result.success ? 'success' : 'error');
        if (result.success) {
          setTimeout(() => {
            this.router.navigate(['/dashboard']);
          }, 1000);
        } else {
          this.isSubmitting = false;
        }
      }
    } catch (error) {
      console.error('Submission error:', error);
      this.showMessage('An unexpected error occurred', 'error');
      this.isSubmitting = false;
    }

    this.isLoading.set(false);
  }

  private showMessage(msg: string, type: 'success' | 'error'): void {
    this.message.set(msg);
    this.messageType.set(type);
    setTimeout(() => this.message.set(''), 5000);
  }
}
