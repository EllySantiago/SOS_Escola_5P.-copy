export function parseImagens(imagens: string | string[] | null | undefined): string[] {
  if (!imagens) return [];
  if (Array.isArray(imagens)) {
    return imagens
      .filter((imagem): imagem is string => typeof imagem === 'string')
      .map((imagem) => imagem.trim())
      .filter(isImageSource);
  }

  const source = imagens.trim();
  if (!source) return [];
  if (isImageSource(source)) return [source];

  try {
    const parsed: unknown = JSON.parse(source);
    if (Array.isArray(parsed)) return parseImagens(parsed);
    return typeof parsed === 'string' && parsed !== source ? parseImagens(parsed) : [];
  } catch {
    return [];
  }
}

function isImageSource(value: string): boolean {
  if (/^data:image\/[a-z0-9.+-]+;base64,/i.test(value)) return true;
  if (value.startsWith('/') && !value.startsWith('//')) return true;

  try {
    const url = new URL(value);
    return (url.protocol === 'https:' || url.protocol === 'http:') && Boolean(url.hostname);
  } catch {
    return false;
  }
}
