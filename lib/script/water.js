// 물 오브젝트 - WebGL 및 Canvas
export function initWater(flow, signal, listen) {
  const hero = document.getElementById("hero"),
    canvas = document.getElementById("fluid"),
    hint = document.getElementById("hint");
  const typeface =
    getComputedStyle(document.documentElement)
      .getPropertyValue("--folio-font")
      .trim() || '"Pretendard Variable", Pretendard, Arial, sans-serif';
  const heroFontReady = document.fonts?.load(
    '700 100px "Pretendard Variable"',
    "WEB PUBLISHER",
  );
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  if (matchMedia("(pointer: coarse)").matches)
    hint.textContent = "TOUCH & DRAG";
  let paused = reduce.matches,
    time = 0,
    last = 0,
    frame = 0,
    pointer = [0, 0],
    target = [0, 0];
  // Both renderers use the same time-varying polar profile. At the top this
  // evaluates to the original hero profile; below it the lobes evolve independently.
  const amplitudes = new Float32Array(4),
    phases = new Float32Array(4);
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(frame);
    hero.classList.remove("ready");
  });
  function profile() {
    const k = flow.morph,
      t = time,
      shift = (a, b) => a + (b - a) * k;
    amplitudes[0] = shift(0.045, 0.094 + 0.046 * Math.cos(0.79 * t + 0.5));
    amplitudes[1] = shift(0.13, 0.117 + 0.063 * Math.sin(1.03 * t - 0.7));
    amplitudes[2] = shift(0.064, 0.056 + 0.026 * Math.cos(0.82 * t + 2.7));
    amplitudes[3] = shift(0.032, 0.018 + 0.01 * Math.cos(0.67 * t));
    phases[0] =
      1.3 + k * (1.8 * Math.cos(0.84 * t) + 0.53 * Math.sin(1.73 * t));
    phases[1] =
      0.46 * t +
      0.4 +
      k * (1.4 * Math.sin(0.92 * t) + 0.6 * Math.sin(0.74 * t));
    phases[2] = 1.7 - 0.37 * t + 1.53 * k * Math.cos(1.1 * t);
    phases[3] = 0.24 * t + 1.43 * k * Math.sin(1.22 * t);
  }
  function software() {
    const out = canvas.getContext("2d");
    if (!out) {
      hint.hidden = true;
      return;
    }
    const base = document.createElement("canvas"),
      b = base.getContext("2d", { willReadFrequently: true });
    const patch = document.createElement("canvas"),
      pc = patch.getContext("2d");
    let w,
      h,
      unit,
      W,
      H,
      source,
      im,
      side,
      scale,
      originX,
      originY,
      prev = 0;
    const clamp = (v, a = 0, z = 1) => Math.max(a, Math.min(z, v)),
      mix = (a, b, t) => a + (b - a) * t,
      ss = (a, b, x) => {
        let t = clamp((x - a) / (b - a));
        return t * t * (3 - 2 * t);
      };
    const exp = Math.exp,
      sin = Math.sin,
      cos = Math.cos,
      sqrt = Math.sqrt,
      atan2 = Math.atan2;
    const lows = [0.25, 0.33, 0.37],
      highs = [0.97, 0.98, 0.98],
      absorption = [0.79, 0.92, 0.96];
    let baseOnly, basePixels, hiRes;
    const drawBase = () => {
      w = canvas.width = Math.round(
        hero.clientWidth * Math.min(devicePixelRatio, 1.5),
      );
      h = canvas.height = Math.round(
        hero.clientHeight * Math.min(devicePixelRatio, 1.5),
      );
      unit = Math.min(w, h);
      W = base.width = w;
      H = base.height = h;
      let g = b.createRadialGradient(
        w * 0.49,
        h * 0.42,
        0,
        w * 0.5,
        h * 0.48,
        Math.max(w, h) * 0.68,
      );
      g.addColorStop(0, "#fcfdfc");
      g.addColorStop(0.55, "#f4f6f5");
      g.addColorStop(1, "#e8edee");
      b.fillStyle = g;
      b.fillRect(0, 0, w, h);
      baseOnly = document.createElement("canvas");
      baseOnly.width = w;
      baseOnly.height = h;
      baseOnly.getContext("2d").drawImage(base, 0, 0);
      basePixels = b.getImageData(0, 0, w, h).data;
      b.fillStyle = "#172129";
      b.textAlign = "center";
      b.textBaseline = "alphabetic";
      const lines = w / h < 0.86 ? ["WEB", "PUBLISHER"] : ["WEB PUBLISHER"];
      b.font = "700 100px " + typeface;
      const f = Math.min(
        ((w * 0.915) / b.measureText(lines.at(-1)).width) * 100,
        h * (lines.length === 1 ? 0.23 : 0.2),
      );
      b.font = "700 " + f + "px " + typeface;
      let m = b.measureText("WEB PUBLISHER"),
        y =
          h * 0.5 +
          ((m.actualBoundingBoxAscent || f * 0.72) -
            (m.actualBoundingBoxDescent || 0)) /
            2;
      lines.forEach((line, i) =>
        b.fillText(line, w * 0.5, y + (i - (lines.length - 1) / 2) * f * 0.86),
      );
      source = b.getImageData(0, 0, w, h).data;
      side =
        patch.width =
        patch.height =
          Math.min(520, Math.max(240, Math.round(unit * 0.7)));
      hiRes = side;
      scale = unit / side;
      im = pc.createImageData(side, side);
      draw();
    };
    function draw() {
      const { x: X, y: Y, scale: S, text: T, night: D, morph: K } = flow;
      profile();
      const [b2, b3, b5, b7] = amplitudes,
        [p2, p3, p5, p7] = phases;
      const mx = pointer[0] * (1 - K),
        my = pointer[1] * (1 - K);
      if (T === 1) out.drawImage(base, 0, 0);
      else {
        out.drawImage(baseOnly, 0, 0);
        if (T > 0) {
          out.globalAlpha = T;
          out.drawImage(base, 0, 0);
          out.globalAlpha = 1;
        }
      }
      if (D) {
        out.fillStyle = "rgba(10,12,16," + D + ")";
        out.fillRect(0, 0, w, h);
      }
      if (S < 0.005) return;
      unit = Math.min(w, h) * S;
      const size =
        D > 0.56
          ? Math.min(hiRes, 490)
          : flow.mist > 0.68
            ? 140
            : S < 0.55
              ? Math.min(hiRes, 238)
              : S < 0.96 || T < 1
                ? Math.min(hiRes, 360)
                : hiRes;
      if (size !== side) {
        side = patch.width = patch.height = size;
        im = pc.createImageData(side, side);
      }
      let data = im.data,
        cx = w * X + (0.012 * (1 - K) + mx * 0.033) * unit,
        cy = h * Y - (0.025 * (1 - K) + my * 0.033) * unit;
      const span = 1 + 0.17 * K;
      originX = cx - unit * span * 0.5;
      originY = cy - unit * span * 0.5;
      let rot = 0.19 + 0.12 * mx,
        c = cos(rot),
        s = sin(rot);
      const ax = 1.19 - 0.098 * K + 0.075 * D,
        ay = 0.94 + 0.085 * K - 0.06 * D;
      for (let j = 0; j < side; j++) {
        let y = (0.5 - (j + 0.5) / side) * span;
        for (let i = 0; i < side; i++) {
          let k = (j * side + i) * 4,
            x = ((i + 0.5) / side - 0.5) * span;
          let qx = (c * x + s * y) / ax,
            qy = (-s * x + c * y) / ay;
          const a = atan2(qy, qx),
            R =
              0.345 *
              (1 +
                b2 * cos(2 * a + p2) +
                b3 * sin(3 * a + p3) +
                b5 * cos(5 * a + p5) +
                b7 * sin(7 * a + p7) +
                0.12 * (cos(a) * mx + sin(a) * my));
          let len = sqrt(qx * qx + qy * qy),
            r = len / R;
          if (r >= 1.005) {
            data[k + 3] = 0;
            continue;
          }
          const dh =
            0.345 *
            (-2 * b2 * sin(2 * a + p2) +
              3 * b3 * cos(3 * a + p3) -
              5 * b5 * sin(5 * a + p5) +
              7 * b7 * cos(7 * a + p7) +
              0.12 * (-sin(a) * mx + cos(a) * my));
          let L = Math.max(len, 0.0001),
            drx = qx / (L * R) + (len * dh * qy) / (R * R * L * L),
            dry = qy / (L * R) - (len * dh * qx) / (R * R * L * L);
          let dx = (drx * c) / ax - (dry * s) / ay,
            dy = (drx * s) / ax + (dry * c) / ay;
          let root = sqrt(Math.max(0.0001, 1 - r * r)),
            a1 = x * 18 + y * 10 + time * 0.8,
            a2 = y * 16 - x * 4 - time * 0.54,
            a3 = x * 29 - y * 18 + sin(y * 12) * 1.8 + time * 0.62;
          let zf =
            0.216 +
            0.023 * sin(a1) * sin(a2) +
            0.015 * cos(a3) +
            0.035 * sin(x * 9 + y * 5 + 1) +
            0.022 * cos(y * 13 - x * 7);
          let z = root * zf,
            gx =
              (-r / root) * zf * dx +
              root *
                (0.023 * (18 * cos(a1) * sin(a2) - 4 * sin(a1) * cos(a2)) -
                  0.435 * sin(a3) +
                  0.315 * cos(x * 9 + y * 5 + 1) +
                  0.154 * sin(y * 13 - x * 7));
          let gy =
            (-r / root) * zf * dy +
            root *
              (0.023 * (10 * cos(a1) * sin(a2) + 16 * sin(a1) * cos(a2)) -
                0.015 * (-18 + 21.6 * cos(y * 12)) * sin(a3) +
                0.175 * cos(x * 9 + y * 5 + 1) -
                0.286 * sin(y * 13 - x * 7));
          let N = 1 / sqrt(1 + gx * gx + gy * gy),
            nx = -gx * N,
            ny = -gy * N,
            nz = N;
          let f =
              nz / 1.333 -
              sqrt(Math.max(0, 1 - (1 - nz * nz) / (1.333 * 1.333))),
            rx = f * nx,
            ry = f * ny,
            rz = -1 / 1.333 + f * nz;
          let bend = (0.12 + 0.83 * z) / Math.max(0.35, -rz),
            ox =
              rx * bend -
              gx * 0.012 * root +
              0.007 * sin(y * 27 + x * 11 + time) * (0.3 + r) * z * 4,
            oy =
              ry * bend -
              gy * 0.012 * root +
              0.007 * cos(x * 25 - y * 12 - time) * (0.3 + r) * z * 4;
          let sx = Math.max(
              0,
              Math.min(w - 1, Math.round(cx + (x + ox) * unit)),
            ),
            sy = Math.max(0, Math.min(h - 1, Math.round(cy - (y + oy) * unit))),
            idx = (sy * w + sx) * 4;
          let ex = 2 * nz * nx,
            ey = 2 * nz * ny,
            ez = 2 * nz * nz - 1;
          let env = ss(-0.85, 0.66, ey),
            soft =
              exp(-Math.pow((ex + 0.46 + 0.12 * ey) * 4.4, 2)) *
              ss(-0.42, 0.23, ey),
            ed =
              exp(-Math.pow((ex - 0.71 + 0.12 * ey) * 13, 2)) *
              ss(-0.9, -0.1, ey),
            dark = exp(-Math.pow((ey + 0.52 + 0.24 * ex) * 7.5, 2)) * 0.47;
          let fr = clamp(
              0.0204 +
                0.9796 * Math.pow(1 - nz, 5) +
                0.068 +
                0.1 * ss(0.82, 1, r),
            ),
            bounce =
              exp(-Math.pow((r - 0.945) * 32, 2)) *
              (0.35 + 0.65 * Math.abs(sin(a * 2.2 + 0.7))) *
              0.27;
          let hi =
            Math.pow(Math.max(0, ex * -0.42 + ey * 0.69 + ez * 0.59), 32) *
              0.38 +
            Math.pow(Math.max(0, ex * 0.68 - ey * 0.45 + ez * 0.56), 58) * 0.25;
          let edge = exp(-Math.pow((r - 0.98) * 120, 2)),
            light =
              0.5 +
              (0.5 * (-0.56 * x + 0.85 * y)) /
                Math.max(0.0001, sqrt(x * x + y * y)),
            absorb = clamp(z * 2.7 + 0.07, 0, 0.65);
          // In the dark room only thin strips of the environment reflect strongly.
          let silver = 0;
          if (D > 0) {
            const glint =
              ex * 0.48 + ey * 0.82 + 0.17 * sin(4 * a + time * 0.36);
            const band =
              0.075 +
              0.925 * Math.pow(0.5 + 0.5 * cos(5 * a + ex * 2.2 + ey * 1.2), 3);
            const thread =
              exp(-Math.pow((r - 0.985) * 126, 2)) * (0.2 + 0.69 * band);
            const seam = exp(
              -Math.pow(
                (r - 0.93 - 0.031 * sin(5 * a + ey * 1.7 + time * 0.28)) * 76,
                2,
              ),
            );
            const shine =
              exp(-Math.pow((glint - 0.47) * 13, 2)) +
              0.66 * exp(-Math.pow((glint + 0.59) * 19, 2));
            silver =
              thread +
              seam * (0.024 + 0.54 * band) +
              shine *
                (0.036 + 0.82 * ss(0.65, 0.995, r)) *
                (0.19 + 0.81 * band) +
              0.092 * ss(0.72, 1, r) * band +
              hi * hi * 1.38 +
              0.018 * (1 - nz);
          }
          for (let ch = 0; ch < 3; ch++) {
            let low = lows[ch],
              high = highs[ch],
              t =
                mix(
                  mix(basePixels[idx + ch], source[idx + ch], T) / 255,
                  [0.08235, 0.12941, 0.16078][ch],
                  D,
                ) * mix(1, absorption[ch], absorb);
            let refl =
              mix(mix(mix(low, high, env), 1, soft * 0.92), 1, ed * 0.9) *
              (1 - dark);
            let v = mix(t, refl, fr);
            v = mix(v, mix(low, high, env), bounce) + hi;
            v = mix(v, low, edge * (1 - light) * 0.55);
            v = mix(v, 1, edge * light * 0.76);
            if (D > 0)
              v = mix(
                v,
                [0.044, 0.059, 0.079][ch] + silver * [0.91, 0.965, 1][ch],
                D,
              );
            data[k + ch] = Math.round(clamp(v) * 255);
          }
          data[k + 3] = Math.round((1 - ss(0.995, 1.005, r)) * 255);
        }
      }
      pc.putImageData(im, 0, 0);
      out.drawImage(patch, originX, originY, span * unit, span * unit);
    }
    function move(e) {
      if (flow.text < 0.02) return;
      let r = hero.getBoundingClientRect();
      target = [
        clamp((2 * (e.clientX - r.left)) / r.width - 1, -1, 1),
        clamp(1 - (2 * (e.clientY - r.top)) / r.height, -1, 1),
      ];
    }
    listen(window, "pointermove", move, { passive: true });
    listen(window, "pointerdown", move, { passive: true });
    listen(window, "pointerleave", () => (target = [0, 0]));
    listen(window, "pointerup", (e) => {
      if (e.pointerType !== "mouse") target = [0, 0];
    });
    listen(reduce, "change", (e) => {
      paused = e.matches;
    });
    listen(window, "resize", drawBase, { passive: true });
    drawBase();
    heroFontReady
      ?.then(() => {
        if (!signal.aborted) drawBase();
      })
      .catch(() => {});
    hero.classList.add("ready");
    let rev = -1;
    function tick(now) {
      if (flow.skip) {
        prev = now;
        frame = requestAnimationFrame(tick);
        return;
      }
      if (!paused && now - prev > 45) {
        let dt = prev ? Math.min(0.22, (now - prev) / 1000) : 0.04;
        prev = now;
        time += dt * 0.7;
        let f = 1 - Math.exp(-dt * 4.5);
        pointer[0] += (target[0] - pointer[0]) * f;
        pointer[1] += (target[1] - pointer[1]) * f;
        draw();
        rev = flow.rev;
      } else if (rev !== flow.rev) {
        draw();
        rev = flow.rev;
      }
      if (paused) prev = now;
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    powerPreference: "high-performance",
    preserveDrawingBuffer: false,
  });
  if (!gl) {
    software();
    return;
  }
  const vert = `attribute vec2 a_position;varying vec2 v_uv;void main(){v_uv=a_position*.5+.5;gl_Position=vec4(a_position,0.,1.);}`;
  const frag = `
precision highp float;
varying vec2 v_uv;
uniform vec2 u_resolution;
uniform vec2 u_pointer;
uniform float u_time;uniform vec4 amps;uniform vec4 phase;uniform float morph;
uniform sampler2D u_scene;uniform sampler2D u_bg;uniform vec4 pose;uniform float night;

float radiusAt(float a) {
  vec4 u=vec4(2.,3.,5.,7.)*a+phase;
  return .345*(1.+dot(amps,vec4(cos(u.x),sin(u.y),cos(u.z),sin(u.w)))+.12*dot(vec2(cos(a),sin(a)),u_pointer));
}
float body(vec2 q) {
  float c=cos(.19 + .12*u_pointer.x), s=sin(.19 + .12*u_pointer.x);
  q=mat2(c,-s,s,c)*q;
  q/=vec2(1.19-.098*morph+.075*night,.94+.085*morph-.06*night);
  float a=atan(q.y,q.x);
  float r=radiusAt(a);
  return length(q)/r;
}
float heightField(vec2 p) {
  float r=body(p);
  float h=sqrt(max(0.0001,1.-r*r));
  float folds=.023*sin(p.x*18.+p.y*10.+u_time*.8)*sin(p.y*16.-p.x*4.-u_time*.54)
    + .015*cos(p.x*29.-p.y*18.+sin(p.y*12.)*1.8+u_time*.62);
  float bulge=.035*sin(p.x*9.+p.y*5.+1.)+.022*cos(p.y*13.-p.x*7.);
  return h*(.216+folds+bulge);
}
vec3 scene(vec2 uv) {return mix(mix(texture2D(u_bg,uv).rgb,texture2D(u_scene,uv).rgb,pose.w),vec3(10.,12.,16.)/255.,night);}
vec3 environment(vec3 r) {
  // Broad sky and tall rectangular studio lights reflected in the moving surface.
  vec3 col=mix(vec3(.25,.33,.37),vec3(.97,.98,.98),smoothstep(-.85,.66,r.y));
  float softbox=exp(-pow(abs((r.x+.46+.12*r.y)*4.4),2.))*smoothstep(-.42,.23,r.y);
  float edgeLight=exp(-pow(abs((r.x-.71+.12*r.y)*13.),2.))*smoothstep(-.9,-.1,r.y);
  float dark=exp(-pow(abs((r.y+.52+.24*r.x)*7.5),2.))*.47;
  col=mix(col,vec3(.98,1.,1.),softbox*.92);
  col=mix(col,vec3(.99,1.,1.),edgeLight*.9);
  col*=1.-dark;
  return col;
}
void main() {
  vec2 uv=v_uv;
  float unit=min(u_resolution.x,u_resolution.y);
  vec2 px=u_resolution/unit;
  vec2 p=(uv-pose.xy)*px/max(.0001,pose.z);
  vec2 center=vec2(.012,.025)*(1.-morph)+u_pointer*.033;
  vec2 q=p-center;
  float rr=body(q);
  vec3 bg=scene(uv);
  // Soft surface shadow is local to the sculpture.
  float shadow=exp(-pow(length((q+vec2(.0,.035))/vec2(.46,.38)),4.))*0.045;
  bg*=1.-shadow;
  if(rr>1.015){gl_FragColor=vec4(bg,1.);return;}
  float delta=.00155;
  float z=heightField(q);
  vec2 grad=vec2(heightField(q+vec2(delta,0.))-heightField(q-vec2(delta,0.)),
                 heightField(q+vec2(0.,delta))-heightField(q-vec2(0.,delta)))/(2.*delta);
  vec3 n=normalize(vec3(-grad,1.));
  vec3 v=vec3(0.,0.,-1.);
  vec3 refr=refract(v,n,1./1.333);
  vec2 bend=refr.xy/max(.35,-refr.z);
  // Light travels through the front and back of the water, distorting the real text texture.
  vec2 lens=bend*(.12+.83*z)-grad*.012*sqrt(max(0.,1.-rr*rr));
  vec2 ripple=.007*vec2(sin(q.y*27.+q.x*11.+u_time),cos(q.x*25.-q.y*12.-u_time));
  vec2 refrUV=uv+pose.z*(lens+ripple*(.3+rr)*z*4.)/px;
  vec3 transmitted=scene(refrUV);
  // Very slight blue absorption; no chromatic rainbow.
  transmitted*=mix(vec3(1.),vec3(.79,.92,.96),clamp(z*2.7+.07,0.,.65));
  float facing=max(n.z,0.);
  float fresnel=.0204+.9796*pow(1.-facing,5.);
  vec3 reflectDir=reflect(v,n);
  vec3 reflected=environment(reflectDir);
  float rim=smoothstep(.82,1.,rr);
  float innerBounce=exp(-pow(abs((rr-.945)*32.),2.))*(.35+.65*abs(sin(atan(q.y,q.x)*2.2+.7)));
  // Internal reflection follows the irregular boundary, not a decorative outline.
  vec3 bounce=environment(vec3(-n.x,n.y,-n.z));
  vec3 color=mix(transmitted,reflected,clamp(fresnel+.068+.10*rim,0.,.97));
  color=mix(color,bounce,innerBounce*.27);
  float lobe=pow(max(dot(reflectDir,normalize(vec3(-.42,.69,.59))),0.),32.);
  float strip=pow(max(dot(reflectDir,normalize(vec3(.68,-.45,.56))),0.),58.);
  color+=vec3(.97,.99,1.)*(lobe*.38+strip*.25);
  // Tight bright meniscus on the lit side and a cool dark edge on the opposite side.
  float edge=exp(-pow(abs((rr-.98)*120.),2.));
  float lightSide=.5+.5*dot(normalize(q+vec2(.00001)),normalize(vec2(-.56,.85)));
  color=mix(color,vec3(.25,.33,.37),edge*(1.-lightSide)*.55);
  color=mix(color,vec3(1.),edge*lightSide*.76);
  if(night>0.){
    float angle=atan(q.y*1.15,q.x)-.19;
    float glint=dot(reflectDir.xy,vec2(.48,.82))+.17*sin(4.*angle+u_time*.36);
    float band=.075+.925*pow(.5+.5*cos(5.*angle+reflectDir.x*2.2+reflectDir.y*1.2),3.);
    float thread=exp(-pow(abs((rr-.985)*126.),2.))*(.20+.69*band);
    float seam=exp(-pow(abs((rr-.93-.031*sin(5.*angle+reflectDir.y*1.7+u_time*.28))*76.),2.));
    float shine=exp(-pow(abs((glint-.47)*13.),2.))+.66*exp(-pow(abs((glint+.59)*19.),2.));
    float silver=thread+seam*(.024+.54*band)+shine*(.036+.82*smoothstep(.65,.995,rr))*(.19+.81*band)
      +.092*smoothstep(.72,1.,rr)*band+pow(lobe*.38+strip*.25,2.)*1.38+.018*(1.-n.z);
    color=mix(color,vec3(.044,.059,.079)+silver*vec3(.91,.965,1.),night);
  }
  float cover=1.-smoothstep(.995,1.005,rr);
  gl_FragColor=vec4(mix(bg,clamp(color,0.,1.),cover),1.);
}`;
  function compile(type, source) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(s));
    signal.addEventListener("abort", () => gl.deleteShader(s));
    return s;
  }
  try {
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vert));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, frag));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const pos = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
    const size = gl.getUniformLocation(program, "u_resolution"),
      mouse = gl.getUniformLocation(program, "u_pointer"),
      tm = gl.getUniformLocation(program, "u_time");
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.uniform1i(gl.getUniformLocation(program, "u_scene"), 0);
    const pose = gl.getUniformLocation(program, "pose"),
      night = gl.getUniformLocation(program, "night");
    const bgTex = gl.createTexture();
    signal.addEventListener("abort", () => {
      gl.deleteTexture(bgTex);
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.useProgram(null);
      gl.deleteProgram(program);
    });
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, bgTex);
    for (const k of [gl.TEXTURE_MAG_FILTER, gl.TEXTURE_MIN_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.uniform1i(gl.getUniformLocation(program, "u_bg"), 1);
    const scene = document.createElement("canvas"),
      ctx = scene.getContext("2d");
    function makeScene() {
      const w = (scene.width = canvas.width),
        h = (scene.height = canvas.height);
      const grd = ctx.createRadialGradient(
        w * 0.49,
        h * 0.42,
        0,
        w * 0.5,
        h * 0.48,
        Math.max(w, h) * 0.68,
      );
      grd.addColorStop(0, "#fcfdfc");
      grd.addColorStop(0.55, "#f4f6f5");
      grd.addColorStop(1, "#e8edee");
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, w, h);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, bgTex);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        scene,
      );
      gl.activeTexture(gl.TEXTURE0);
      ctx.fillStyle = "#172129";
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      const lines = w / h < 0.86 ? ["WEB", "PUBLISHER"] : ["WEB PUBLISHER"];
      const longest = lines.reduce((a, b) => (a.length > b.length ? a : b));
      ctx.font = "700 100px " + typeface;
      const width = ctx.measureText(longest).width;
      const fontSize = Math.min(
        ((w * 0.915) / width) * 100,
        h * (lines.length === 1 ? 0.23 : 0.2),
      );
      ctx.font = "700 " + fontSize + "px " + typeface;
      const met = ctx.measureText("WEB PUBLISHER"),
        up = met.actualBoundingBoxAscent || fontSize * 0.72,
        down = met.actualBoundingBoxDescent || fontSize * 0.02;
      const spacing = fontSize * 0.86,
        baseline = h * 0.5 + (up - down) / 2;
      lines.forEach((line, i) =>
        ctx.fillText(
          line,
          w * 0.5,
          baseline + (i - (lines.length - 1) / 2) * spacing,
        ),
      );
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        scene,
      );
    }
    function resize() {
      const w = hero.clientWidth,
        h = hero.clientHeight;
      const dpr = Math.min(
        devicePixelRatio || 1,
        1.8,
        Math.sqrt(2500000 / (w * h)),
      );
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, canvas.width, canvas.height);
      makeScene();
      draw();
    }
    const ampLoc = gl.getUniformLocation(program, "amps"),
      phaseLoc = gl.getUniformLocation(program, "phase"),
      morphLoc = gl.getUniformLocation(program, "morph");
    let painted = -1;
    function draw() {
      painted = flow.rev;
      gl.uniform4f(pose, flow.x, 1 - flow.y, flow.scale, flow.text);
      gl.uniform1f(night, flow.night);
      profile();
      gl.uniform4fv(ampLoc, amplitudes);
      gl.uniform4fv(phaseLoc, phases);
      gl.uniform1f(morphLoc, flow.morph);
      gl.uniform2f(
        mouse,
        pointer[0] * (1 - flow.morph),
        pointer[1] * (1 - flow.morph),
      );
      gl.uniform1f(tm, time);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    function tick(now) {
      if (flow.skip) {
        last = now;
        frame = requestAnimationFrame(tick);
        return;
      }
      if (!paused) {
        const dt = last ? Math.min((now - last) / 1000, 0.12) : 0;
        time += dt * 0.7;
        const s = 1 - Math.exp(-dt * 4.5);
        pointer[0] += (target[0] - pointer[0]) * s;
        pointer[1] += (target[1] - pointer[1]) * s;
        draw();
      } else if (painted !== flow.rev) draw();
      last = now;
      frame = requestAnimationFrame(tick);
    }
    function move(e) {
      if (flow.text < 0.02) return;
      const r = hero.getBoundingClientRect();
      target = [
        Math.max(-1, Math.min(1, (2 * (e.clientX - r.left)) / r.width - 1)),
        Math.max(-1, Math.min(1, 1 - (2 * (e.clientY - r.top)) / r.height)),
      ];
    }
    listen(window, "pointermove", move, { passive: true });
    listen(window, "pointerdown", move, { passive: true });
    listen(window, "pointerleave", () => (target = [0, 0]));
    listen(window, "pointerup", (e) => {
      if (e.pointerType !== "mouse") target = [0, 0];
    });

    listen(reduce, "change", (e) => {
      paused = e.matches;
    });
    listen(window, "resize", resize, { passive: true });
    listen(canvas, "webglcontextlost", (e) => {
      e.preventDefault();
      cancelAnimationFrame(frame);
      hero.classList.remove("ready");
      hint.hidden = true;
    });
    listen(canvas, "webglcontextrestored", () => location.reload());
    resize();
    heroFontReady
      ?.then(() => {
        if (!signal.aborted) resize();
      })
      .catch(() => {});
    hero.classList.add("ready");
    frame = requestAnimationFrame(tick);
  } catch (err) {
    console.error("Liquid renderer:", err);
    hint.hidden = true;
  }
}
