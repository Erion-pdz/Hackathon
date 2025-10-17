import { TestBed } from '@angular/core/testing';
import { PhotoService, PhotoMeta } from './photo';
import { StorageService } from './storage';
import { Camera } from '@capacitor/camera';
import { Geolocation } from '@capacitor/geolocation';
import { Filesystem } from '@capacitor/filesystem';

describe('PhotoService', () => {
  let service: PhotoService;
  let storageMock: jasmine.SpyObj<StorageService>;

  beforeEach(() => {
    storageMock = jasmine.createSpyObj('StorageService', ['get', 'set']);

    TestBed.configureTestingModule({
      providers: [
        PhotoService,
        { provide: StorageService, useValue: storageMock },
      ],
    });

    service = TestBed.inject(PhotoService);

    // Mocks Capacitor
    spyOn(Camera, 'getPhoto').and.resolveTo({
      base64String: 'FAKE_BASE64',
      format: 'jpeg',
    } as any);

    spyOn(Geolocation, 'getCurrentPosition').and.resolveTo({
      coords: { latitude: 43.61, longitude: 3.88 } as any,
    } as any);

    spyOn(Filesystem, 'writeFile').and.resolveTo();
    spyOn(Filesystem, 'getUri').and.resolveTo({ uri: 'file:///data/user/0/app/files/photo_x.jpeg' } as any);
    spyOn(Filesystem, 'deleteFile').and.resolveTo();
  });

  it('load() charge les photos depuis le storage', async () => {
    const saved: PhotoMeta[] = [{ id: '1', filePath: 'a.jpg', createdAt: 1, liked: false }];
    storageMock.get.and.resolveTo(saved);

    await service.load();
    expect(service.photos.length).toBe(1);
    expect(service.photos[0].id).toBe('1');
  });

  it('takePhoto() ajoute une photo avec metadata et persiste', async () => {
    storageMock.get.and.resolveTo([]);
    storageMock.set.and.resolveTo();

    await service.load();
    const meta = await service.takePhoto();

    expect(Filesystem.writeFile).toHaveBeenCalled();
    expect(Filesystem.getUri).toHaveBeenCalled();
    expect(meta.lat).toBeCloseTo(43.61, 2);
    expect(service.photos.length).toBe(1);
    expect(storageMock.set).toHaveBeenCalled(); // persist
  });

  it('toggleLike() inverse le like et persiste', async () => {
    const initial: PhotoMeta = { id: 'p1', filePath: 'a.jpg', createdAt: Date.now(), liked: false };
    (service as any)._photos = [initial];
    storageMock.set.and.resolveTo();

    await service.toggleLike('p1');

    expect(service.photos[0].liked).toBeTrue();
    expect(storageMock.set).toHaveBeenCalled();
  });

  it('deletePhoto() supprime la photo et le fichier puis persiste', async () => {
    const p: PhotoMeta = { id: 'p2', filePath: 'b.jpg', createdAt: Date.now(), liked: false };
    (service as any)._photos = [p];
    storageMock.set.and.resolveTo();

    await service.deletePhoto('p2');

    expect(Filesystem.deleteFile).toHaveBeenCalledWith({ path: 'b.jpg', directory: jasmine.anything() });
    expect(service.photos.length).toBe(0);
    expect(storageMock.set).toHaveBeenCalled();
  });
});
