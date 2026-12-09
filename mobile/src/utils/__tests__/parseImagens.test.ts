import { parseImagens } from '../parseImagens';

describe('parseImagens', () => {
  it('normalizes data URLs and HTTP URLs from arrays or JSON strings', () => {
    const dataUrl = 'data:image/png;base64,iVBORw0KGgo=';
    const imageUrl = 'https://cdn.example.test/foto.jpg';

    expect(parseImagens([dataUrl, imageUrl])).toEqual([dataUrl, imageUrl]);
    expect(parseImagens(JSON.stringify([dataUrl, imageUrl]))).toEqual([dataUrl, imageUrl]);
  });

  it('accepts a single URL and rejects non-image values', () => {
    expect(parseImagens('https://cdn.example.test/foto.jpg')).toEqual([
      'https://cdn.example.test/foto.jpg',
    ]);
    expect(parseImagens('javascript:alert(1)')).toEqual([]);
    expect(parseImagens('{"unexpected":"object"}')).toEqual([]);
  });
});
