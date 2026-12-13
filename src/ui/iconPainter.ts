// The owner's pictures as icons (I-007 U-03, U-04): an upload is made small for the theme, and the logo is drawn into a
// square PNG for the shortcut. The engine and the tests never see a canvas: the app gets a painter from main.tsx, the tests
// pass a fake. Checked in the real built app by tests/system/icons.spec.ts (jsdom has no canvas).

/** An uploaded picture, made small enough to travel inside the theme. */
export interface SmallPicture {
  /** A PNG, at most 256 px a side (base64, no `data:` prefix). */
  pngBase64: string;
  /** True when nothing in it is see-through: a photo, which only makes sense in its own colours. */
  photo: boolean;
}

export interface IconPainter {
  /**
   * @param file a JPG, PNG or WebP of any size
   * @returns `undefined` when it cannot be opened
   */
  shrink(file: Blob): Promise<SmallPicture | undefined>;
  /**
   * Draws the shortcut's icon as a 256 px square PNG (base64), or `undefined` when the picture cannot be drawn.
   *
   * @param pictureUri the icon as a data URI
   * @param glyph the colour of a stencil icon
   * @param background the rounded square behind it
   * @param mode `'mask'`: one shape, painted in `glyph`; `'picture'`: its own colours. A photo fills the whole square.
   */
  toPng(pictureUri: string, glyph: string, background: string, mode: 'mask' | 'picture'): Promise<string | undefined>;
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

function canvasOf(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This window cannot draw.');
  return context;
}

const base64Of = (context: CanvasRenderingContext2D) => {
  const uri = context.canvas.toDataURL('image/png');
  return uri.slice(uri.indexOf(',') + 1);
};

/** True when no pixel is see-through. */
function isOpaque(context: CanvasRenderingContext2D): boolean {
  const { data } = context.getImageData(0, 0, context.canvas.width, context.canvas.height);
  for (let i = 3; i < data.length; i += 4) if ((data[i] ?? 255) < 250) return false;
  return true;
}

/** The painter the app uses: a canvas, with a rounded square behind. A photo fills it; a shape or logo takes 70 %. */
export function canvasIconPainter(): IconPainter {
  return {
    async shrink(file) {
      try {
        // Reads the camera's "which way up" note too, so a phone photo does not lie on its side.
        const image = await createImageBitmap(file);
        const scale = Math.min(1, SIDE / Math.max(image.width, image.height));
        const size = (length: number) => Math.max(1, Math.round(length * scale));
        const whole = canvasOf(size(image.width), size(image.height));
        whole.drawImage(image, 0, 0, whole.canvas.width, whole.canvas.height);
        if (!isOpaque(whole)) return { pngBase64: base64Of(whole), photo: false };
        // A photo: its middle, square, as icons are.
        const cut = Math.min(image.width, image.height);
        const side = Math.min(SIDE, cut);
        const square = canvasOf(side, side);
        square.drawImage(image, (image.width - cut) / 2, (image.height - cut) / 2, cut, cut, 0, 0, side, side);
        return { pngBase64: base64Of(square), photo: true };
      } catch {
        return undefined;
      }
    },

    async toPng(pictureUri, glyph, background, mode) {
      try {
        const image = await loadImage(pictureUri);
        const [width, height] = [image.width || SIDE, image.height || SIDE];
        const context = canvasOf(SIDE, SIDE);
        context.beginPath();
        context.roundRect(0, 0, SIDE, SIDE, SIDE * 0.22);
        const probe = canvasOf(width, height);
        probe.drawImage(image, 0, 0, width, height);
        if (isOpaque(probe)) {
          const fill = SIDE / Math.min(width, height);
          context.clip();
          context.drawImage(image, (SIDE - width * fill) / 2, (SIDE - height * fill) / 2, width * fill, height * fill);
          return base64Of(context);
        }
        context.fillStyle = background;
        context.fill();
        const layer = canvasOf(SIDE, SIDE);
        const fit = (SIDE * 0.7) / Math.max(width, height);
        layer.drawImage(image, (SIDE - width * fit) / 2, (SIDE - height * fit) / 2, width * fit, height * fit);
        if (mode === 'mask') {
          layer.globalCompositeOperation = 'source-in';
          layer.fillStyle = glyph;
          layer.fillRect(0, 0, SIDE, SIDE);
        }
        context.drawImage(layer.canvas, 0, 0);
        return base64Of(context);
      } catch {
        return undefined;
      }
    },
  };
}
