import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { UserService } from '../../../core/services/user.service';
import { User } from '../../../core/models/user.model';

@Component({
  selector: 'app-add-member-dialog',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatDialogModule,
    MatButtonModule, MatFormFieldModule, MatInputModule, MatListModule
  ],
  template: `
    <h2 mat-dialog-title>Добавить участника</h2>
    <mat-dialog-content>
      <div class="search-box">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Поиск по имени</mat-label>
          <input matInput [(ngModel)]="query" (ngModelChange)="onSearch()" placeholder="Enter username">
        </mat-form-field>
      </div>

      <div class="results-list">
        <mat-list>
          <mat-list-item *ngFor="let user of results()" (click)="selectedUser = user" [class.selected]="selectedUser?.id === user.id">
            <div matListItemTitle>{{ user.username }}</div>
            <div matListItemLine>{{ user.email }}</div>
          </mat-list-item>
        </mat-list>
        
        <div *ngIf="results().length === 0 && query" class="no-results">
          Пользователи не найдены
        </div>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Отмена</button>
      <button mat-raised-button color="primary" 
              [disabled]="!selectedUser"
              (click)="addMember()">
        Добавить
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .search-box { margin-bottom: 10px; }
    .full-width { width: 100%; }
    .results-list { max-height: 300px; overflow-y: auto; min-height: 100px; }
    .no-results { padding: 20px; text-align: center; color: #999; }
    mat-list-item { cursor: pointer; }
    mat-list-item:hover { background: #f5f5f5; }
    mat-list-item.selected { background: #e3f2fd; }
  `]
})
export class AddMemberDialogComponent {
  query = '';
  results = signal<User[]>([]);
  selectedUser: User | null = null;
  private searchTimeout: any;

  constructor(
    private dialogRef: MatDialogRef<AddMemberDialogComponent>,
    private userService: UserService
  ) {}

  onSearch(): void {
    clearTimeout(this.searchTimeout);
    if (!this.query.trim()) {
      this.results.set([]);
      return;
    }
    this.searchTimeout = setTimeout(() => {
      this.userService.searchUsers(this.query).subscribe({
        next: (users) => this.results.set(users),
        error: () => this.results.set([])
      });
    }, 300);
  }

  addMember(): void {
    if (this.selectedUser) {
      this.dialogRef.close(this.selectedUser);
    }
  }
}

