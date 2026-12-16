import maplibregl from 'maplibre-gl';

let registered = false;

/**
 * Registers `hillshade-multiply://` protocol for MapLibre raster tiles.
 * Converts grayscale hillshade pixels (H in [0, 255]) into pure-black alpha pixels
 * RGBA(0, 0, 0, 255 - H). Under standard alpha compositing:
 *   C_out = 0 * alpha + C_base * (1 - alpha) = C_base * (H / 255)
 * which is mathematically identical to Photoshop/QGIS Multiply blend mode.
 */
export function registerHillshadeProtocol(): void {
  if (registered) return;
  registered = true;

  maplibregl.addProtocol('hillshade-multiply', async (params, abortController) => {
    const rawUrl = params.url.replace(/^hillshade-multiply:\/\//, '');
    const res = await fetch(rawUrl, {
      mode: 'cors',
      signal: abortController.signal,
    });
    if (!res.ok) {
      throw new Error(`Hillshade tile error ${res.status}`);
    }

    const blob = await res.blob();
    try {
      const bitmap = await createImageBitmap(blob);
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        bitmap.close();
        return { data: await blob.arrayBuffer() };
      }

      ctx.drawImage(bitmap, 0, 0);
      bitmap.close();

      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        // Grayscale luminance (Esri World_Hillshade is grayscale R=G=B)
        const lum = d[i];
        const origAlpha = d[i + 3] / 255;
        d[i] = 0;
        d[i + 1] = 0;
        d[i + 2] = 0;
        d[i + 3] = Math.round((255 - lum) * origAlpha);
      }
      ctx.putImageData(imgData, 0, 0);

      const outBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/png')
      );
      if (outBlob) {
        return { data: await outBlob.arrayBuffer() };
      }
    } catch {
      // Fallback to raw tile if canvas conversion fails
    }

    return { data: await blob.arrayBuffer() };
  });
}
