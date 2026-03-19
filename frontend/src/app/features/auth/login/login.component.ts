import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, RouterLink,
    MatFormFieldModule, MatInputModule, MatButtonModule,
    MatCardModule, MatProgressSpinnerModule
  ],
  template: `
    <div class="auth-container">
      <mat-card class="auth-card">
        <mat-card-header>
          <mat-card-title>
            <span class="logo">💬 UM Chat</span>
          </mat-card-title>
          <mat-card-subtitle>Войти в аккаунт</mat-card-subtitle>
        </mat-card-header>

        <mat-card-content>
          <form [formGroup]="loginForm" (ngSubmit)="onSubmit()">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Имя пользователя</mat-label>
              <input matInput formControlName="username" placeholder="username">
              <mat-error *ngIf="loginForm.get('username')?.hasError('required')">
                Обязательное поле
              </mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Пароль</mat-label>
              <input matInput type="password" formControlName="password">
              <mat-error *ngIf="loginForm.get('password')?.hasError('required')">
                Обязательное поле
              </mat-error>
            </mat-form-field>

            <div *ngIf="error" class="error-msg">{{ error }}</div>

            <button mat-raised-button color="primary" type="submit"
                    class="full-width submit-btn" [disabled]="loading">
              <mat-spinner *ngIf="loading" diameter="20"></mat-spinner>
              <span *ngIf="!loading">Войти</span>
            </button>
          </form>
        </mat-card-content>

        <mat-card-actions>
          <p class="link-text">
            Нет аккаунта? <a routerLink="/register">Зарегистрироваться</a>
          </p>
        </mat-card-actions>
      </mat-card>
    </div>
  `,
  styles: [`
    .auth-container {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      background: linear-gradient(135deg, #3f51b5 0%, #7c4dff 100%);
      padding: 16px;
    }
    .auth-card {
      width: 100%;
      max-width: 400px;
      padding: 16px;
    }
    .logo { font-size: 24px; font-weight: 700; color: #3f51b5; }
    .full-width { width: 100%; margin-bottom: 12px; }
    .submit-btn { height: 48px; font-size: 16px; margin-top: 8px; }
    .error-msg { color: #f44336; font-size: 14px; margin-bottom: 8px; }
    .link-text { text-align: center; margin: 0; font-size: 14px; }
    .link-text a { color: #3f51b5; text-decoration: none; font-weight: 500; }
    mat-spinner { display: inline-block; }
  `]
})
export class LoginComponent {
  loginForm: FormGroup;
  loading = false;
  error = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.loginForm = this.fb.group({
      username: ['', Validators.required],
      password: ['', Validators.required]
    });
  }

  onSubmit(): void {
    if (this.loginForm.invalid) return;
    this.loading = true;
    this.error = '';

    this.authService.login(this.loginForm.value).subscribe({
      next: () => this.router.navigate(['/chats']),
      error: (err: any) => {
        this.error = err.error || 'Неверный логин или пароль';
        this.loading = false;
      }
    });
  }
}

