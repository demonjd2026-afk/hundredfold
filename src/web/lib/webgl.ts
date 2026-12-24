let supported: boolean | undefined;

/** Drivers that draw on the main processor. */
const SOFTWARE = /swiftshader|llvmpipe|software|basic render/i;

/**
 * True when a graphics chip can draw the 3D scene. Without one, the browser would draw it
 * on the main processor, which is slow and can crash the page, so flat coins are used instead.
 */
export function hasWebGL(): boolean {
  if (supported === undefined) {
    const context = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    const names = context?.getExtension('WEBGL_debug_renderer_info');
    const driver = String(names ? context?.getParameter(names.UNMASKED_RENDERER_WEBGL) : '');
    supported = context !== null && !SOFTWARE.test(driver);
    context?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  return supported;
}
