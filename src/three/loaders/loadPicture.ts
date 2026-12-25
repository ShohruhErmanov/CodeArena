import { ImageBitmapLoader, Texture, TextureLoader } from "three";

/**
 * A texture whose picture is already decoded. An <img> is decoded by the driver call that uploads it, in the middle of a
 * frame (about 40 ms for a room's baked light); an ImageBitmap is decoded in the background while it loads.
 */
export async function loadPicture(url: string, { flipY = true } = {}): Promise<Texture> {
  if (typeof createImageBitmap === "undefined") {
    const texture = await new TextureLoader().loadAsync(url);
    texture.flipY = flipY;
    return texture;
  }
  // WebGL cannot turn a bitmap over while uploading it, so it is decoded the right way up.
  const loader = new ImageBitmapLoader().setOptions({ imageOrientation: flipY ? "flipY" : "none", premultiplyAlpha: "none" });
  const texture = new Texture(await loader.loadAsync(url));
  texture.flipY = false;
  texture.needsUpdate = true;
  return texture;
}
