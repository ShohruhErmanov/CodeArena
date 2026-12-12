export type WebGLSupport =
  | { supported: true; version: 2; renderer: string | null }
  | { supported: false; reason: "no-dom" | "no-webgl2" | "error"; detail?: string };

/**
 * Probes for WebGL2 on a throwaway canvas, reads the GPU name when the browser
 * exposes it, then releases the context immediately (browsers cap live contexts).
 * three.js r163+ requires WebGL2, so WebGL1-only devices get the 2D experience.
 */
export function detectWebGL2(): WebGLSupport {
  if (typeof document === "undefined") return { supported: false, reason: "no-dom" };
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false });
    if (!gl) return { supported: false, reason: "no-webgl2" };

    const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL))
      : String(gl.getParameter(gl.RENDERER));

    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return { supported: true, version: 2, renderer: renderer || null };
  } catch (error) {
    return {
      supported: false,
      reason: "error",
      detail: error instanceof Error ? error.message : String(error),
    };
  }
}

/** Shortens ANGLE renderer strings for display: "ANGLE (AMD, AMD Radeon(TM) Graphics ...)" → "AMD Radeon(TM) Graphics". */
export function formatRendererName(renderer: string | null): string {
  if (!renderer) return "Unknown GPU";
  const angle = /^ANGLE \(([^,]+),\s*(.+?)(?:\s*\(0x[0-9a-f]+\))?\s+(?:Direct3D|OpenGL|Vulkan|Metal)/i.exec(renderer);
  if (angle?.[2]) return angle[2].trim();
  return renderer.length > 48 ? `${renderer.slice(0, 45)}…` : renderer;
}
