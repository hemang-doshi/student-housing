import { readFileSync } from 'fs';
import { globSync } from 'glob';

import { MATERIAL } from './icons';

const androidSymbols = JSON.parse(readFileSync('node_modules/expo-symbols/build/android/symbols.json', 'utf8'));

describe('icon map', () => {
  it('every SF Symbol used in the app has an Android Material Symbol', () => {
    const used = new Set<string>();
    for (const f of globSync('src/**/*.tsx')) {
      const src = readFileSync(f, 'utf8');
      for (const m of src.matchAll(/<Icon name=\{?["'`]([a-z0-9.]+)["'`]/g)) used.add(m[1]);
      for (const m of src.matchAll(/ icon="([a-z0-9.]+)"/g)) used.add(m[1]);
      for (const m of src.matchAll(/icon\(\s*'([a-z0-9.]+)'/g)) { used.add(m[1]); used.add(`${m[1]}.fill`); }
      for (const m of src.matchAll(/icon: '([a-z0-9.]+)'/g)) used.add(m[1]);
    }
    const missing = [...used].filter((n) => !MATERIAL[n]);
    expect(missing).toEqual([]);
  });
  it('every mapped Material Symbol exists in the font', () => {
    for (const v of Object.values(MATERIAL)) expect(androidSymbols[v]).toBeDefined();
  });
});
