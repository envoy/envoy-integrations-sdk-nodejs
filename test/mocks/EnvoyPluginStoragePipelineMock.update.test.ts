import EnvoyPluginStoragePipelineMock from '../../src/mocks/EnvoyPluginStoragePipelineMock';
import EnvoyPluginAPI from '../../src/sdk/EnvoyPluginAPI';
import { isEmptyStorageError } from '../../src/util/errorHandling';

const pipeline = (installId?: string) => new EnvoyPluginStoragePipelineMock(new EnvoyPluginAPI('token'), installId);

describe('EnvoyPluginStoragePipelineMock update', () => {
  beforeEach(() => EnvoyPluginStoragePipelineMock.reset());

  it.each(['new', null])('replaces an existing value with %p', async (value) => {
    const results = await pipeline('install-1').set('foo', 'old').update('foo', value).execute();

    expect(results[1]).toEqual({ key: 'foo', value });
    expect(EnvoyPluginStoragePipelineMock.list()).toEqual([{ key: 'foo', value }]);
  });

  it('rejects and creates nothing when the key exists only in another scope', async () => {
    await pipeline().set('foo', 'global').execute();

    const error = await pipeline('install-1')
      .update('foo', 'new')
      .execute()
      .catch((e) => e);

    expect(isEmptyStorageError(error)).toBe(true);
    expect(EnvoyPluginStoragePipelineMock.list()).toEqual([]);
    expect(EnvoyPluginStoragePipelineMock.get('foo', true)).toBe('global');
  });

  it('applies the other commands before rejecting', async () => {
    const commands = pipeline('install-1').set('a', 1).update('missing', 1).set('b', 2);

    await expect(commands.execute()).rejects.toThrow();

    expect(EnvoyPluginStoragePipelineMock.list()).toEqual([
      { key: 'a', value: 1 },
      { key: 'b', value: 2 },
    ]);
  });
});

describe('EnvoyPluginStoragePipelineMock unique values', () => {
  // The only value setUnique can generate, so it throws while another key has it reserved.
  const options = { chars: '7', size: 1 };

  beforeEach(() => {
    EnvoyPluginStoragePipelineMock.reset();
    EnvoyPluginStoragePipelineMock.setUnique('foo', options);
  });

  it('keeps the value reserved after update and releases it after unset', () => {
    EnvoyPluginStoragePipelineMock.update('foo', 'other');
    expect(() => EnvoyPluginStoragePipelineMock.setUnique('bar', options)).toThrow();

    EnvoyPluginStoragePipelineMock.unset('foo');
    expect(EnvoyPluginStoragePipelineMock.setUnique('bar', options)).toBe('7');
  });

  it('releases the value after set', () => {
    EnvoyPluginStoragePipelineMock.set('foo', 'other');
    expect(EnvoyPluginStoragePipelineMock.setUnique('bar', options)).toBe('7');
  });

  it("does not release another key's value", () => {
    EnvoyPluginStoragePipelineMock.setUnique('baz', { chars: '8', size: 1 });
    EnvoyPluginStoragePipelineMock.update('baz', '7');
    EnvoyPluginStoragePipelineMock.unset('baz');
    expect(() => EnvoyPluginStoragePipelineMock.setUnique('bar', options)).toThrow();
  });
});
