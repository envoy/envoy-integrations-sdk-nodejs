import EnvoyPluginStoragePipeline from '../base/EnvoyPluginStoragePipeline';
import { EnvoyStorageSetUniqueNumOptions, EnvoyStorageSetUniqueOptions } from '../internal/EnvoyStorageCommand';
import EnvoyStorageItem from './EnvoyStorageItem';
import EnvoyPluginAPI from './EnvoyPluginAPI';

/**
 * A key-value storage that can be scoped to a specific install,
 * or to the plugin itself.
 *
 * @category Storage
 * @category Request Object
 */
export default class EnvoyPluginStorage {
  protected readonly api: EnvoyPluginAPI;

  readonly installId: string | undefined;

  constructor(pluginAPI: EnvoyPluginAPI, installId?: string) {
    this.api = pluginAPI;
    this.installId = installId;
  }

  /**
   * Creates a new pipeline instance.
   */
  pipeline(): EnvoyPluginStoragePipeline {
    return new EnvoyPluginStoragePipeline(this.api, this.installId);
  }

  /**
   * Gets a single {@link EnvoyStorageItem} from storage.
   *
   * Wrapper for single pipeline get.
   */
  get<Value = unknown>(key: string) {
    return this.pipeline().get(key).executeSingle<EnvoyStorageItem<Value> | { key: string; value: undefined }>();
  }

  /**
   * Sets a single {@link EnvoyStorageItem} from storage.
   *
   * Wrapper for single pipeline set.
   */
  set<Value = unknown>(key: string, value: Value) {
    return this.pipeline().set(key, value).executeSingle<EnvoyStorageItem<Value>>();
  }

  /**
   * Replaces the value of an existing {@link EnvoyStorageItem} in place.
   *
   * `set` deletes the item and creates a new one, so a concurrent `get` can find nothing in between.
   * `update` has no such gap, which suits a key that is read while it is being rewritten.
   * It does not merge concurrent writes: the last one wins.
   *
   * Rejects with an error that `isEmptyStorageError` recognizes if the key does not exist, and never creates it.
   * An item deleted while the update is running can still resolve as updated.
   *
   * Keep using `set` when:
   * - the key may not exist yet.
   * - the item came from `setUnique` or `setUniqueNum` and its unique value should be released for reuse.
   *   `update` leaves the old value reserved.
   * - the item should count as new. `update` keeps its creation time, and so its position in `list`.
   * - Envoy itself reads the key, such as `inviteCardNumber/<invite ID>`. Envoy can keep showing a QR code made from
   *   the old value until the item is replaced.
   *
   * Wrapper for single pipeline update.
   */
  update<Value = unknown>(key: string, value: Value) {
    return this.pipeline().update(key, value).executeSingle<EnvoyStorageItem<Value>>();
  }

  /**
   * Sets a single unique string {@link EnvoyStorageItem} from storage.
   *
   * Wrapper for single pipeline setUnique.
   */
  setUnique(key: string, options: EnvoyStorageSetUniqueOptions = {}) {
    return this.pipeline()
      .setUnique(key, options)
      .executeSingle<EnvoyStorageItem<string> | { key: string; value: undefined }>();
  }

  /**
   * Sets a single unique number {@link EnvoyStorageItem} from storage.
   *
   * Wrapper for single pipeline setUnique.
   */
  setUniqueNum(key: string, options: EnvoyStorageSetUniqueNumOptions = {}) {
    return this.pipeline()
      .setUniqueNum(key, options)
      .executeSingle<EnvoyStorageItem<number> | { key: string; value: undefined }>();
  }

  /**
   * Unsets an {@link EnvoyStorageItem} from storage. Returns null if the item did not previously exist.
   *
   * Wrapper for single pipeline unset.
   */
  unset<Value = unknown>(key: string) {
    return this.pipeline().unset(key).executeSingle<EnvoyStorageItem<Value> | { key: string; value: undefined }>();
  }

  /**
   * Returns an array of {@link EnvoyStorageItem} from storage.
   *
   * Wrapper for single pipeline list.
   */
  list<Value = unknown>(page = 1) {
    return this.pipeline().list(page).executeSingle<Array<EnvoyStorageItem<Value>>>();
  }
}
