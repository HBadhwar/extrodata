/* Moves the artwork itself: light travels through each picture, drawn live, so there is no video file and no jump.
   Without WebGL the still image stays. Visitors who ask for less motion see the still until they press Play. */
const FX = { analytics: 0, engineering: 1, cloud: 2, agents: 2, ai: 3, strategy: 4, light: 5 };
const all = [];
document.querySelectorAll('[data-fx]').forEach((box) => {
  const img = box.querySelector('img'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: false });
  if (!img || !gl) return;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s); };
  const pr = gl.createProgram();
  sh(gl.VERTEX_SHADER, `#version 300 es
    out vec2 p; void main(){ p = vec2(gl_VertexID & 1, gl_VertexID >> 1); gl_Position = vec4(p * 2. - 1., 0., 1.); }`);
  sh(gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float; in vec2 p; out vec4 o; uniform sampler2D im; uniform vec2 crop, pos; uniform float t; uniform int fx;
    void main(){
      vec2 u = vec2(p.x, 1. - p.y);
      u.x = (u.x * crop.x + (1. - crop.x) * pos.x); u.y = u.y * crop.y + (1. - crop.y) * pos.y;
      if (fx == 0) u = (u - .5) * .93 + .5;
      float m = fx == 0 ? smoothstep(.02, .5, u.y) : 0.;
      float a = .020 * sin(u.x * 7. - u.y * 5. - t * .9) + .011 * sin(u.x * 13. + u.y * 9. + t * .7);
      float b = .009 * sin(u.y * 8. + u.x * 4. - t * .6);
      vec3 c = texture(im, u + vec2(b, a) * m).rgb;
      float l = smoothstep(.35, .9, c.g);
      float h = .5 + .5 * sin(u.x * 61. + 3. * sin(u.y * 47.)) * sin(u.y * 53. + 2. * sin(u.x * 39.));
      float tw = sin(t * 1.7 + h * 9.), s = 0.;
      vec2 q = (u - vec2(fx == 2 && pos.x > .55 ? .70 : .5, .5)) * vec2(1.78, 1.);
      if (fx == 1) s = pow(.5 + .5 * sin(u.x * 11. - t * 1.7 + u.y * 2.), 5.);                                  // light runs along the ribbon
      if (fx == 2) s = pow(.5 + .5 * sin(atan(q.y, q.x) + t * .8), 5.) + .6 * pow(.5 + .5 * sin(length(q) * 16. - t * 1.5), 8.); // sweep and pulse
      if (fx == 3) s = pow(.5 + .5 * sin(u.x * 9. + u.y * 6. - t * 1.3 + sin(u.y * 7.) * .8), 6.);               // signals cross the network
      if (fx == 4) s = pow(.5 + .5 * sin(u.y * 15. + t * 1.6), 6.);                                             // light climbs the layers
      if (fx == 5) { // light pictures: gentle sway, and sunlight passing over the coloured glass
        vec2 e = smoothstep(0., .12, p) * smoothstep(0., .12, 1. - p);
        vec2 d = vec2(sin(u.y * 5. + t * .7), sin(u.x * 6. - t * .8)) * .007 * e.x * e.y;
        c = texture(im, u + d).rgb;
        float sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
        float g = pow(.5 + .5 * sin(u.x * 5. + u.y * 3. - t * 1.2), 6.);
        o = vec4(c + g * smoothstep(.1, .45, sat) * .22, 1.); return;
      }
      float w = smoothstep(.22, .85, c.g) * smoothstep(.05, .25, c.g - c.r); // leaves white reflections alone
      o = vec4(fx == 0 ? c * (1. + l * .55 * tw) : c * (.9 + s * w * 1.15 + l * .25 * tw), 1.);
    }`);
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  const U = (n) => gl.getUniformLocation(pr, n), crop = U('crop'), time = U('t');
  gl.uniform1i(U('fx'), FX[(img.src.match(/art\/([a-z]+)/) || [])[1]] ?? 3);
  const btn = document.createElement('button');
  let t = 0, last = 0, seen = false, paused = calm, raf = 0;
  btn.type = 'button'; btn.className = 'wave-toggle'; cv.hidden = calm;
  const label = () => { btn.setAttribute('aria-label', paused ? 'Play moving images' : 'Pause moving images'); btn.innerHTML = paused ? '<svg viewBox="0 0 12 12" width="12" height="12"><path d="M2.5 1v10l8-5z" fill="currentColor"/></svg>' : '<svg viewBox="0 0 12 12" width="12" height="12"><path d="M2 1h3v10H2zM7 1h3v10H7z" fill="currentColor"/></svg>'; };
  label();
  const draw = () => { gl.uniform1f(time, t); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const size = () => {
    const w = box.clientWidth, h = box.clientHeight, d = Math.min(devicePixelRatio || 1, 2), r = (w / h) / (img.naturalWidth / img.naturalHeight);
    cv.width = w * d; cv.height = h * d; gl.viewport(0, 0, cv.width, cv.height); const op = getComputedStyle(img).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
    gl.uniform2f(crop, Math.min(1, r), Math.min(1, 1 / r)); gl.uniform2f(U('pos'), op[0], op[1] ?? 0.5); draw();
  };
  const tick = (now) => { raf = 0; if (!seen || paused) return; t += Math.min(now - last, 80) / 1000; last = now; draw(); raf = requestAnimationFrame(tick); };
  const go = () => { if (seen && !paused && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  all.push((p) => { paused = p; if (!p) cv.hidden = false; label(); go(); });
  btn.onclick = () => { const p = !paused; all.forEach((f) => f(p)); }; // one press covers every picture on the page
  const start = () => {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    box.append(cv, btn);
    new ResizeObserver(size).observe(box);
    new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; go(); }).observe(box);
  };
  img.complete && img.naturalWidth ? start() : img.addEventListener('load', start, { once: true });
});
