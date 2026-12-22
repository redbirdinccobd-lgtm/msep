import {Injectable, signal} from '@angular/core';

export interface Notification {
  message: string;
  type: 'success' | 'error' | 'warning';
  id: number;
}

@Injectable({providedIn: 'root'})
export class NotificationService {
  notifications = signal<Notification[]>([]);

  show(message: string, type: 'success' | 'error' | 'warning' = 'success') {
    const id = Date.now();
    this.notifications.update(prev => [...prev, {id, message, type}]);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
      this.remove(id);
    }, 5000);
  }

  success(message: string) { this.show(message, 'success'); }
  error(message: string) { this.show(message, 'error'); }
  warning(message: string) { this.show(message, 'warning'); }

  remove(id: number) {
    this.notifications.update(prev => prev.filter(n => n.id !== id));
  }
}
