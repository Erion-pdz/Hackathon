import { Component, OnInit, Optional } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonItem, IonList, IonButton,
  IonButtons, IonBackButton, IonIcon, IonThumbnail, IonLabel, IonFab, IonFabButton, IonSkeletonText,
  IonModal
} from '@ionic/angular/standalone';
import { PhotoService, PhotoMeta } from '../../services/photo';

@Component({
  standalone: true,
  selector: 'app-gallery',
  templateUrl: './gallery.page.html',
  styleUrls: ['./gallery.page.scss'],
  imports: [CommonModule, IonHeader, IonToolbar, IonTitle, IonContent, IonList, IonItem, IonButton, IonButtons, IonBackButton, IonIcon, IonThumbnail, IonLabel, IonFab, IonFabButton, IonSkeletonText, IonModal],
})
export class GalleryPage implements OnInit {
  photos: PhotoMeta[] = [];
  loading = true;
  selectedPhotoModal?: PhotoMeta;

  constructor(@Optional() public photoSvc: PhotoService) {}

  async ngOnInit() {
    try {
      if (this.photoSvc) {
        await this.photoSvc.load();
        this.photos = this.photoSvc.photos;
        console.log('Photos chargées:', this.photos);
        this.photos.forEach(p => {
          console.log(`Photo ${p.id}: webviewPath =`, p.webviewPath);
        });
      }
    } catch (err) {
      console.error('Erreur chargement photos:', err);
      this.photos = [];
    } finally {
      this.loading = false;
    }
  }

  trackById = (_: number, p: PhotoMeta) => p.id;

  async take() {
    if (!this.photoSvc) return;
    this.loading = true;
    try {
      const newPhoto = await this.photoSvc.takePhoto();
      this.photos = [...this.photoSvc.photos];
    } catch (err) {
      console.error('Erreur prise de photo:', err);
    } finally {
      this.loading = false;
    }
  }

  async like(p: PhotoMeta) {
    if (!this.photoSvc) return;
    await this.photoSvc.toggleLike(p.id);
  }

  async remove(p: PhotoMeta) {
    if (!this.photoSvc) return;
    await this.photoSvc.deletePhoto(p.id);
    this.photos = [...this.photoSvc.photos];
  }

  getPhotoPath(p: PhotoMeta): string {
    return p.webviewPath || '';
  }

  onImageError(event: any) {
    console.warn('Erreur chargement image:', event.target.src);
    event.target.style.display = 'none';
    event.target.parentElement.innerHTML = '<span style="font-size: 36px; opacity: 0.5;">🖼️</span>';
  }

  openPhotoModal(photo: PhotoMeta) {
    this.selectedPhotoModal = photo;
  }

  closePhotoModal() {
    this.selectedPhotoModal = undefined;
  }
}
