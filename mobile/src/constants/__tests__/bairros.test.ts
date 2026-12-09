import { readFileSync } from 'node:fs';
import path from 'node:path';
import { BAIRROS_RECIFE } from '../bairros';

describe('BAIRROS_RECIFE', () => {
  it('matches the backend and frontend lists and is complete, alphabetically ordered, and unique', () => {
    const readProjectList = (relativePath: string) => {
      const source = readFileSync(path.resolve(__dirname, relativePath), 'utf8');
      const arraySource = source.match(/export const BAIRROS_RECIFE = \[([\s\S]*?)\];/)?.[1];
      if (!arraySource) throw new Error(`BAIRROS_RECIFE not found in ${relativePath}`);
      return Array.from(arraySource.matchAll(/'([^']+)'/g), (match) => match[1]);
    };

    const frontendBairros = readProjectList('../../../../frontend/src/constants/bairros.ts');
    const backendBairros = readProjectList('../../../../backend/src/constants/bairros.ts');
    expect(BAIRROS_RECIFE).toEqual(frontendBairros);
    expect(BAIRROS_RECIFE).toEqual(backendBairros);
    expect(BAIRROS_RECIFE).toHaveLength(94);
    expect(new Set(BAIRROS_RECIFE).size).toBe(BAIRROS_RECIFE.length);

    const sortKey = (value: string) =>
      value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
    expect(BAIRROS_RECIFE).toEqual([...BAIRROS_RECIFE].sort((a, b) => sortKey(a).localeCompare(sortKey(b), 'pt-BR')));
  });
});
