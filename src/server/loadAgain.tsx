import { lazy, Suspense, useState, type ComponentType, type LazyExoticComponent } from 'react';
import { isRecord } from '../../shared/check';
import { freshAddress } from './freshAddress';

interface Module {
  default: ComponentType;
}
const isModule = (value: unknown): value is Module =>
  isRecord(value) && typeof value.default === 'function';

/**
 * A screen downloaded when it is opened. When the network drops on the way, its file is asked for
 * once more at a fresh address; if that fails too, opening the screen again starts over, where
 * `lazy` alone would fail until the page is refreshed.
 */
export function later(load: () => Promise<Module>): ComponentType {
  let failures = 0;
  let failure: unknown;
  const ask = async (): Promise<Module> => {
    const address = freshAddress(failure, window.location.origin, failures);
    if (!address) return load();
    const module: unknown = await import(/* @vite-ignore */ address);
    if (!isModule(module)) throw new Error('Not a screen of the site');
    return module;
  };
  const failed = (error: unknown) => {
    failures += 1;
    // A failure that names no file is no news of where to ask.
    if (freshAddress(error, window.location.origin, failures)) failure = error;
  };
  const start = (): LazyExoticComponent<ComponentType> =>
    lazy(async () => {
      try {
        return await ask();
      } catch (error) {
        failed(error);
      }
      try {
        return await ask();
      } catch (error) {
        failed(error);
        Screen = start();
        throw error;
      }
    });
  let Screen = start();

  return function Later() {
    // The one this visit to the screen began with, however the next one will be asked for.
    const [Page] = useState(() => Screen);
    return (
      <Suspense>
        <Page />
      </Suspense>
    );
  };
}
