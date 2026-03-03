export function hasBuffer(file: unknown): file is { buffer: Buffer } {
  return (
    typeof file === 'object' &&
    file !== null &&
    'buffer' in file &&
    (file as { buffer: unknown }).buffer instanceof Buffer
  );
}
