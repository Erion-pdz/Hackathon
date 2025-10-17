import { Injectable } from '@angular/core';
import { Camera, CameraResultType, CameraSource, Photo } from '@capacitor/camera';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Preferences } from '@capacitor/preferences';
import { Geolocation } from '@capacitor/geolocation';
import { Platform } from '@ionic/angular';
import { Capacitor } from '@capacitor/core';

export interface PhotoMeta {
  id: string;
  filepath: string;
  webviewPath: string;
  createdAt: number;
  liked: boolean;
  lat?: number;
  lng?: number;
}

@Injectable({
  providedIn: 'root',
})
export class PhotoService {
  photos: PhotoMeta[] = [];
  PHOTO_STORAGE = 'photos';

  constructor(private platform: Platform) {}

  async takePhoto(): Promise<PhotoMeta> {
    const photo = await Camera.getPhoto({
      resultType: CameraResultType.Uri,
      source: CameraSource.Camera,
      quality: 100,
    });

    const fileName = new Date().getTime() + '.jpeg';
    const savedFile = await this.savePicture(photo, fileName);
    
    try {
      const coordinates = await Geolocation.getCurrentPosition();
      savedFile.lat = coordinates.coords.latitude;
      savedFile.lng = coordinates.coords.longitude;
    } catch (err) {
      console.warn('Géolocalisation indisponible:', err);
    }
    
    this.photos.unshift(savedFile);
    await this.savePhotos();
    return savedFile;
  }

  async savePicture(cameraPhoto: Photo, fileName: string): Promise<PhotoMeta> {
    let webviewPath = '';

    if (this.platform.is('hybrid')) {
      try {
        const file = await Filesystem.readFile({
          path: cameraPhoto.path!,
        });
        
        await Filesystem.writeFile({
          path: fileName,
          data: file.data,
          directory: Directory.Data,
        });

        const uri = await Filesystem.getUri({
          path: fileName,
          directory: Directory.Data,
        });
        
        // Convertir l'URI natif en URL utilisable par le WebView
        webviewPath = Capacitor.convertFileSrc(uri.uri);
        console.log('Photo saved on mobile:', webviewPath);
      } catch (e) {
        console.error('Erreur sauvegarde mobile:', e);
        webviewPath = cameraPhoto.webPath || '';
      }
    } else {
      try {
        const response = await fetch(cameraPhoto.webPath!);
        const blob = await response.blob();
        const dataUrl = await this.convertBlobToBase64(blob) as string;
        
        // S'assurer qu'on n'a pas de double data:
        if (dataUrl.includes('data:image')) {
          webviewPath = dataUrl;
        } else {
          webviewPath = `data:image/jpeg;base64,${dataUrl}`;
        }
      } catch (e) {
        console.error('Erreur sauvegarde web:', e);
        webviewPath = cameraPhoto.webPath || '';
      }
    }

    return {
      id: fileName,
      filepath: '',
      webviewPath,
      createdAt: Date.now(),
      liked: false,
    };
  }

  convertBlobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const result = reader.result as string;
        // Retourner seulement le contenu data URL complet
        resolve(result);
      };
      reader.readAsDataURL(blob);
    });
  };

  async loadPhotos(): Promise<void> {
    const { value } = await Preferences.get({ key: this.PHOTO_STORAGE });
    this.photos = (value ? JSON.parse(value) : []) as PhotoMeta[];

    for (let photo of this.photos) {
      await this.updateWebviewPath(photo);
    }
  }

  async load(): Promise<void> {
    await this.loadPhotos();
  }

  async updateWebviewPath(photo: PhotoMeta): Promise<void> {
    if (this.platform.is('hybrid')) {
      try {
        const uri = await Filesystem.getUri({
          path: photo.id,
          directory: Directory.Data,
        });
        // Convertir l'URI natif en URL utilisable par le WebView
        photo.webviewPath = Capacitor.convertFileSrc(uri.uri);
        console.log('Photo path updated:', photo.webviewPath);
      } catch (e) {
        console.warn('Erreur lecture fichier:', e);
      }
    }
  }

  async savePhotos(): Promise<void> {
    await Preferences.set({
      key: this.PHOTO_STORAGE,
      value: JSON.stringify(this.photos),
    });
  }

  async toggleLike(id: string): Promise<void> {
    const photo = this.photos.find(p => p.id === id);
    if (photo) {
      photo.liked = !photo.liked;
      await this.savePhotos();
    }
  }

  async deletePhoto(id: string): Promise<void> {
    try {
      await Filesystem.deleteFile({
        path: id,
        directory: Directory.Data,
      });
    } catch (e) {
      console.warn('Erreur suppression fichier:', e);
    }

    this.photos = this.photos.filter(p => p.id !== id);
    await this.savePhotos();
  }
}
