// Draws an icon into a square PNG for the shortcut (I-007 U-04). The engine and the tests never see a canvas: the app gets a
// painter from main.tsx, the tests pass a fake. Checked in a real browser by tests/e2e/icons.spec.ts (jsdom has no canvas).

/** Turns a picture into a 256 px square PNG (base64, no `data:` prefix), or `undefined` when it cannot be drawn. */
export interface IconPainter {
  /**
   * @param pictureUri the icon as a data URI (an SVG stencil is painted in `glyph`; a PNG or WebP is drawn as it is)
   * @param glyph the colour of a stencil icon
   * @param background the rounded square behind it
   */
  toPng(pictureUri: string, glyph: string, background: string): Promise<string | undefined>;
}

const SIDE = 256;

function loadImage(uri: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      resolve(image);
    };
    image.onerror = () => {
      reject(new Error('The picture could not be drawn.'));
    };
    image.src = uri;
  });
}

/** The painter the app uses: a canvas, with a rounded square behind and the icon filling 70 % of it. */
export function canvasIconPainter(): IconPainter {
  return {
    async toPng(pictureUri, glyph, background) {
      try {
        const image = await loadImage(pictureUri);
        const canvas = document.createElement('canvas');
        canvas.width = SIDE;
        canvas.height = SIDE;
        const context = canvas.getContext('2d');
        if (!context) return undefined;
        context.fillStyle = background;
        context.beginPath();
        context.roundRect(0, 0, SIDE, SIDE, SIDE * 0.22);
        context.fill();
        const size = SIDE * 0.7;
        // A stencil is one shape: paint the colour through it. (An uploaded colour picture is drawn as it is.)
        const layer = document.createElement('canvas');
        layer.width = SIDE;
        layer.height = SIDE;
        const layerContext = layer.getContext('2d');
        if (!layerContext) return undefined;
        const fit = Math.min(size / image.width || 1, size / image.height || 1) || 1;
        const [w, h] = [(image.width || size) * fit, (image.height || size) * fit];
        layerContext.drawImage(image, (SIDE - w) / 2, (SIDE - h) / 2, w, h);
        if (pictureUri.startsWith('data:image/svg+xml')) {
          layerContext.globalCompositeOperation = 'source-in';
          layerContext.fillStyle = glyph;
          layerContext.fillRect(0, 0, SIDE, SIDE);
        }
        context.drawImage(layer, 0, 0);
        const uri = canvas.toDataURL('image/png');
        return uri.slice(uri.indexOf(',') + 1);
      } catch {
        return undefined;
      }
    },
  };
}
