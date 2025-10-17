import { Component, OnInit, Optional } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
} from '@ionic/angular/standalone';
import { PhotoService, PhotoMeta } from '../services/photo';

@Component({
  standalone: true,
  selector: 'app-home',
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
  imports: [CommonModule, RouterModule, IonHeader, IonToolbar, IonTitle, IonContent],
})
export class HomePage implements OnInit {
  last?: PhotoMeta;
  loading = true;

  constructor(@Optional() public photoSvc: PhotoService, private router: Router) {}

  async ngOnInit() {
    try {
      if (this.photoSvc) {
        await this.photoSvc.load();
        this.last = this.photoSvc.photos[0];
      }
    } catch (err) {
      console.error('Erreur chargement:', err);
      this.last = undefined;
    } finally {
      this.loading = false;
    }
  }

  async take() {
    if (!this.photoSvc) return;
    this.loading = true;
    try {
      this.last = await this.photoSvc.takePhoto();
    } catch (err) {
      console.error('Erreur prise de photo:', err);
    } finally {
      this.loading = false;
    }
  }

  goGallery() {
    this.router.navigateByUrl('/gallery');
  }

  goMap() {
    this.router.navigateByUrl('/map');
  }

  onPhotoError(event: any) {
    console.warn('Erreur chargement image:', event.target.src);
    event.target.style.display = 'none';
    event.target.parentElement.innerHTML = '<span style="font-size: 64px; opacity: 0.3;">🖼️</span>';
  }

  getPhotoPath(p: PhotoMeta | undefined): string {
    return p?.webviewPath || '';
  }
}
