import { StorageService } from './storage';
import { Preferences } from '@capacitor/preferences';

describe('StorageService', () => {
  let service: StorageService;

  beforeEach(() => {
    service = new StorageService();
  });

  it('set() appelle Preferences.set avec une valeur JSON', async () => {
    const spy = spyOn(Preferences, 'set').and.resolveTo();
    await service.set('k', { a: 1 });
    expect(spy).toHaveBeenCalledWith({ key: 'k', value: JSON.stringify({ a: 1 }) });
  });

  it('get() retourne l’objet parsé', async () => {
    spyOn(Preferences, 'get').and.resolveTo({ value: JSON.stringify({ a: 2 }) });
    const val = await service.get<{ a: number }>('k');
    expect(val).toEqual({ a: 2 });
  });

  it('get() retourne null si pas de valeur', async () => {
    spyOn(Preferences, 'get').and.resolveTo({ value: null as any });
    const val = await service.get('absent');
    expect(val).toBeNull();
  });

  it('remove() appelle Preferences.remove', async () => {
    const spy = spyOn(Preferences, 'remove').and.resolveTo();
    await service.remove('k');
    expect(spy).toHaveBeenCalledWith({ key: 'k' });
  });
});
