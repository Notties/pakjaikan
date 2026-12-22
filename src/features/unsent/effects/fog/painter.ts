import { HEAD, VERTEX } from "./shaders";

export interface Program {
  program: WebGLProgram;
  uniforms: Map<string, { place: WebGLUniformLocation; type: number }>;
}

export interface Target {
  texture: WebGLTexture;
  frame: WebGLFramebuffer;
  width: number;
  height: number;
}

export type Values = Record<
  string,
  number | WebGLTexture | readonly number[] | Float32Array
>;

export type Painter = NonNullable<ReturnType<typeof createPainter>>;

/** Averages over this many frames before deciding the device is too slow. */
const WATCH_FRAMES = 45;
const SLOW_FRAME = 0.023;
const LOWEST_QUALITY = 0.45;
/** Still this slow with the fewest pixels: writing would feel it. */
const HOPELESS_FRAME = 0.05;

/** Names that browsers give to drawing without a graphics card. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i;

/** Browsers do not always own up to it when asked for hardware only. */
function drawsInSoftware(gl: WebGL2RenderingContext) {
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name: unknown = gl.getParameter(
    info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER,
  );
  return SOFTWARE.test(String(name));
}

/**
 * The little WebGL the fog needs. Returns null where the browser would have to
 * draw without a graphics card, because a stuttering fog is worse than none.
 */
export function createPainter() {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    alpha: false,
    failIfMajorPerformanceCaveat: true,
  });
  if (
    !gl ||
    drawsInSoftware(gl) ||
    !(
      gl.getExtension("EXT_color_buffer_float") ||
      gl.getExtension("EXT_color_buffer_half_float")
    )
  )
    return null;

  // One triangle that covers the screen.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const createProgram = (fragment: string): Program => {
    const program = gl.createProgram();
    const sources = [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, HEAD + fragment],
    ] as const;
    for (const [type, source] of sources) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error("WebGL is unavailable");
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, "corner");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error("A fog shader did not compile");

    const uniforms: Program["uniforms"] = new Map();
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(program, i);
      const place = info && gl.getUniformLocation(program, info.name);
      if (info && place)
        uniforms.set(info.name.replace("[0]", ""), { place, type: info.type });
    }
    return { program, uniforms };
  };

  const createTexture = (wrap: number = gl.CLAMP_TO_EDGE) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    return texture;
  };

  const noise = createTexture(gl.REPEAT);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(
    gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE,
    Uint8Array.from({ length: 256 * 256 }, () => Math.random() * 256),
  );
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);

  const createTarget = (width: number, height: number, channels: 1 | 2): Target => {
    const [inner, format] =
      channels === 1 ? [gl.R16F, gl.RED] : [gl.RG16F, gl.RG];
    const texture = createTexture();
    gl.texImage2D(
      gl.TEXTURE_2D, 0, inner, width, height, 0, format, gl.HALF_FLOAT, null,
    );
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0,
    );
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { texture, frame, width, height };
  };

  let quality = 1;
  let slowness = 0;
  let frames = 0;

  return {
    canvas,
    createProgram,
    createTexture,
    createTarget,

    release(target: Target) {
      gl.deleteTexture(target.texture);
      gl.deleteFramebuffer(target.frame);
    },

    upload(texture: WebGLTexture, picture: HTMLCanvasElement | null) {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      if (picture)
        gl.texImage2D(
          gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture,
        );
      else
        gl.texImage2D(
          gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE,
          new Uint8Array(4),
        );
    },

    /** Draws to a target, or to the screen when there is none. */
    draw({ program, uniforms }: Program, values: Values, to?: Target) {
      gl.useProgram(program);
      let unit = 0;
      for (const [name, value] of Object.entries({ ...values, noise })) {
        const uniform = uniforms.get(name);
        if (!uniform) continue;
        const { place, type } = uniform;
        if (type === gl.SAMPLER_2D) {
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.bindTexture(gl.TEXTURE_2D, value as WebGLTexture);
          gl.uniform1i(place, unit++);
        } else if (type === gl.FLOAT) gl.uniform1f(place, value as number);
        else if (type === gl.FLOAT_VEC2) gl.uniform2fv(place, value as number[]);
        else gl.uniform4fv(place, value as number[]);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, to?.frame ?? null);
      gl.viewport(0, 0, to?.width ?? canvas.width, to?.height ?? canvas.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0);
    },

    /** Matches the canvas to its size on screen, within what the device can do. */
    fit(width: number, height: number, maxRatio: number) {
      const ratio = Math.min(window.devicePixelRatio || 1, maxRatio) * quality;
      const w = Math.max(2, Math.round(width * ratio));
      const h = Math.max(2, Math.round(height * ratio));
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
    },

    /**
     * A device that cannot keep up draws fewer pixels, not fewer frames.
     * Returns false when even that is not enough.
     */
    watch(dt: number) {
      slowness += dt;
      if (++frames < WATCH_FRAMES) return true;
      const average = slowness / frames;
      slowness = frames = 0;
      if (average < SLOW_FRAME) return true;
      if (quality <= LOWEST_QUALITY) return average < HOPELESS_FRAME;
      quality *= 0.78;
      return true;
    },
  };
}
