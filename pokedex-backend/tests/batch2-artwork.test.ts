import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';

test('Batch 2 form artwork is decodable WebP with distinct normal and shiny pixels', async () => {
  for (const form of [
    'koraidon-sprinting-build', 'koraidon-gliding-build', 'miraidon-drive-mode', 'miraidon-glide-mode',
    'meganium-mega', 'feraligatr-mega', 'emboar-mega',
  ]) {
    const normal = sharp(new URL('../public/images/pokemon/normal/' + form + '.webp', import.meta.url).pathname);
    const shiny = sharp(new URL('../public/images/pokemon/shiny/' + form + '.webp', import.meta.url).pathname);
    const [normalMetadata, shinyMetadata] = await Promise.all([normal.metadata(), shiny.metadata()]);
    assert.equal(normalMetadata.format, 'webp');
    assert.equal(shinyMetadata.format, 'webp');
    assert.equal(normalMetadata.width, shinyMetadata.width);
    assert.equal(normalMetadata.height, shinyMetadata.height);
    const [normalPixels, shinyPixels] = await Promise.all([normal.ensureAlpha().raw().toBuffer(), shiny.ensureAlpha().raw().toBuffer()]);
    assert.notDeepEqual(normalPixels, shinyPixels);
  }
});
