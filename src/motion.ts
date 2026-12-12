export type Vertex = { ax: number; ay: number; bx: number; by: number; far: number; u: number }
export type Motion = (
  ctx: CanvasRenderingContext2D,
  texture: ImageData,
  rows: Vertex[],
  k: number,
  cx: number,
  cy: number,
  dz: number,
  mix: number,
) => boolean

// 在用户拖动和播放时使用同一纸模的齐次顶点。静止后恢复高分辨率逐像素渲染。
// 独立卡片也带上本函数，因此不要在运行时引用外部模块。
export function createMotion(): Motion | undefined {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl', {
      premultipliedAlpha: true,
      alpha: true,
      depth: false,
      antialias: true,
    })
    if (!gl) return
    const program = gl.createProgram()!
    function shader(type: number, source: string) {
      const s = gl!.createShader(type)!
      gl!.shaderSource(s, source)
      gl!.compileShader(s)
      gl!.attachShader(program, s)
      gl!.deleteShader(s)
    }
    shader(
      gl.VERTEX_SHADER,
      `
      attribute vec3 a;
      attribute vec4 b;
      attribute vec2 span;
      varying vec4 uv;
      varying vec2 bounds;
      void main(){
        gl_Position=vec4(a.xy*a.z,0.,a.z);
        uv=b;
        bounds=span;
      }`,
    )
    shader(
      gl.FRAGMENT_SHADER,
      `
      precision highp float;
      uniform sampler2D paper;
      uniform float amount;
      varying vec4 uv;
      varying vec2 bounds;
      void main(){
        vec3 color=texture2D(paper,vec2(clamp(uv.x,bounds.x,bounds.y),uv.y)).rgb;
        float v=1.-uv.z;
        float cube=v*v*v;
        float shade=1.-amount*((.08+.19*uv.w)*v+(.15*uv.w-.035)+.09*cube*cube);
        float edge=amount*max(0.,1.-v*(bounds.y-bounds.x)*460.)*(.176-.071*uv.w);
        gl_FragColor=vec4(color*shade+edge,1.);
      }`,
    )
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    const attr = (key: string, n: number, i: number) => {
      const index = gl.getAttribLocation(program, key)
      gl.enableVertexAttribArray(index)
      gl.vertexAttribPointer(index, n, gl.FLOAT, false, 36, i * 4)
    }
    attr('a', 3, 0)
    attr('b', 4, 3)
    attr('span', 2, 7)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    const amount = gl.getUniformLocation(program, 'amount')
    const maxSize = gl.getParameter(gl.MAX_TEXTURE_SIZE)
    let last: ImageData | undefined,
      failed = false
    canvas.addEventListener('webglcontextlost', () => {
      failed = true
    })
    return (ctx, texture, rows, k, cx, cy, dz, mix) => {
      if (failed || gl.isContextLost() || Math.max(texture.width, texture.height) > maxSize) return false
      const { width, height } = ctx.canvas
      if (width !== canvas.width || height !== canvas.height) {
        canvas.width = width
        canvas.height = height
        gl.viewport(0, 0, width, height)
      }
      if (last !== texture) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texture)
        if (gl.getError() !== gl.NO_ERROR) {
          failed = true
          return false
        }
        last = texture
      }
      const points: number[] = []
      const units = texture.width / rows[rows.length - 1].u
      for (let i = 0; i < rows.length - 1; i++) {
        const a = rows[i],
          b = rows[i + 1]
        const x0 = Math.round(units * a.u),
          x1 = Math.round(units * b.u)
        const add = (v: Vertex, bot: number, side: number) => {
          const x = cx + k * (bot ? v.bx : v.ax),
            y = cy + k * (bot ? v.by : v.ay)
          points.push(
            (2 * x) / width - 1,
            1 - (2 * y) / height,
            v.far + bot * dz,
            (side ? x1 : x0) / texture.width,
            bot,
            (side + i) % 2,
            i % 2,
            (x0 + 0.5) / texture.width,
            (x1 - 0.5) / texture.width,
          )
        }
        add(a, 0, 0)
        add(a, 1, 0)
        add(b, 0, 1)
        add(b, 0, 1)
        add(a, 1, 0)
        add(b, 1, 1)
      }
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform1f(amount, mix)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STREAM_DRAW)
      gl.drawArrays(gl.TRIANGLES, 0, points.length / 9)
      ctx.drawImage(canvas, 0, 0)
      return true
    }
  } catch {
    return
  }
}
