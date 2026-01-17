export function createFileChunks(file, chunkSize) {
  const chunks = [];
  let index = 0;

  for (let offset = 0; offset < file.size; offset += chunkSize) {
    const blob = file.slice(offset, offset + chunkSize);

    chunks.push({
      index,
      blob,
      size: blob.size
    });

    index++;
  }

  return chunks;
}
