import EnvoyPluginStoragePipelineMock from '../../src/mocks/EnvoyPluginStoragePipelineMock';
import EnvoyPluginAPI from '../../src/sdk/EnvoyPluginAPI';

const pipeline = (installId?: string) => new EnvoyPluginStoragePipelineMock(new EnvoyPluginAPI('token'), installId);

describe('EnvoyPluginStoragePipelineMock update', () => {
  beforeEach(() => EnvoyPluginStoragePipelineMock.reset());

  it.each(['new', null])('replaces an existing value with %p', async (value) => {
    const results = await pipeline('install-1').set('foo', 'old').update('foo', value).execute();

    expect(results[1]).toEqual({ key: 'foo', value });
    expect(EnvoyPluginStoragePipelineMock.list()).toEqual([{ key: 'foo', value }]);
  });

  it('returns null and creates nothing when the key exists only in another scope', async () => {
    const results = await pipeline().set('foo', 'global').execute();
    const updated = await pipeline('install-1').update('foo', 'new').execute();

    expect(updated).toEqual([null]);
    expect(EnvoyPluginStoragePipelineMock.list()).toEqual([]);
    expect(await pipeline().get('foo').execute()).toEqual(results);
  });
});
