// The owner's pictures as icons (I-007 U-03, U-04): an upload is made small for the theme, and the logo is drawn into a
// square PNG for the shortcut. The engine and the tests never see a canvas: the app gets a painter from main.tsx, the tests
// pass a fake. Checked in the real built app by tests/system/icons.spec.ts (jsdom has no canvas).

/** An uploaded picture, made small enough to travel inside the theme. */
export interface SmallPicture {
  /** A PNG, at most 256 px a side (base64, no `data:` prefix). */
  pngBase64: string;
  /** True for a plain drawing (see `isDrawing`): it may take the button's colour. Anything else keeps its own. */
  drawing: boolean;
}

export interface IconPainter {
  /**
   * @param file a JPG, PNG or WebP of any size
   * @returns `undefined` when it cannot be opened
   */
  shrink(file: Blob): Promise<SmallPicture | undefined>;
  /**
   * Draws the shortcut's icon as a 256 px square PNG (base64), or `undefined` when the picture cannot be drawn.
   * See-through parts stay see-through unless a `background` is given.
   *
   * @param pictureUri the icon as a data URI
   * @param glyph the colour of a stencil icon
   * @param background the rounded square behind it, or `undefined` for none (the owner's own picture)
   * @param mode `'mask'`: one shape, painted in `glyph`; `'picture'`: its own colours. A photo (nothing see-through)
   * fills the whole rounded square.
   */
  toPng(
    pictureUri: string,
    glyph: string,
    background: string | undefined,
    mode: 'mask' | 'picture',
  ): Promise<string | undefined>;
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

const pixelsOf = (context: CanvasRenderingContext2D) =>
  context.getImageData(0, 0, context.canvas.width, context.canvas.height).data;

/** True when no pixel is see-through. */
function isOpaque(data: Uint8ClampedArray): boolean {
  for (let i = 3; i < data.length; i += 4) if ((data[i] ?? 255) < 250) return false;
  return true;
}

/** How far apart two channels (0–255) may be and still count as the same shade. */
const SAME = 40;

/**
 * True for one black, white or grey shape on a see-through background: a drawing that can take the button's colour without
 * losing anything. A picture with colours or shading of its own is not one, see-through parts or not (owner, 2026-12-13:
 * painting every cut-out in one colour left only its outline).
 *
 * @param data RGBA pixels, as a canvas gives them
 * @example
 * isDrawing(new Uint8ClampedArray([0, 0, 0, 0, 0, 0, 0, 255])); // true: a black dot beside an empty pixel
 */
export function isDrawing(data: Uint8ClampedArray): boolean {
  if (isOpaque(data)) return false;
  let [darkest, lightest] = [255, 0];
  for (let i = 0; i < data.length; i += 4) {
    const [r = 0, g = 0, b = 0, a = 0] = data.subarray(i, i + 4);
    // Faint edge pixels carry rounding noise in their colour.
    if (a < 128) continue;
    const [low, high] = [Math.min(r, g, b), Math.max(r, g, b)];
    if (high - low > SAME) return false;
    [darkest, lightest] = [Math.min(darkest, low), Math.max(lightest, high)];
  }
  return lightest - darkest <= SAME;
}

/**
 * The painter the app uses: a canvas. A photo fills a rounded square; a picture of the owner's own with see-through parts
 * takes the whole icon with nothing behind it; a pack's line drawing sits on the square at 70 %.
 */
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
        const pixels = pixelsOf(whole);
        if (!isOpaque(pixels)) return { pngBase64: base64Of(whole), drawing: isDrawing(pixels) };
        // A photo: its middle, square, as icons are.
        const cut = Math.min(image.width, image.height);
        const side = Math.min(SIDE, cut);
        const square = canvasOf(side, side);
        square.drawImage(image, (image.width - cut) / 2, (image.height - cut) / 2, cut, cut, 0, 0, side, side);
        return { pngBase64: base64Of(square), drawing: false };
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
        if (isOpaque(pixelsOf(probe))) {
          const fill = SIDE / Math.min(width, height);
          context.clip();
          context.drawImage(image, (SIDE - width * fill) / 2, (SIDE - height * fill) / 2, width * fill, height * fill);
          return base64Of(context);
        }
        if (background !== undefined) {
          context.fillStyle = background;
          context.fill();
        }
        const layer = canvasOf(SIDE, SIDE);
        const fit = (SIDE * (background === undefined ? 1 : 0.7)) / Math.max(width, height);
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
