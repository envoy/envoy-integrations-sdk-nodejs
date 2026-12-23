import EnvoyPluginAPI from '../../src/sdk/EnvoyPluginAPI';
import EnvoyPluginStorage from '../../src/sdk/EnvoyPluginStorage';
import { isEmptyStorageError } from '../../src/util/errorHandling';

/** Storage backed by the real API client, with only the HTTP response stubbed. */
function storageRespondingWith(results: unknown[]) {
  const api = new EnvoyPluginAPI('token');
  const requests: unknown[] = [];
  api.axios.defaults.adapter = (config) => {
    requests.push(JSON.parse(config.data));
    return Promise.resolve({ data: { data: results }, status: 200, statusText: 'OK', headers: {}, config });
  };
  return { storage: new EnvoyPluginStorage(api, 'install-1'), requests };
}

describe('EnvoyPluginStorage update', () => {
  it('sends an update command and resolves to the updated item', async () => {
    const { storage, requests } = storageRespondingWith([{ key: 'foo', value: ['new'] }]);

    await expect(storage.update('foo', ['new'])).resolves.toEqual({ key: 'foo', value: ['new'] });
    expect(requests).toEqual([
      { install_id: 'install-1', commands: [{ action: 'update', key: 'foo', value: ['new'] }] },
    ]);
  });

  it('rejects with an empty storage error when the key does not exist', async () => {
    const { storage } = storageRespondingWith([null]);

    const error = await storage.update('missing', 'new').catch((e) => e);

    expect(error).toBeInstanceOf(Error);
    expect(isEmptyStorageError(error)).toBe(true);
  });
});
