import { Component, OnInit, ViewChild, ElementRef, AfterViewInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonButtons, IonBackButton, IonModal, IonSpinner } from '@ionic/angular/standalone';
import { PhotoService, PhotoMeta } from '../../services/photo';

declare var L: any;

@Component({
  standalone: true,
  selector: 'app-map',
  templateUrl: './map.page.html',
  styleUrls: ['./map.page.scss'],
  imports: [CommonModule, IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonButtons, IonBackButton, IonModal, IonSpinner],
})
export class MapPage implements OnInit, AfterViewInit {
  @ViewChild('mapDiv') mapDiv?: ElementRef;
  
  photos: PhotoMeta[] = [];
  allPhotos: PhotoMeta[] = [];
  selectedPhoto?: PhotoMeta;
  loading = true;
  map: any;
  mapInitialized = false;
  debugLog: string[] = [];

  constructor(
    public photoSvc: PhotoService,
    private cdr: ChangeDetectorRef
  ) {
    this.log('MapPage constructor');
  }

  log(message: string, data?: any) {
    const timestamp = new Date().toLocaleTimeString();
    const logMsg = `[${timestamp}] ${message}`;
    this.debugLog.push(logMsg);
    console.log(logMsg, data || '');
  }

  async ngOnInit() {
    this.log('ngOnInit start');
    try {
      this.log('Loading photos...');
      await this.photoSvc.load();
      
      this.allPhotos = this.photoSvc.photos || [];
      this.log('Photos loaded', { total: this.allPhotos.length });
      
      // Log chaque photo
      this.allPhotos.forEach((p, idx) => {
        this.log(`Photo ${idx}:`, {
          id: p.id,
          lat: p.lat,
          lng: p.lng,
          hasCoords: !!(p.lat && p.lng),
          webviewPath: p.webviewPath?.substring(0, 50)
        });
      });
      
      // Filtrer les photos avec coordonnées
      this.photos = this.allPhotos.filter(p => {
        const hasCoords = p.lat !== undefined && p.lng !== undefined && p.lat !== null && p.lng !== null;
        this.log(`Filter check for ${p.id}: lat=${p.lat}, lng=${p.lng}, valid=${hasCoords}`);
        return hasCoords;
      });
      
      this.log('Photos with coords', { count: this.photos.length });
      
      if (this.photos.length === 0) {
        this.log('⚠️ ATTENTION: Aucune photo avec coordonnées!');
        this.log('Affichage de toutes les photos sur la carte (position par défaut)');
        this.photos = this.allPhotos;
      }
      
    } catch (err) {
      this.log('❌ Erreur ngOnInit:', err);
      console.error('Erreur:', err);
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
      this.log('ngOnInit end');
    }
  }

  ngAfterViewInit() {
    this.log('ngAfterViewInit called', { mapDivExists: !!this.mapDiv?.nativeElement, photosCount: this.photos.length });
    
    // Attendre que Angular finisse la détection de changements
    setTimeout(() => {
      this.log('Initializing map after timeout');
      this.initMap();
    }, 300);
  }

  initMap() {
    this.log('initMap() start');

    if (!this.mapDiv?.nativeElement) {
      this.log('❌ mapDiv not found');
      return;
    }

    if (typeof L === 'undefined') {
      this.log('❌ Leaflet not loaded');
      return;
    }

    if (this.photos.length === 0) {
      this.log('⚠️ No photos to display');
      return;
    }

    try {
      const container = this.mapDiv.nativeElement;
      
      // Vérifier que le conteneur est visible
      this.log('Container info', {
        display: window.getComputedStyle(container).display,
        offsetHeight: container.offsetHeight,
        offsetWidth: container.offsetWidth
      });

      // Forcer les dimensions
      const mapHeight = window.innerHeight - 56;
      container.style.width = '100%';
      container.style.height = mapHeight + 'px';
      container.style.display = 'block';
      container.style.position = 'relative';

      this.log('Container styled', {
        width: container.style.width,
        height: container.style.height,
        clientWidth: container.clientWidth,
        clientHeight: container.clientHeight
      });

      if (container.clientWidth === 0 || container.clientHeight === 0) {
        this.log('❌ Container has invalid dimensions');
        return;
      }

      // Créer la carte
      this.map = L.map(container, {
        preferCanvas: true,
        scrollWheelZoom: true,
        tap: true,
        trackResize: true
      });
      
      this.log('✅ Map object created');

      // Ajouter la couche de tuiles
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
        maxZoom: 19,
        minZoom: 2
      }).addTo(this.map);
      
      this.log('✅ Tile layer added');

      // Ajouter les marqueurs
      const markers: any[] = [];
      const bounds = L.latLngBounds([]);

      this.photos.forEach((p, i) => {
        try {
          const lat = p.lat || 48.8566;
          const lng = p.lng || 2.3522;
          
          const marker = L.marker([lat, lng], {
            title: `Photo ${i + 1}`
          })
            .bindPopup(`<strong>Photo ${i + 1}</strong><br>${new Date(p.createdAt).toLocaleString()}`)
            .on('click', () => this.selectPhoto(p))
            .addTo(this.map);
          
          markers.push(marker);
          bounds.extend([lat, lng]);
          
          this.log(`✅ Marker added`, { index: i, lat, lng });
        } catch (markerErr) {
          this.log(`❌ Error adding marker ${i}:`, markerErr);
        }
      });

      // Ajuster la vue
      if (markers.length === 1) {
        this.map.setView([this.photos[0].lat || 48.8566, this.photos[0].lng || 2.3522], 12);
        this.log('✅ Map centered on single photo');
      } else if (markers.length > 1) {
        this.map.fitBounds(bounds, { padding: [50, 50] });
        this.log('✅ Map fitted to all markers');
      }

      // Redimensionner
      setTimeout(() => {
        if (this.map) {
          this.map.invalidateSize();
          this.log('✅ Map resized');
        }
      }, 200);

      this.mapInitialized = true;
      this.log('✅ Map fully initialized with ' + markers.length + ' markers');
      
    } catch (err) {
      this.log('❌ Map error:', err);
      console.error('Map error:', err);
    }
  }

  selectPhoto(p: PhotoMeta) {
    this.log('selectPhoto', { id: p.id });
    this.selectedPhoto = p;
  }

  closeModal() {
    this.selectedPhoto = undefined;
  }

  async like(p: PhotoMeta) {
    await this.photoSvc.toggleLike(p.id);
    this.log('Photo liked', { id: p.id });
  }

  async remove(p: PhotoMeta) {
    await this.photoSvc.deletePhoto(p.id);
    this.photos = this.photos.filter(ph => ph.id !== p.id);
    this.log('Photo deleted', { id: p.id });
    this.closeModal();
  }

  trackById = (_: number, p: PhotoMeta) => p.id;

  getDebugLog(): string {
    return this.debugLog.join('\n');
  }
}
