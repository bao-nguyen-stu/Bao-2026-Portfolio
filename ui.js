/**
 * ui.js — Liquid Glass Visual & Motion Engine
 * Usage:
 *   Add the matching class names to your elements:
 *     .PillBtn      — pill-shaped liquid glass button
 *     .RoundBtn     — circle button (e.g. hamburger menu / morph circle)
 *     .RoundedBtn   — rounded-corner liquid glass button
 *     .CardDrag     — draggable liquid glass card
 *     .CardNormal   — non-draggable liquid glass card
 *     .CardImg      — image card with wave-masked hover animation
 *     .CardImgTxt   — image card with text overlay & hover reveal
 *     .ToggleVert   — vertical liquid glass toggle switch
 *     .NavBar       — liquid glass navigation bar
 *     .HeadingOne   — heading with wave reveal & convex lens hover
 *     .BodyText     — body text with convex lens hover
 *     .Subtitle     — subtitle with wave reveal & convex lens hover
 *     .HamBtn       — hamburger button (.HamBtnOff / .HamBtnOn state classes)
 *
 * Dependencies (loaded via CDN or bundler):
 *   React 18+, ReactDOM 18+, Framer Motion (window.Motion)
 * 
 * 
 * Liquid Glass UI components adapted from UI Layouts (n.d.),
 * "Liquid Glass", https://www.ui-layouts.com/components/liquid-glass
 * Built with the assistance of Gemini (Google AI)
 *
 */

(function (global) {
  const { useEffect, useId, useRef, useState } = React;
  const { motion, useMotionValue, useReducedMotion } = global.Motion;

  // =========================================================================
  // 1. Core Constants & Optical Helpers
  // =========================================================================
  const strength = {
    none: 0,
    xs: 0.25,
    sm: 0.45,
    md: 0.65,
    lg: 0.8,
    xl: 1,
    '2xl': 1.25,
  };

  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  function bounceEase(x) {
    const n1 = 7.5625;
    const d1 = 2.75;
    if (x < 1 / d1) return n1 * x * x;
    if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
    if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
    return n1 * (x -= 2.625 / d1) * x + 0.984375;
  }

  function createDropletMap(size = 160) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const half = size / 2;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = (x + 0.5 - half) / half;
        const dy = (y + 0.5 - half) / half;
        const r = Math.hypot(dx, dy);
        const i = (y * size + x) * 4;

        if (r <= 1) {
          const s = Math.pow(r, 3) * 0.92 + r * 0.12;
          const nx = r > 0.0001 ? dx / r : 0;
          const ny = r > 0.0001 ? dy / r : 0;
          img.data[i] = clamp(Math.round(128 - nx * s * 127), 0, 255);
          img.data[i + 1] = clamp(Math.round(128 - ny * s * 127), 0, 255);
          img.data[i + 2] = 128;
          img.data[i + 3] = 255;
        } else {
          img.data[i] = 128;
          img.data[i + 1] = 128;
          img.data[i + 2] = 128;
          img.data[i + 3] = 255;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvas.toDataURL();
  }

  function displacement(width, height, radius, bevel, refraction, edgeHighlight) {
    const factor = Math.min(1, 420 / Math.max(width, height));
    const w = Math.max(2, Math.round(width * factor)),
      h = Math.max(2, Math.round(height * factor));
    const map = document.createElement('canvas');
    map.width = w;
    map.height = h;
    const ctx = map.getContext('2d');
    const reflection = document.createElement('canvas');
    reflection.width = w;
    reflection.height = h;
    const reflectionCtx = reflection.getContext('2d');
    const highlights = reflectionCtx.createImageData(w, h);
    const pixels = ctx.createImageData(w, h),
      offsets = new Float32Array(w * h * 2);
    const r = clamp(radius, 1, Math.min(width, height) / 2);
    const rim = Math.max(1.5, Math.min(width, height) * bevel);
    const extent = Math.max(
      1,
      (rim * 2.4 + Math.max(width, height) * 0.025) * refraction
    );
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const px = ((x + 0.5) / w) * width - width / 2,
          py = ((y + 0.5) / h) * height - height / 2;
        const qx = Math.abs(px) - width / 2 + r,
          qy = Math.abs(py) - height / 2 + r;
        const ax = Math.max(qx, 0),
          ay = Math.max(qy, 0),
          length = Math.hypot(ax, ay);
        const inside = -(length + Math.min(Math.max(qx, qy), 0) - r);
        const nx = Math.sign(px) * (length ? ax / length : Number(qx > qy));
        const ny = Math.sign(py) * (length ? ay / length : Number(qy >= qx));
        const curve = clamp(1 - inside / rim, 0, 1);
        const incident = Math.asin(clamp(curve, 0, 0.997));
        const bend =
          Math.tan(incident - Math.asin(Math.sin(incident) / 1.48)) *
          rim *
          refraction;
        const i = y * w + x;
        const dx = -nx * bend - px * 0.04 * refraction,
          dy = -ny * bend - py * 0.04 * refraction;
        const nz = Math.sqrt(Math.max(0, 1 - curve * curve));
        const fresnel = 0.045 + 0.955 * (1 - nz) ** 5;
        highlights.data.set(
          [244, 249, 255, 255 * curve * 0.65 * fresnel * edgeHighlight],
          4 * i
        );
        offsets[2 * i] = dx;
        offsets[2 * i + 1] = dy;
        pixels.data[4 * i] = clamp(128 + (127 * dx) / extent, 0, 255);
        pixels.data[4 * i + 1] = clamp(128 + (127 * dy) / extent, 0, 255);
        pixels.data[4 * i + 2] = 128;
        pixels.data[4 * i + 3] = 255;
      }
    ctx.putImageData(pixels, 0, 0);
    reflectionCtx.putImageData(highlights, 0, 0);
    return {
      reflection: reflection.toDataURL(),
      map: map.toDataURL(),
      offsets,
      w,
      h,
      scale: 2 * extent,
    };
  }

  function createOpticsRenderer() {
    const surface = document.createElement('canvas');
    const gl = surface.getContext('webgl', {
      alpha: true,
      antialias: false,
      premultipliedAlpha: false,
    });
    if (!gl) return null;
    const vertex = `attribute vec2 corner;
      void main() { gl_Position = vec4(corner, 0., 1.); }`;
    const fragment = `
      precision highp float;
      uniform sampler2D photo;
      uniform vec2 pane, resolution, scene, offset, imageSize, finger;
      uniform float radius, bevelWidth, strength, pressure, frost, edgeHighlight, time, hover, tint, rimOnly;

      vec4 samplePhoto(vec2 p) {
        vec2 fitted = imageSize * max(scene.x/imageSize.x, scene.y/imageSize.y);
        return texture2D(photo, (offset + p - .5*scene)/fitted + .5);
      }
      void main() {
        vec2 point = vec2(gl_FragCoord.x, resolution.y-gl_FragCoord.y)*pane/resolution;
        vec2 local = point - .5*pane;
        vec2 q = abs(local) - .5*pane + radius;
        vec2 outside = max(q,0.);
        float lengthOutside = length(outside);
        float depth = radius - lengthOutside - min(max(q.x,q.y),0.);
        float anglePos = atan(local.y, local.x);
        float wave = (sin(anglePos * 5.0 + time * 1.4) * 3.0 + sin(anglePos * 9.0 - time * 0.9) * 1.6) * hover;
        depth += wave;
        vec2 outward = sign(local) * (lengthOutside > .001 ? outside/lengthOutside :
          (q.x > q.y ? vec2(1.,0.) : vec2(0.,1.)));
        float bevel = clamp(1.-depth/bevelWidth,0.,.995);
        float angle = asin(bevel);
        float ray = tan(angle - asin(bevel/1.48));

        vec2 delta = point - finger;
        float well = exp(-dot(delta,delta)/max(540.,.11*pane.y*pane.y)) * pressure;
        vec2 jelly = vec2(
          sin(local.y * 0.025 + time * 1.2) + sin(local.x * 0.018 - time * 0.8),
          cos(local.x * 0.022 + time * 1.1) + cos(local.y * 0.020 - time * 0.7)
        ) * 3.5 * hover;
        vec2 transmit = .5*pane + local*(1.-(.04+.025*well)*strength)
          - strength*(outward*ray*bevelWidth*1.11 + delta*well*.14) + jelly;
        vec2 spread = outward*bevel*1.4*strength;
        vec4 center = samplePhoto(transmit);
        vec3 rgb = vec3(samplePhoto(transmit-spread).r,center.g,samplePhoto(transmit+spread).b);
        if (frost > .01) {
          vec2 f = vec2(frost,0.);
          rgb = rgb*.28 + .18*(samplePhoto(transmit+f)+samplePhoto(transmit-f)
            +samplePhoto(transmit+f.yx)+samplePhoto(transmit-f.yx)).rgb;
        }

        vec3 normal = normalize(vec3(outward*bevel - .22*well*delta/max(1.,bevelWidth),
                                     sqrt(max(.001,1.-bevel*bevel))));
        vec3 view = normalize(vec3(local/pane*.16,1.));
        vec3 reflected = reflect(-view,normal);
        float fresnel = .045+.955*pow(1.-max(0.,dot(normal,view)),5.);
        float rimDistance = (depth-1.2)/1.25;
        float edge = exp(-rimDistance*rimDistance);
        vec3 environment = samplePhoto(point+reflected.xy*min(pane.x,pane.y)*.55).rgb;

        if (rimOnly > 0.5) {
          vec3 rimSpread = vec3(
            samplePhoto(transmit - spread).r,
            center.g,
            samplePhoto(transmit + spread).b
          );
          vec2 uv = local / max(1.0, 0.5 * min(pane.x, pane.y));
          float dist = length(uv);
          vec2 wuv = uv;
          wuv.x += sin(uv.y * 5.2 + time * 1.9) * 0.22 + cos(uv.x * 3.7 - time * 1.3) * 0.14;
          wuv.y += cos(uv.x * 4.8 - time * 1.6) * 0.22 + sin(uv.y * 4.1 + time * 1.4) * 0.14;
          float squiggleA = sin(wuv.x * 7.5 + sin(wuv.y * 6.0 - time * 1.8) * 1.6 + time * 1.5);
          float squiggleB = cos(wuv.y * 6.8 + cos(wuv.x * 5.5 + time * 1.4) * 1.5 - time * 1.2);
          float band = pow(clamp(0.5 + 0.5 * (squiggleA * 0.6 + squiggleB * 0.4), 0.0, 1.0), 2.2);
          float phase = wuv.x * 3.2 + wuv.y * 2.6 + time * 1.7 + sin(dist * 7.0 - time * 2.1) * 1.1;
          vec3 rainbowWave = 0.5 + 0.5 * cos(phase + vec3(0.0, 2.094, 4.188));
          vec3 squiggleRGB = rainbowWave * band * smoothstep(1.05, 0.05, dist) * 0.62;

          vec3 prismColor = mix(rimSpread, environment, fresnel * 0.72)
            + squiggleRGB
            + edge * 0.34 * edgeHighlight;
          float rimMask = clamp(smoothstep(bevelWidth * 0.85, 0.0, depth) * (fresnel * 0.9 + 0.35) + edge * 0.65, 0.0, 1.0);
          float innerWaveAlpha = band * smoothstep(1.0, 0.1, dist) * 0.42;
          float rimAlpha = clamp(max(rimMask, innerWaveAlpha), 0.0, 1.0) * edgeHighlight;
          gl_FragColor = vec4(prismColor, rimAlpha * smoothstep(-.6, .6, depth));
          return;
        }

        rgb = mix(rgb*(.89+.06*bevel)+.025, environment, fresnel*.72);
        rgb += edge*.34*edgeHighlight;
        rgb = mix(rgb, vec3(1.0), clamp(tint, 0., 1.));
        float rimAlpha = (1. - center.a) * edge * .55 * edgeHighlight;
        float opacity = center.a + rimAlpha;
        vec3 color = (rgb * center.a + vec3(.90,.97,1.) * rimAlpha) / max(opacity,.0001);
        gl_FragColor = vec4(color,opacity*smoothstep(-.6,.6,depth));
      }`;
    const program = gl.createProgram();
    if (!program) return null;
    for (const [kind, code] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = gl.createShader(kind);
      if (!shader) {
        gl.deleteProgram(program);
        return null;
      }
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW
    );
    const corner = gl.getAttribLocation(program, 'corner');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    const uniform = Object.fromEntries(
      [
        'pane',
        'resolution',
        'scene',
        'offset',
        'imageSize',
        'finger',
        'radius',
        'bevelWidth',
        'strength',
        'pressure',
        'frost',
        'edgeHighlight',
        'time',
        'hover',
        'tint',
        'rimOnly',
      ].map((name) => [name, gl.getUniformLocation(program, name)])
    );
    return { gl, surface, uniform };
  }

  let sharedRenderer = null;

  // =========================================================================
  // 2. Wave Animation Hooks & Primitives
  // =========================================================================
  function useWaveClipPath(hovered, reduced) {
    const boxRef = useRef(null);
    const pathRef = useRef(null);
    const ampRef = useRef(0);

    useEffect(() => {
      let raf = 0;
      let active = true;
      let last = performance.now();

      function buildRoundedRectPath(w, h, r) {
        const cr = Math.min(r, w / 2, h / 2);
        return [
          `M ${cr} 0`,
          `H ${w - cr}`,
          `A ${cr} ${cr} 0 0 1 ${w} ${cr}`,
          `V ${h - cr}`,
          `A ${cr} ${cr} 0 0 1 ${w - cr} ${h}`,
          `H ${cr}`,
          `A ${cr} ${cr} 0 0 1 0 ${h - cr}`,
          `V ${cr}`,
          `A ${cr} ${cr} 0 0 1 ${cr} 0`,
          'Z',
        ].join(' ');
      }

      function buildWavePath(w, h, r, time, hover) {
        if (hover < 0.005) return buildRoundedRectPath(w, h, r);
        const steps = 96;
        const cx = w / 2;
        const cy = h / 2;
        let d = '';
        for (let i = 0; i <= steps; i++) {
          const angle = (i / steps) * Math.PI * 2;
          const cos = Math.cos(angle);
          const sin = Math.sin(angle);
          const hw = w / 2 - r;
          const hh = h / 2 - r;
          let tx = Math.abs(cos) > 1e-4 ? (w / 2) / Math.abs(cos) : 1e6;
          let ty = Math.abs(sin) > 1e-4 ? (h / 2) / Math.abs(sin) : 1e6;
          let t = Math.min(tx, ty);
          let px = cos * t;
          let py = sin * t;
          const qx = Math.abs(px) - hw;
          const qy = Math.abs(py) - hh;
          if (qx > 0 && qy > 0) {
            const sx = Math.sign(cos);
            const sy = Math.sign(sin);
            const ocx = -sx * hw;
            const ocy = -sy * hh;
            const b = 2 * (ocx * cos + ocy * sin);
            const c = ocx * ocx + ocy * ocy - r * r;
            const disc = Math.max(0, b * b - 4 * c);
            t = (-b + Math.sqrt(disc)) / 2;
          }
          const wave =
            (Math.sin(angle * 5.0 + time * 1.4) * 3.0 +
              Math.sin(angle * 9.0 - time * 0.9) * 1.6) *
            hover;
          const x = cx + cos * (t + wave);
          const y = cy + sin * (t + wave);
          d += i === 0 ? `M ${x.toFixed(2)} ${y.toFixed(2)}` : ` L ${x.toFixed(2)} ${y.toFixed(2)}`;
        }
        return d + ' Z';
      }

      function frame(now) {
        if (!active) return;
        const dt = Math.min((now - last) / 1000, 1 / 30);
        last = now;
        const target = !reduced && hovered ? 1 : 0;
        ampRef.current += (target - ampRef.current) * Math.min(1, dt * 7);

        if (boxRef.current && pathRef.current) {
          const w = boxRef.current.offsetWidth;
          const h = boxRef.current.offsetHeight;
          if (w > 0 && h > 0) {
            pathRef.current.setAttribute(
              'd',
              buildWavePath(w, h, Math.min(20, w / 2, h / 2), now / 1000, ampRef.current)
            );
          }
        }

        if (hovered || ampRef.current > 0.005) {
          raf = requestAnimationFrame(frame);
        } else {
          ampRef.current = 0;
        }
      }

      if (hovered || ampRef.current > 0.005) {
        raf = requestAnimationFrame(frame);
      } else if (boxRef.current && pathRef.current) {
        const w = boxRef.current.offsetWidth;
        const h = boxRef.current.offsetHeight;
        if (w > 0 && h > 0) {
          pathRef.current.setAttribute('d', buildRoundedRectPath(w, h, Math.min(20, w / 2, h / 2)));
        }
      }

      return () => {
        active = false;
        cancelAnimationFrame(raf);
      };
    }, [hovered, reduced]);

    return { boxRef, pathRef };
  }

  function WavyLetter({ char, index, hovered, pointer, amplitude }) {
    const ref = useRef(null);
    const pointerRef = useRef(pointer);
    const ampRef = useRef(0);
    pointerRef.current = pointer;

    useEffect(() => {
      let raf = 0;
      let active = true;
      const phase = index * 0.55;

      function frame(now) {
        if (!active) return;
        let targetAmp = 0;
        if (hovered) {
          let proximity = 0;
          const p = pointerRef.current?.current ?? pointerRef.current;
          if (p && ref.current) {
            const rect = ref.current.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const dist = Math.hypot(p.x - cx, p.y - cy);
            proximity = Math.exp(-(dist * dist) / (2 * 64 * 64));
          }
          targetAmp = amplitude * (0.38 + proximity * 0.9);
        }

        ampRef.current += (targetAmp - ampRef.current) * 0.12;
        if (!Number.isFinite(ampRef.current)) ampRef.current = 0;

        if (ref.current) {
          const y =
            ampRef.current > 0.01
              ? Math.sin(now * 0.002 + phase) * ampRef.current
              : 0;
          ref.current.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
        }

        if (hovered || ampRef.current > 0.01) {
          raf = requestAnimationFrame(frame);
        } else {
          ampRef.current = 0;
        }
      }

      if (hovered || ampRef.current > 0.01) {
        raf = requestAnimationFrame(frame);
      }

      return () => {
        active = false;
        cancelAnimationFrame(raf);
      };
    }, [hovered, index, amplitude]);

    return React.createElement(
      'span',
      {
        ref,
        style: {
          display: 'inline-block',
          willChange: 'transform',
          transform: 'translate3d(0, 0, 0)',
        },
      },
      char === ' ' ? '\u00A0' : char
    );
  }

  function WavyText({ text, hovered, pointer, amplitude = 1.1 }) {
    const words = String(text ?? '').split(' ');
    let charIndex = 0;
    return React.createElement(
      'span',
      null,
      words.map((word, wIdx) =>
        React.createElement(
          'span',
          { key: wIdx, style: { display: 'inline-block', whiteSpace: 'nowrap' } },
          word.split('').map((char) => {
            const idx = charIndex++;
            return React.createElement(WavyLetter, {
              key: idx,
              char,
              index: idx,
              hovered,
              pointer,
              amplitude,
            });
          }),
          wIdx < words.length - 1 ? '\u00A0' : null
        )
      )
    );
  }

  function WaveHeaderReveal({ text, className = '', as: Tag = 'h1', delayOffset = 0, stepDelay = 0.055, style }) {
    const words = String(text ?? '').split(' ');
    let charIndex = 0;

    return React.createElement(
      Tag,
      {
        'data-convex-lens': 'true',
        className: `HeadingOne ${className}`.trim(),
        style: { textShadow: '0 4px 24px rgba(10, 15, 28, 0.45)', ...style },
        'aria-label': text,
      },
      words.map((word, wIdx) =>
        React.createElement(
          'span',
          {
            key: wIdx,
            className: 'inline-block whitespace-nowrap py-1.5',
            'aria-hidden': 'true',
          },
          word.split('').map((char) => {
            const idx = charIndex++;
            return React.createElement(
              motion.span,
              {
                key: idx,
                className: 'inline-block will-change-transform',
                initial: { opacity: 0, x: 14, y: 24 },
                animate: { opacity: 1, x: 0, y: 0 },
                transition: {
                  duration: 1.15,
                  ease: [0.22, 1, 0.36, 1],
                  delay: delayOffset + idx * stepDelay,
                },
              },
              char
            );
          }),
          wIdx < words.length - 1 ? '\u00A0' : null
        )
      )
    );
  }

  // =========================================================================
  // 3. Core LiquidGlass Surface (WebGL Optics + Wave Hover + Pressure Well)
  // =========================================================================
  function LiquidGlass({
    children,
    width,
    height,
    borderRadius = '32px',
    bevel = 0.16,
    refraction = 1.15,
    frost,
    edgeHighlight = 1,
    tint = 0,
    rimOnly = false,
    backdropImage,
    draggable = false,
    dragWithin,
    expandable = false,
    expandedWidth,
    expandedHeight,
    blurIntensity,
    shadowIntensity = 'md',
    glowIntensity = 'sm',
    waveOnHover = true,
    forceHover,
    className,
    style,
    onClick,
    ...props
  }) {
    const host = useRef(null),
      lens = useRef(null);
    const [expanded, setExpanded] = useState(false),
      [sampled, setSampled] = useState(false),
      [shaded, setShaded] = useState(false);
    const uid = 'liquid-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const [field, setField] = useState(null);
    const reduced = useReducedMotion();
    const x = useMotionValue(0);
    const y = useMotionValue(0);
    const edgeLight = clamp(edgeHighlight, 0, 1);
    const tintAmount = clamp(tint, 0, 1);
    const frostPx = clamp(
      frost ??
        (blurIntensity ? { sm: 1, md: 3, lg: 6, xl: 10 }[blurIntensity] : 0),
      0,
      24
    );
    const refresh = useRef(() => {});
    const forceHoverRef = useRef(forceHover);
    const syncHoverRef = useRef(() => {});
    forceHoverRef.current = forceHover;
    useEffect(() => {
      syncHoverRef.current();
    }, [forceHover]);
    useEffect(() => {
      const node = host.current,
        canvas = lens.current;
      if (!node || !canvas) return;
      let task = 0;
      let optics;
      let original;
      const img = backdropImage?.current;
      const renderer = img ? (sharedRenderer ??= createOpticsRenderer()) : null;
      const texture = renderer?.gl.createTexture();
      let uploaded = false,
        radius = 0,
        pressure = 0,
        velocity = 0,
        target = 0,
        hover = 0,
        hoverTarget = 0,
        pointerInside = false,
        last = 0;
      let fingerX = 0,
        fingerY = 0;
      const interaction = node.closest('button') ?? node;
      function syncHover() {
        const next =
          typeof forceHoverRef.current === 'boolean'
            ? !reduced && forceHoverRef.current
              ? 1
              : 0
            : !reduced && waveOnHover && pointerInside
              ? 1
              : 0;
        if (next !== hoverTarget) {
          hoverTarget = next;
          queue();
        }
      }
      syncHoverRef.current = syncHover;
      function touch(event) {
        if (!event.isPrimary) return;
        const rect = node.getBoundingClientRect();
        fingerX = event.clientX - rect.left;
        fingerY = event.clientY - rect.top;
        if (event.type === 'pointerdown' && event.button === 0 && !reduced)
          target = 1;
        queue();
      }
      function enter() {
        pointerInside = true;
        syncHover();
      }
      function leave() {
        pointerInside = false;
        syncHover();
      }
      function release() {
        if (target) {
          target = 0;
          queue();
        }
      }
      function resetSource() {
        uploaded = false;
        original = undefined;
        queue();
      }
      function readImage() {
        resetSource();
        const isCanvas = img instanceof HTMLCanvasElement;
        const isReady = isCanvas
          ? img.width > 0 && img.height > 0
          : img?.complete && img.naturalWidth > 0;
        if (isReady) {
          if (renderer && texture && !renderer.gl.isContextLost()) {
            const gl = renderer.gl;
            try {
              gl.bindTexture(gl.TEXTURE_2D, texture);
              for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
                gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
              for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
                gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
              gl.texImage2D(
                gl.TEXTURE_2D,
                0,
                gl.RGBA,
                gl.RGBA,
                gl.UNSIGNED_BYTE,
                img
              );
              uploaded = gl.getError() === gl.NO_ERROR;
            } catch {}
          }
          if (uploaded) return;
          const scratch = document.createElement('canvas');
          const imgW = isCanvas ? img.width : img.naturalWidth;
          const imgH = isCanvas ? img.height : img.naturalHeight;
          const k = Math.min(1, 1400 / Math.max(imgW, imgH));
          scratch.width = Math.max(1, Math.round(imgW * k));
          scratch.height = Math.max(1, Math.round(imgH * k));
          const ctx = scratch.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            try {
              ctx.drawImage(img, 0, 0, scratch.width, scratch.height);
              original = ctx.getImageData(0, 0, scratch.width, scratch.height);
            } catch {}
          }
        }
        queue();
      }
      function paint(now) {
        task = 0;
        const dt = Math.min((now - last) / 1000, 1 / 30);
        last = now;
        velocity += ((target - pressure) * 190 - velocity * 22) * dt;
        pressure += velocity * dt;
        hover += (hoverTarget - hover) * Math.min(1, dt * 7);
        if (
          Math.abs(target - pressure) + Math.abs(velocity) > 0.002 ||
          hover > 0.005 ||
          hoverTarget > 0
        )
          queue();
        if (renderer && texture && uploaded && img && optics) {
          const { gl, surface, uniform } = renderer;
          const box = node.getBoundingClientRect(),
            bg = img.getBoundingClientRect();
          const ctx = canvas.getContext('2d');
          if (!gl.isContextLost() && ctx && bg.width && box.width && box.height) {
            const scale = Math.min(
              devicePixelRatio || 1,
              2,
              1200 / Math.max(box.width, box.height)
            );
            const w = Math.max(1, Math.round(box.width * scale)),
              h = Math.max(1, Math.round(box.height * scale));
            if (surface.width !== w) surface.width = w;
            if (surface.height !== h) surface.height = h;
            const isCanvas = img instanceof HTMLCanvasElement;
            const imgW = isCanvas ? img.width : img.naturalWidth;
            const imgH = isCanvas ? img.height : img.naturalHeight;
            gl.viewport(0, 0, w, h);
            gl.bindTexture(gl.TEXTURE_2D, texture);
            if (isCanvas) {
              gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
            }
            gl.uniform2f(uniform.pane, box.width, box.height);
            gl.uniform2f(uniform.resolution, w, h);
            gl.uniform2f(uniform.scene, bg.width, bg.height);
            gl.uniform2f(uniform.offset, box.left - bg.left, box.top - bg.top);
            gl.uniform2f(uniform.imageSize, imgW, imgH);
            gl.uniform2f(uniform.finger, fingerX, fingerY);
            gl.uniform1f(
              uniform.radius,
              Math.min(radius, box.width / 2, box.height / 2)
            );
            gl.uniform1f(
              uniform.bevelWidth,
              Math.max(
                1.5,
                Math.min(box.width, box.height) * clamp(bevel, 0.01, 0.49)
              )
            );
            gl.uniform1f(uniform.strength, clamp(refraction, 0, 3));
            gl.uniform1f(uniform.pressure, pressure);
            gl.uniform1f(uniform.frost, frostPx);
            gl.uniform1f(uniform.edgeHighlight, edgeLight);
            gl.uniform1f(uniform.time, now / 1000);
            gl.uniform1f(uniform.hover, hover);
            gl.uniform1f(uniform.tint, tintAmount);
            gl.uniform1f(uniform.rimOnly, rimOnly ? 1 : 0);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            if (isCanvas) queue();
            if (canvas.width !== w) canvas.width = w;
            if (canvas.height !== h) canvas.height = h;
            ctx.clearRect(0, 0, w, h);
            ctx.drawImage(surface, 0, 0);
            setShaded(true);
            setSampled(true);
            return;
          }
        }
        setShaded(false);
        if (rimOnly || !optics || !img || !original) {
          setSampled(false);
          return;
        }
        const { w, h, offsets } = optics,
          l = canvas,
          ctx = l.getContext('2d');
        if (!ctx) return;
        l.width = w;
        l.height = h;
        const box = node.getBoundingClientRect(),
          bg = img.getBoundingClientRect();
        if (!bg.width || !bg.height || !box.width || !box.height) {
          setSampled(false);
          return;
        }
        const iw = original.width,
          ih = original.height,
          scale = Math.max(bg.width / iw, bg.height / ih);
        const ox = bg.left + (bg.width - iw * scale) / 2,
          oy = bg.top + (bg.height - ih * scale) / 2;
        const src = original.data,
          out = ctx.createImageData(w, h);
        for (let y = 0; y < h; y++)
          for (let x = 0; x < w; x++) {
            const i = y * w + x,
              px = box.left + ((x + 0.5) * box.width) / w,
              py = box.top + ((y + 0.5) * box.height) / h;
            const fingerDx = px - box.left - fingerX,
              fingerDy = py - box.top - fingerY;
            const well =
              pressure *
              Math.exp(
                -(fingerDx * fingerDx + fingerDy * fingerDy) /
                  Math.max(540, 0.11 * box.height * box.height)
              );
            for (let c = 0; c < 3; c++) {
              const spread = 1 + (1 - c) * 0.06;
              const sx = clamp(
                Math.round(
                  (px + offsets[2 * i] * spread - fingerDx * well * 0.14 - ox) /
                    scale
                ),
                0,
                iw - 1
              );
              const sy = clamp(
                Math.round(
                  (py +
                    offsets[2 * i + 1] * spread -
                    fingerDy * well * 0.14 -
                    oy) /
                    scale
                ),
                0,
                ih - 1
              );
              const source = 4 * (sy * iw + sx);
              out.data[4 * i + c] = src[source + c];
              if (c === 1) out.data[4 * i + 3] = src[source + 3];
            }
          }
        ctx.putImageData(out, 0, 0);
        setSampled(true);
      }
      function queue() {
        if (!task) task = requestAnimationFrame(paint);
      }
      function measure() {
        const box = node.getBoundingClientRect();
        if (box.width <= 0 || box.height <= 0) return;
        const value = getComputedStyle(node).borderTopLeftRadius;
        const r = value.includes('%')
          ? (Math.min(box.width, box.height) * parseFloat(value)) / 100
          : parseFloat(value) || 0;
        radius = r;
        optics = displacement(
          box.width,
          box.height,
          r,
          clamp(bevel, 0.01, 0.49),
          clamp(refraction, 0, 3),
          edgeLight
        );
        setField({
          url: optics.map,
          reflection: optics.reflection,
          scale: optics.scale,
        });
        queue();
      }
      refresh.current = queue;
      const resize = new ResizeObserver(measure);
      resize.observe(node);
      if (img) resize.observe(img);
      img?.addEventListener('load', readImage);
      window.addEventListener('scroll', queue, { passive: true, capture: true });
      function contextLost() {
        if (sharedRenderer === renderer) sharedRenderer = null;
        readImage();
      }
      renderer?.surface.addEventListener('webglcontextlost', contextLost);
      interaction.addEventListener('pointerdown', touch);
      interaction.addEventListener('pointermove', touch);
      if (typeof forceHoverRef.current !== 'boolean') {
        interaction.addEventListener('pointerenter', enter);
        interaction.addEventListener('pointerleave', leave);
      }
      window.addEventListener('pointerup', release);
      window.addEventListener('pointercancel', release);
      window.addEventListener('blur', release);
      img?.addEventListener('error', resetSource);
      readImage();
      measure();
      syncHover();
      return () => {
        resize.disconnect();
        renderer?.surface.removeEventListener('webglcontextlost', contextLost);
        renderer?.gl.deleteTexture(texture ?? null);
        interaction.removeEventListener('pointerdown', touch);
        interaction.removeEventListener('pointermove', touch);
        if (typeof forceHoverRef.current !== 'boolean') {
          interaction.removeEventListener('pointerenter', enter);
          interaction.removeEventListener('pointerleave', leave);
        }
        window.removeEventListener('pointerup', release);
        window.removeEventListener('pointercancel', release);
        window.removeEventListener('blur', release);
        img?.removeEventListener('error', resetSource);
        img?.removeEventListener('load', readImage);
        window.removeEventListener('scroll', queue, true);
        cancelAnimationFrame(task);
        refresh.current = () => {};
        syncHoverRef.current = () => {};
      };
    }, [
      backdropImage,
      borderRadius,
      bevel,
      refraction,
      frostPx,
      edgeLight,
      tintAmount,
      rimOnly,
      reduced,
      waveOnHover,
    ]);
    const toggleExpansion = () => setExpanded((previous) => !previous);
    const rim = strength[shadowIntensity],
      shadow = strength[glowIntensity];
    const effect = field
      ? `url("#${uid}") saturate(1.15) blur(${frostPx}px)`
      : `saturate(1.15) blur(${frostPx}px)`;
    const layer = {
      position: 'absolute',
      inset: 0,
      borderRadius: 'inherit',
      pointerEvents: 'none',
    };
    return React.createElement(
      motion.div,
      {
        ...props,
        ref: host,
        className,
        tabIndex: props.tabIndex ?? (dragWithin ? 0 : undefined),
        onKeyDown: (event) => {
          props.onKeyDown?.(event);
          const bounds = dragWithin?.current?.getBoundingClientRect();
          if (!bounds || event.defaultPrevented) return;
          const rect = event.currentTarget.getBoundingClientRect();
          const step = event.shiftKey ? 32 : 8;
          const delta = {
            ArrowLeft: [-step, 0],
            ArrowRight: [step, 0],
            ArrowUp: [0, -step],
            ArrowDown: [0, step],
          };
          if (event.key === 'Home') {
            x.set(0);
            y.set(0);
          } else if (delta[event.key]) {
            const [dx, dy] = delta[event.key];
            x.set(
              x.get() +
                clamp(dx, bounds.left - rect.left, bounds.right - rect.right)
            );
            y.set(
              y.get() +
                clamp(dy, bounds.top - rect.top, bounds.bottom - rect.bottom)
            );
          } else return;
          event.preventDefault();
        },
        style: {
          position: 'relative',
          zIndex: 0,
          borderRadius,
          width,
          height,
          boxShadow:
            !shaded && shadow
              ? `0 ${shadow * 8}px ${shadow * 23}px rgba(13,22,25,${shadow * 0.26})`
              : undefined,
          filter:
            shaded && shadow
              ? `drop-shadow(0 ${shadow * 8}px ${shadow * 16}px rgba(13,22,25,${shadow * 0.3}))`
              : undefined,
          ...style,
          ...(dragWithin
            ? {
                x,
                y,
                touchAction: 'none',
                userSelect: 'none',
                cursor: 'grab',
              }
            : {}),
        },
        animate: expandable
          ? {
              width: expanded
                ? (expandedWidth ?? width ?? 'auto')
                : (width ?? 'auto'),
              height: expanded
                ? (expandedHeight ?? height ?? 'auto')
                : (height ?? 'auto'),
            }
          : props.animate,
        transition:
          props.transition ?? { type: 'spring', stiffness: 330, damping: 30 },
        drag: !!dragWithin || (draggable && !reduced),
        dragConstraints:
          dragWithin ??
          (draggable ? { left: 0, top: 0, right: 0, bottom: 0 } : undefined),
        dragElastic: dragWithin ? 0 : 0.3,
        dragMomentum: dragWithin ? false : props.dragMomentum,
        whileDrag:
          props.whileDrag ??
          (dragWithin ? { cursor: 'grabbing', zIndex: 4 } : undefined),
        onUpdate: (latest) => {
          refresh.current();
          props.onUpdate?.(latest);
        },
        onClick: (e) => {
          onClick?.(e);
          if (
            expandable &&
            !e.defaultPrevented &&
            !e.target.closest('a,button,input,select,textarea')
          )
            toggleExpansion();
        },
      },
      field && !rimOnly
        ? React.createElement(
            'svg',
            {
              'aria-hidden': 'true',
              width: '0',
              height: '0',
              style: { position: 'absolute', pointerEvents: 'none' },
            },
            React.createElement(
              'defs',
              null,
              React.createElement(
                'filter',
                {
                  id: uid,
                  x: '0%',
                  y: '0%',
                  width: '100%',
                  height: '100%',
                  colorInterpolationFilters: 'sRGB',
                },
                React.createElement('feImage', {
                  href: field.url,
                  x: '0%',
                  y: '0%',
                  width: '100%',
                  height: '100%',
                  preserveAspectRatio: 'none',
                  result: 'surface',
                }),
                React.createElement('feDisplacementMap', {
                  in: 'SourceGraphic',
                  in2: 'surface',
                  scale: field.scale,
                  xChannelSelector: 'R',
                  yChannelSelector: 'G',
                })
              )
            )
          )
        : null,
      React.createElement(
        'span',
        {
          'aria-hidden': 'true',
          style: {
            ...layer,
            overflow: 'hidden',
            zIndex: -2,
            WebkitBackdropFilter:
              sampled || rimOnly
                ? undefined
                : `saturate(1.15) blur(${frostPx}px)`,
            backdropFilter: sampled || rimOnly ? undefined : effect,
            background:
              shaded || rimOnly ? 'transparent' : 'rgba(255,255,255,.035)',
          },
        },
        React.createElement('canvas', {
          ref: lens,
          'data-optics': shaded ? 'shader' : sampled ? 'raster' : 'backdrop',
          style: {
            width: '100%',
            height: '100%',
            display: sampled ? 'block' : 'none',
            filter: !shaded && frostPx > 0 ? `blur(${frostPx}px)` : undefined,
            transform: !shaded && frostPx > 1 ? 'scale(1.08)' : undefined,
          },
        })
      ),
      React.createElement('span', {
        'aria-hidden': 'true',
        style: {
          ...layer,
          zIndex: -1,
          display: shaded ? 'none' : undefined,
          backgroundImage: field ? `url("${field.reflection}")` : undefined,
          backgroundSize: '100% 100%',
          boxShadow: rim
            ? `inset 0 0 0 1px rgba(255,255,255,${(0.25 + rim * 0.5) * edgeLight}), inset 0 0 3px rgba(255,255,255,${rim * 0.36 * edgeLight})`
            : undefined,
        },
      }),
      expandable
        ? React.createElement('button', {
            type: 'button',
            'aria-label': 'Toggle card details',
            'aria-expanded': expanded,
            onClick: toggleExpansion,
            style: {
              ...layer,
              zIndex: 1,
              background: 'transparent',
              border: 0,
            },
          })
        : null,
      children
    );
  }

  // =========================================================================
  // 4. Global Cursors (Convex Lens Orb + Cyan Liquid Glass / Frog Pointer)
  // =========================================================================
  function ConvexLensCursor({ size = 80, backdropImage }) {
    const [active, setActive] = useState(false);
    const [mapUrl, setMapUrl] = useState('');
    const lensRef = useRef(null);
    const posRef = useRef({ x: -200, y: -200 });
    const targetRef = useRef({ x: -200, y: -200 });
    const filterId = 'convex-droplet-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const reduced = useReducedMotion();

    useEffect(() => {
      setMapUrl(createDropletMap(160));
    }, []);

    useEffect(() => {
      let raf = 0;
      let running = true;

      function updatePosition() {
        if (!running) return;
        const lerp = reduced ? 1 : 0.28;
        posRef.current.x += (targetRef.current.x - posRef.current.x) * lerp;
        posRef.current.y += (targetRef.current.y - posRef.current.y) * lerp;

        if (lensRef.current) {
          const half = size / 2;
          lensRef.current.style.transform = `translate3d(${(posRef.current.x - half).toFixed(2)}px, ${(posRef.current.y - half).toFixed(2)}px, 0)`;
        }

        raf = requestAnimationFrame(updatePosition);
      }

      function checkTarget(x, y) {
        const el = document.elementFromPoint(x, y);
        const isLensTarget = Boolean(
          el?.closest?.('[data-convex-lens="true"], .HeadingOne, .BodyText, .Subtitle, .CardImg, .CardImgTxt')
        );
        setActive(isLensTarget);
      }

      function onPointerMove(e) {
        if (!e.isPrimary) return;
        const isFirst = posRef.current.x < -100 && posRef.current.y < -100;
        targetRef.current.x = e.clientX;
        targetRef.current.y = e.clientY;
        if (isFirst) {
          posRef.current.x = e.clientX;
          posRef.current.y = e.clientY;
        }
        checkTarget(e.clientX, e.clientY);
      }

      function onScroll() {
        if (targetRef.current.x >= 0 && targetRef.current.y >= 0) {
          checkTarget(targetRef.current.x, targetRef.current.y);
        }
      }

      function onPointerLeave() {
        setActive(false);
      }

      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('scroll', onScroll, { passive: true, capture: true });
      document.addEventListener('pointerleave', onPointerLeave);
      raf = requestAnimationFrame(updatePosition);

      return () => {
        running = false;
        cancelAnimationFrame(raf);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('scroll', onScroll, true);
        document.removeEventListener('pointerleave', onPointerLeave);
      };
    }, [size, reduced]);

    return React.createElement(
      'div',
      {
        ref: lensRef,
        'aria-hidden': 'true',
        style: {
          position: 'fixed',
          top: 0,
          left: 0,
          width: `${size}px`,
          height: `${size}px`,
          pointerEvents: 'none',
          zIndex: 9999,
          willChange: 'transform',
          opacity: active && mapUrl ? 1 : 0,
          visibility: active && mapUrl ? 'visible' : 'hidden',
        },
      },
      React.createElement(
        'div',
        { style: { width: '100%', height: '100%', position: 'relative' } },
        mapUrl
          ? React.createElement(
              'svg',
              {
                'aria-hidden': 'true',
                width: '0',
                height: '0',
                style: { position: 'absolute', pointerEvents: 'none' },
              },
              React.createElement(
                'defs',
                null,
                React.createElement(
                  'filter',
                  {
                    id: filterId,
                    x: '-20%',
                    y: '-20%',
                    width: '140%',
                    height: '140%',
                    colorInterpolationFilters: 'sRGB',
                  },
                  React.createElement('feGaussianBlur', {
                    in: 'SourceGraphic',
                    stdDeviation: '1.35',
                    result: 'blurred',
                  }),
                  React.createElement('feImage', {
                    href: mapUrl,
                    x: '0%',
                    y: '0%',
                    width: '100%',
                    height: '100%',
                    preserveAspectRatio: 'none',
                    result: 'dropletMap',
                  }),
                  React.createElement(
                    'feTurbulence',
                    {
                      type: 'fractalNoise',
                      baseFrequency: '0.025 0.032',
                      numOctaves: '2',
                      seed: '7',
                      result: 'waterNoise',
                    },
                    !reduced
                      ? React.createElement('animate', {
                          attributeName: 'baseFrequency',
                          dur: '6s',
                          values: '0.022 0.030;0.032 0.022;0.022 0.030',
                          repeatCount: 'indefinite',
                        })
                      : null
                  ),
                  React.createElement('feDisplacementMap', {
                    in: 'blurred',
                    in2: 'waterNoise',
                    scale: '6',
                    xChannelSelector: 'R',
                    yChannelSelector: 'G',
                    result: 'rippled',
                  }),
                  React.createElement('feDisplacementMap', {
                    in: 'rippled',
                    in2: 'dropletMap',
                    scale: '22',
                    xChannelSelector: 'R',
                    yChannelSelector: 'G',
                    result: 'dispR',
                  }),
                  React.createElement('feColorMatrix', {
                    in: 'dispR',
                    type: 'matrix',
                    values: '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0',
                    result: 'red',
                  }),
                  React.createElement('feDisplacementMap', {
                    in: 'rippled',
                    in2: 'dropletMap',
                    scale: '18',
                    xChannelSelector: 'R',
                    yChannelSelector: 'G',
                    result: 'dispG',
                  }),
                  React.createElement('feColorMatrix', {
                    in: 'dispG',
                    type: 'matrix',
                    values: '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0',
                    result: 'green',
                  }),
                  React.createElement('feDisplacementMap', {
                    in: 'rippled',
                    in2: 'dropletMap',
                    scale: '14',
                    xChannelSelector: 'R',
                    yChannelSelector: 'G',
                    result: 'dispB',
                  }),
                  React.createElement('feColorMatrix', {
                    in: 'dispB',
                    type: 'matrix',
                    values: '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0',
                    result: 'blue',
                  }),
                  React.createElement('feBlend', {
                    in: 'red',
                    in2: 'green',
                    mode: 'screen',
                    result: 'rg',
                  }),
                  React.createElement('feBlend', {
                    in: 'rg',
                    in2: 'blue',
                    mode: 'screen',
                  })
                )
              )
            )
          : null,
        React.createElement('div', {
          'aria-hidden': 'true',
          style: {
            position: 'absolute',
            inset: '2px',
            borderRadius: '999px',
            overflow: 'hidden',
            pointerEvents: 'none',
            zIndex: 0,
            backdropFilter: mapUrl ? `url("#${filterId}")` : 'blur(1.35px)',
            WebkitBackdropFilter: mapUrl ? `url("#${filterId}")` : 'blur(1.35px)',
          },
        }),
        React.createElement(LiquidGlass, {
          backdropImage,
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: `${size / 2}px`,
          bevel: 0.28,
          refraction: 1.35,
          frost: 1.35,
          edgeHighlight: 0.95,
          shadowIntensity: 'md',
          glowIntensity: 'sm',
          waveOnHover: true,
          forceHover: active,
          rimOnly: true,
          style: { zIndex: 1 },
        })
      )
    );
  }

  function LiquidGlassCursor({ frogIconUrl = 'frog svgsilh 699977.svg' }) {
    const [visible, setVisible] = useState(false);
    const [isPointer, setIsPointer] = useState(false);
    const [overLens, setOverLens] = useState(false);
    const [pressed, setPressed] = useState(false);
    const cursorRef = useRef(null);
    const posRef = useRef({ x: -100, y: -100 });
    const targetRef = useRef({ x: -100, y: -100 });
    const reduced = useReducedMotion();

    useEffect(() => {
      const style = document.createElement('style');
      style.textContent = `
        *, *::before, *::after {
          cursor: none !important;
        }
      `;
      document.head.appendChild(style);

      let raf = 0;
      let running = true;

      function update() {
        if (!running) return;
        const lerp = reduced ? 1 : 0.45;
        posRef.current.x += (targetRef.current.x - posRef.current.x) * lerp;
        posRef.current.y += (targetRef.current.y - posRef.current.y) * lerp;

        if (cursorRef.current) {
          cursorRef.current.style.transform = `translate3d(${posRef.current.x.toFixed(2)}px, ${posRef.current.y.toFixed(2)}px, 0)`;
        }
        raf = requestAnimationFrame(update);
      }

      function checkInteractive(x, y) {
        const el = document.elementFromPoint(x, y);
        if (!el) return;
        setOverLens(
          Boolean(
            el.closest?.('[data-convex-lens="true"], .HeadingOne, .BodyText, .Subtitle, .CardImg, .CardImgTxt')
          )
        );
        setIsPointer(
          Boolean(
            el.closest?.(
              'a, button, [role="button"], [role="switch"], input, select, textarea, .cursor-pointer, .PillBtn, .RoundBtn, .RoundedBtn, .HamBtn, .ToggleVert'
            )
          )
        );
      }

      function onMove(e) {
        if (!e.isPrimary) return;
        const first = posRef.current.x < -50 && posRef.current.y < -50;
        targetRef.current.x = e.clientX;
        targetRef.current.y = e.clientY;
        if (first) {
          posRef.current.x = e.clientX;
          posRef.current.y = e.clientY;
        }
        setVisible(true);
        checkInteractive(e.clientX, e.clientY);
      }

      function onDown() { setPressed(true); }
      function onUp() { setPressed(false); }
      function onLeave() {
        setVisible(false);
        setPressed(false);
      }

      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('pointerdown', onDown, { passive: true });
      window.addEventListener('pointerup', onUp, { passive: true });
      document.addEventListener('pointerleave', onLeave);
      raf = requestAnimationFrame(update);

      return () => {
        running = false;
        cancelAnimationFrame(raf);
        document.head.removeChild(style);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointerup', onUp);
        document.removeEventListener('pointerleave', onLeave);
      };
    }, [reduced]);

    const scale = pressed ? 0.86 : isPointer ? 1.12 : 1;

    return React.createElement(
      'div',
      {
        ref: cursorRef,
        'aria-hidden': 'true',
        style: {
          position: 'fixed',
          top: 0,
          left: 0,
          pointerEvents: 'none',
          zIndex: 10000,
          willChange: 'transform',
          opacity: visible && !overLens ? 1 : 0,
          transition: 'opacity 0.14s ease',
        },
      },
      React.createElement(
        'div',
        {
          style: {
            transform: `translate(-2px, -2px) scale(${scale})`,
            transformOrigin: 'top left',
            transition: 'transform 0.16s cubic-bezier(0.22, 1, 0.36, 1)',
            filter:
              'drop-shadow(0 3px 10px rgba(0, 229, 255, 0.42)) drop-shadow(0 1px 2px rgba(7, 25, 35, 0.55))',
          },
        },
        isPointer
          ? React.createElement(
              'div',
              {
                style: {
                  position: 'relative',
                  width: '36px',
                  height: '36px',
                  marginLeft: '-14px',
                  marginTop: '-12px',
                  filter:
                    'drop-shadow(0 0 0.75px rgba(255, 255, 255, 0.88)) drop-shadow(0 0 1px rgba(165, 243, 252, 0.65)) drop-shadow(0 0 2px rgba(34, 211, 238, 0.35))',
                },
              },
              React.createElement('div', {
                style: {
                  width: '100%',
                  height: '100%',
                  background:
                    'linear-gradient(135deg, rgba(224, 252, 255, 0.82) 0%, rgba(103, 232, 249, 0.46) 48%, rgba(6, 182, 212, 0.34) 100%)',
                  WebkitMaskImage: `url("${frogIconUrl}")`,
                  maskImage: `url("${frogIconUrl}")`,
                  WebkitMaskSize: 'contain',
                  maskSize: 'contain',
                  WebkitMaskRepeat: 'no-repeat',
                  maskRepeat: 'no-repeat',
                  WebkitMaskPosition: 'center',
                  maskPosition: 'center',
                },
              })
            )
          : React.createElement(
              'svg',
              {
                width: '24',
                height: '28',
                viewBox: '0 0 24 28',
                fill: 'none',
                xmlns: 'http://www.w3.org/2000/svg',
              },
              React.createElement(
                'defs',
                null,
                React.createElement(
                  'linearGradient',
                  { id: 'cyanGlassCursorGrad', x1: '2', y1: '2', x2: '20', y2: '24', gradientUnits: 'userSpaceOnUse' },
                  React.createElement('stop', { offset: '0%', stopColor: 'rgba(224, 252, 255, 0.82)' }),
                  React.createElement('stop', { offset: '48%', stopColor: 'rgba(103, 232, 249, 0.46)' }),
                  React.createElement('stop', { offset: '100%', stopColor: 'rgba(6, 182, 212, 0.34)' })
                ),
                React.createElement(
                  'linearGradient',
                  { id: 'cyanGlassStroke', x1: '2', y1: '2', x2: '18', y2: '24', gradientUnits: 'userSpaceOnUse' },
                  React.createElement('stop', { offset: '0%', stopColor: 'rgba(255, 255, 255, 0.95)' }),
                  React.createElement('stop', { offset: '60%', stopColor: 'rgba(165, 243, 252, 0.85)' }),
                  React.createElement('stop', { offset: '100%', stopColor: 'rgba(34, 211, 238, 0.75)' })
                )
              ),
              React.createElement('path', {
                d: 'M3 2.5L19.5 13.8C20.2 14.3 19.9 15.4 19 15.6L11.8 16.9L8.2 23.4C7.7 24.2 6.5 24 6.3 23.1L2.2 3.8C2 2.9 2.3 2 3 2.5Z',
                fill: 'url(#cyanGlassCursorGrad)',
                stroke: 'url(#cyanGlassStroke)',
                strokeWidth: '1.4',
                strokeLinejoin: 'round',
              }),
              React.createElement('path', {
                d: 'M4.6 5.2L6.6 15.8L9.1 12.2L14.4 11.4L4.6 5.2Z',
                fill: 'rgba(255, 255, 255, 0.35)',
              })
            )
      )
    );
  }

  // =========================================================================
  // 5. Semantic UI Motion Components (Renamed Classes)
  // =========================================================================

  /** .NavBar — liquid glass navigation bar wrapper (pass any children/layout) */
  function NavBar({ image, backdropImage, label = 'Primary navigation', links, children, dragWithin, className = '', style }) {
    const dragged = useRef(false);
    const bgRef = backdropImage || image;

    return React.createElement(
      LiquidGlass,
      {
        role: dragWithin ? 'group' : undefined,
        backdropImage: bgRef,
        dragWithin,
        waveOnHover: false,
        onPointerDownCapture: () => { dragged.current = false; },
        onDragStart: () => { dragged.current = true; },
        onClickCapture: (event) => {
          if (dragged.current && event.detail > 0) {
            event.preventDefault();
            event.stopPropagation();
          }
        },
        borderRadius: '999px',
        frost: 0,
        edgeHighlight: 0.22,
        shadowIntensity: 'xs',
        bevel: 0.24,
        refraction: 1.25,
        className: `NavBar pointer-events-auto isolate max-w-full rounded-full ${className}`.trim(),
        style,
      },
      children
        ? React.createElement('nav', { 'aria-label': label }, children)
        : React.createElement(
            'nav',
            { 'aria-label': label },
            React.createElement(
              'ul',
              { className: 'relative flex flex-wrap justify-center gap-1.5 rounded-full p-2 sm:gap-2 sm:p-2.5' },
              (links || []).map(({ href, label: linkLabel, icon }) =>
                React.createElement(
                  'li',
                  { key: href },
                  React.createElement(
                    PillBtn,
                    {
                      backdropImage: bgRef,
                      href,
                      icon,
                      className: 'min-h-11 px-4 text-sm sm:min-h-12 sm:px-6 sm:text-base',
                    },
                    linkLabel
                  )
                )
              )
            )
          )
    );
  }

  /** Base button with wave-on-hover + wavy letter physics */
  function GlassButtonBase({ children, icon, backdropImage, variant = 'pill', onClick, href, className = '', style }) {
    const [hovered, setHovered] = useState(false);
    const pointerRef = useRef(null);
    const reduced = useReducedMotion();
    const radius = variant === 'pill' ? '999px' : variant === 'round' ? '999px' : '16px';
    const semanticClass = variant === 'pill' ? 'PillBtn' : variant === 'round' ? 'RoundBtn' : 'RoundedBtn';
    const Wrapper = href ? 'a' : 'button';

    return React.createElement(
      motion.div,
      {
        whileHover: reduced ? undefined : { scale: 1.045 },
        whileTap: reduced ? undefined : { scale: 0.94 },
        className: `inline-block ${semanticClass}`.trim(),
        onPointerEnter: (e) => {
          pointerRef.current = { x: e.clientX, y: e.clientY };
          setHovered(true);
        },
        onPointerMove: (e) => {
          pointerRef.current = { x: e.clientX, y: e.clientY };
        },
        onPointerLeave: () => {
          pointerRef.current = null;
          setHovered(false);
        },
      },
      React.createElement(
        LiquidGlass,
        {
          backdropImage,
          borderRadius: radius,
          bevel: 0.22,
          refraction: 1.2,
          frost: 0,
          edgeHighlight: 0.7,
          shadowIntensity: 'sm',
          glowIntensity: 'xs',
          waveOnHover: true,
        },
        React.createElement(
          Wrapper,
          {
            type: href ? undefined : 'button',
            href,
            onClick,
            className: `flex cursor-pointer items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white transition-colors ${className}`.trim(),
            style: { borderRadius: radius, textShadow: '0 1px 8px rgba(10, 15, 28, 0.5)', ...style },
          },
          icon,
          typeof children === 'string'
            ? React.createElement(WavyText, { text: children, hovered, pointer: pointerRef, amplitude: 0.8 })
            : children
        )
      )
    );
  }

  /** .PillBtn — pill shaped button */
  function PillBtn(props) {
    return React.createElement(GlassButtonBase, { ...props, variant: 'pill' });
  }

  /** .RoundedBtn — rounded corner button */
  function RoundedBtn(props) {
    return React.createElement(GlassButtonBase, { ...props, variant: 'rounded' });
  }

  /** .RoundBtn — morphing circular button (e.g. Field notes) */
  const searchGlyph =
    'M 13 5 C 17.4 5 21 8.6 21 13 C 21 17.4 17.4 21 13 21 C 8.6 21 5 17.4 5 13 C 5 8.6 8.6 5 13 5 Z M 19 19 L 27 27';

  function RoundBtn({ backdropImage, label = 'Field notes', className = '', children }) {
    const [open, setOpen] = useState(false);
    const reduced = useReducedMotion();
    const width = reduced
      ? open ? 240 : 64
      : open ? [null, 64, 252, 240] : [null, 252, 58, 64];
    const height = reduced ? 64 : open ? [null, 70, 60, 64] : [null, 58, 68, 64];
    return React.createElement(
      motion.button,
      {
        type: 'button',
        'aria-pressed': open,
        'aria-label': label,
        onClick: () => setOpen((value) => !value),
        onKeyDown: (event) => {
          if (event.key === 'Escape' && open) {
            event.preventDefault();
            setOpen(false);
          }
        },
        initial: false,
        animate: { width, height },
        transition: reduced
          ? { duration: 0 }
          : {
              duration: 0.68,
              times: open ? [0, 0.25, 0.78, 1] : [0, 0.22, 0.82, 1],
              ease: [0.27, 0.71, 0.26, 1],
            },
        whileHover: reduced ? undefined : { scale: 1.045 },
        whileTap: reduced ? undefined : { scale: 0.94 },
        className: `RoundBtn relative isolate block max-w-[calc(100vw-24px)] cursor-pointer overflow-hidden rounded-full text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${className}`.trim(),
      },
      React.createElement(
        'span',
        {
          'aria-hidden': 'true',
          className: 'pointer-events-none absolute inset-0',
          style: { clipPath: 'inset(0 round 999px)' },
        },
        React.createElement(LiquidGlass, {
          'aria-hidden': 'true',
          backdropImage,
          width: '100%',
          height: '100%',
          borderRadius: '999px',
          frost: 0,
          bevel: 0.21,
          refraction: 1.22,
          edgeHighlight: 0.46,
          style: { position: 'absolute', inset: 0, pointerEvents: 'none' },
        }),
        React.createElement(
          motion.span,
          {
            'aria-hidden': 'true',
            initial: false,
            animate: open
              ? { opacity: 0, scale: 1.14, filter: 'blur(10px)' }
              : { opacity: 1, scale: 1, filter: 'blur(0px)' },
            transition: reduced
              ? { duration: 0 }
              : { duration: 0.31, delay: open ? 0 : 0.23, ease: 'easeInOut' },
            className: 'pointer-events-none absolute inset-0 grid place-items-center',
          },
          React.createElement(
            'svg',
            { viewBox: '0 0 32 32', width: '26', height: '26', fill: 'none' },
            React.createElement('path', {
              d: searchGlyph,
              stroke: 'currentColor',
              strokeWidth: '2.25',
              strokeLinecap: 'round',
              strokeLinejoin: 'round',
            })
          )
        ),
        React.createElement(
          motion.span,
          {
            'aria-hidden': 'true',
            initial: false,
            animate: open
              ? { opacity: 1, scaleX: 1, filter: 'blur(0px)' }
              : { opacity: 0, scaleX: 0.7, filter: 'blur(9px)' },
            transition: reduced
              ? { duration: 0 }
              : { duration: open ? 0.35 : 0.24, delay: open ? 0.29 : 0, ease: 'easeInOut' },
            className: 'pointer-events-none absolute inset-y-0 left-3 right-4 flex origin-left items-center gap-3 text-left',
          },
          children ||
            React.createElement(
              React.Fragment,
              null,
              React.createElement(
                'span',
                { className: 'grid size-10 shrink-0 place-items-center rounded-[14px] bg-[#d3fae9]/20 ring-1 ring-inset ring-white/30' },
                React.createElement(
                  'svg',
                  { viewBox: '0 0 32 32', width: '20', height: '20', fill: 'none' },
                  React.createElement('path', {
                    d: 'M 3 25 L 13 9 L 17 15 L 22 7 L 29 25 Z M 11 19 L 17 22',
                    stroke: 'currentColor',
                    strokeWidth: '2.25',
                    strokeLinecap: 'round',
                    strokeLinejoin: 'round',
                  })
                )
              ),
              React.createElement(
                'span',
                {
                  className: 'min-w-0 truncate whitespace-nowrap text-xl font-semibold tracking-tight',
                  style: { textShadow: '0 1px 6px #071923' },
                },
                label
              )
            )
        )
      )
    );
  }

  /** .HamBtn (.HamBtnOff / .HamBtnOn) — circle button with animated wavy hamburger icon */
  function HamBtn({ backdropImage, onToggle, className = '' }) {
    const [open, setOpen] = useState(false);
    const reduced = useReducedMotion();

    const topWavePath = 'M 5 13 C 8.25 9.2, 11.75 9.2, 15 13 C 18.25 16.8, 21.75 16.8, 25 13 C 27 10.6, 29 10.6, 31 13';
    const bottomWavePath = 'M 5 23 C 8.25 19.2, 11.75 19.2, 15 23 C 18.25 26.8, 21.75 26.8, 25 23 C 27 20.6, 29 20.6, 31 23';
    const diagFullPath = 'M 8 8 C 13 13, 16 16, 18 18 C 20 20, 23 23, 25 25 C 26 26, 27 27, 28 28';
    const diagTopRight = 'M 28 8 L 21.2 14.8';
    const diagBottomLeft = 'M 14.8 21.2 L 8 28';

    const handleClick = () => {
      setOpen((prev) => {
        const next = !prev;
        onToggle?.(next);
        return next;
      });
    };

    const transition = reduced ? { duration: 0 } : { duration: 0.48, ease: [0.22, 1, 0.36, 1] };
    const stateClass = open ? 'HamBtnOn' : 'HamBtnOff';

    return React.createElement(
      motion.div,
      {
        whileHover: reduced ? undefined : { scale: 1.045 },
        whileTap: reduced ? undefined : { scale: 0.94 },
        className: `inline-block RoundBtn HamBtn ${stateClass} ${className}`.trim(),
      },
      React.createElement(
        LiquidGlass,
        {
          backdropImage,
          width: '56px',
          height: '56px',
          borderRadius: '999px',
          bevel: 0.22,
          refraction: 1.2,
          frost: 0,
          edgeHighlight: 0.46,
          shadowIntensity: 'sm',
          glowIntensity: 'xs',
          waveOnHover: true,
        },
        React.createElement(
          'button',
          {
            type: 'button',
            onClick: handleClick,
            'aria-expanded': open,
            'aria-label': open ? 'Close menu' : 'Open menu',
            className: 'flex h-full w-full cursor-pointer items-center justify-center rounded-full text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white',
            style: { filter: 'drop-shadow(0 1px 6px rgba(10, 15, 28, 0.45))' },
          },
          React.createElement(
            motion.svg,
            {
              viewBox: '0 0 36 36',
              width: '26',
              height: '26',
              fill: 'none',
              stroke: 'currentColor',
              strokeWidth: '2.25',
              strokeLinecap: 'round',
              strokeLinejoin: 'round',
              'aria-hidden': 'true',
              initial: false,
              animate: { rotate: open ? -16 : 0 },
              transition,
            },
            React.createElement(motion.path, {
              initial: false,
              animate: { d: open ? diagFullPath : topWavePath },
              transition,
            }),
            React.createElement(motion.path, {
              initial: false,
              animate: { d: bottomWavePath, opacity: open ? 0 : 1, scaleX: open ? 0.65 : 1 },
              style: { originX: '18px', originY: '23px' },
              transition: reduced
                ? { duration: 0 }
                : { duration: open ? 0.22 : 0.36, delay: open ? 0 : 0.14, ease: [0.22, 1, 0.36, 1] },
            }),
            React.createElement(motion.path, {
              d: diagTopRight,
              initial: false,
              animate: { pathLength: open ? 1 : 0, opacity: open ? 1 : 0 },
              transition: reduced
                ? { duration: 0 }
                : { duration: open ? 0.36 : 0.2, delay: open ? 0.12 : 0, ease: [0.22, 1, 0.36, 1] },
            }),
            React.createElement(motion.path, {
              d: diagBottomLeft,
              initial: false,
              animate: { pathLength: open ? 1 : 0, opacity: open ? 1 : 0 },
              transition: reduced
                ? { duration: 0 }
                : { duration: open ? 0.36 : 0.2, delay: open ? 0.12 : 0, ease: [0.22, 1, 0.36, 1] },
            })
          )
        )
      )
    );
  }

  /** .CardDrag — draggable liquid glass card (accepts arbitrary children OR badge/title/description) */
  function CardDrag({ backdropImage, dragWithin, badge, title, description, children, className = '', style }) {
    const [hovered, setHovered] = useState(false);
    const pointerRef = useRef(null);

    return React.createElement(
      LiquidGlass,
      {
        backdropImage,
        dragWithin,
        borderRadius: '32px',
        bevel: 0.18,
        refraction: 1.2,
        frost: 1.5,
        edgeHighlight: 1,
        shadowIntensity: 'lg',
        glowIntensity: 'md',
        className: `CardDrag w-full max-w-sm ${className}`.trim(),
        style,
        onPointerEnter: (e) => {
          pointerRef.current = { x: e.clientX, y: e.clientY };
          setHovered(true);
        },
        onPointerMove: (e) => {
          pointerRef.current = { x: e.clientX, y: e.clientY };
        },
        onPointerLeave: () => {
          pointerRef.current = null;
          setHovered(false);
        },
      },
      children
        ? (typeof children === 'function' ? children({ hovered, pointerRef, WavyText }) : children)
        : React.createElement(
            'div',
            {
              className: 'relative z-10 flex flex-col gap-3 p-7 text-white',
              style: { textShadow: '0 2px 16px rgba(10, 15, 28, 0.45)' },
            },
            badge
              ? React.createElement(
                  'span',
                  { className: 'inline-flex w-fit items-center rounded-full border border-white/30 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-[0.2em] uppercase text-white/95' },
                  React.createElement(WavyText, { text: badge, hovered, pointer: pointerRef, amplitude: 0.8 })
                )
              : null,
            title
              ? React.createElement(
                  'h2',
                  { className: 'text-2xl font-bold tracking-tight text-white' },
                  React.createElement(WavyText, { text: title, hovered, pointer: pointerRef, amplitude: 1.4 })
                )
              : null,
            description
              ? React.createElement(
                  'p',
                  { className: 'BodyText text-sm leading-relaxed text-white/90' },
                  React.createElement(WavyText, { text: description, hovered, pointer: pointerRef, amplitude: 0.85 })
                )
              : null
          )
    );
  }

  /** .CardNormal — non-draggable liquid glass card (same wave & hover visuals as .CardDrag) */
  function CardNormal({ backdropImage, badge, title, description, children, className = '', style }) {
    const [hovered, setHovered] = useState(false);
    const pointerRef = useRef(null);

    return React.createElement(
      LiquidGlass,
      {
        backdropImage,
        draggable: false,
        borderRadius: '32px',
        bevel: 0.18,
        refraction: 1.2,
        frost: 1.5,
        edgeHighlight: 1,
        shadowIntensity: 'lg',
        glowIntensity: 'md',
        className: `CardNormal w-full max-w-sm ${className}`.trim(),
        style,
        onPointerEnter: (e) => {
          pointerRef.current = { x: e.clientX, y: e.clientY };
          setHovered(true);
        },
        onPointerMove: (e) => {
          pointerRef.current = { x: e.clientX, y: e.clientY };
        },
        onPointerLeave: () => {
          pointerRef.current = null;
          setHovered(false);
        },
      },
      children
        ? (typeof children === 'function' ? children({ hovered, pointerRef, WavyText }) : children)
        : React.createElement(
            'div',
            {
              className: 'relative z-10 flex flex-col gap-3 p-7 text-white',
              style: { textShadow: '0 2px 16px rgba(10, 15, 28, 0.45)' },
            },
            badge
              ? React.createElement(
                  'span',
                  { className: 'inline-flex w-fit items-center rounded-full border border-white/30 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-[0.2em] uppercase text-white/95' },
                  React.createElement(WavyText, { text: badge, hovered, pointer: pointerRef, amplitude: 0.8 })
                )
              : null,
            title
              ? React.createElement(
                  'h2',
                  { className: 'text-2xl font-bold tracking-tight text-white' },
                  React.createElement(WavyText, { text: title, hovered, pointer: pointerRef, amplitude: 1.4 })
                )
              : null,
            description
              ? React.createElement(
                  'p',
                  { className: 'BodyText text-sm leading-relaxed text-white/90' },
                  React.createElement(WavyText, { text: description, hovered, pointer: pointerRef, amplitude: 0.85 })
                )
              : null
          )
    );
  }

    /** .CardImg — image card with wavy clip-path & zoom hover */
  function CardImg({ backdropImage, src, alt = '', caption, children, className = '' }) {
    const [hovered, setHovered] = useState(false);
    const reduced = useReducedMotion();
    const clipId = 'img-clip-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const { boxRef, pathRef } = useWaveClipPath(hovered, reduced);

    return React.createElement(
      'div',
      {
        className: `CardImg w-full max-w-xs ${className}`.trim(),
        style: { width: '100%', height: '100%' },
        onPointerEnter: () => setHovered(true),
        onPointerLeave: () => setHovered(false),
      },
      React.createElement(
        'svg',
        { 'aria-hidden': 'true', width: '0', height: '0', style: { position: 'absolute', pointerEvents: 'none' } },
        React.createElement(
          'defs',
          null,
          React.createElement(
            'clipPath',
            { id: clipId, clipPathUnits: 'userSpaceOnUse' },
            React.createElement('path', { ref: pathRef })
          )
        )
      ),
      React.createElement(
        LiquidGlass,
        {
          backdropImage,
          width: '100%',
          height: '100%',
          borderRadius: '28px',
          bevel: 0.16,
          refraction: 1.15,
          frost: 0,
          edgeHighlight: 0.85,
          shadowIntensity: 'md',
          glowIntensity: 'sm',
          waveOnHover: true,
          className: 'w-full p-2.5',
          style: { boxSizing: 'border-box' },
        },
        React.createElement(
          'div',
          {
            ref: boxRef,
            'data-convex-lens': 'true',
            className: 'overflow-hidden transform-gpu',
            style: {
              position: 'relative',
              width: '100%',
              height: '100%',
              overflow: 'hidden',
              borderRadius: '20px',
              clipPath: hovered && !reduced ? `url(#${clipId})` : undefined,
              WebkitClipPath: hovered && !reduced ? `url(#${clipId})` : undefined,
            },
          },
          React.createElement(motion.img, {
            src,
            alt,
            draggable: false,
            className: 'h-44 w-full object-cover',
            animate: { scale: !reduced && hovered ? 1.07 : 1 },
            transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
            style: {
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
            },
          })
        ),
        children ||
          (caption
            ? React.createElement(
                'p',
                {
                  className: 'BodyText px-2 pt-2.5 pb-1 text-center text-xs font-medium tracking-wide text-white/90',
                  style: { textShadow: '0 1px 8px rgba(10, 15, 28, 0.5)' },
                },
                caption
              )
            : null)
      )
    );
  }

  /** .CardImgTxt — image card with wavy subtitle + title that swaps to hoverLabel */
  function CardImgTxt({
    backdropImage,
    src,
    alt = '',
    title = 'COBBLED STREET',
    subtitle = '',
    hoverLabel = 'VIEW MORE >>',
    children,
    className = '',
  }) {
    const [hovered, setHovered] = useState(false);
    const reduced = useReducedMotion();
    const clipId = 'img-overlay-clip-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const { boxRef, pathRef } = useWaveClipPath(hovered, reduced);

    function renderWaveLine(text, startIndex = 0) {
      let charIndex = startIndex;
      const words = String(text ?? '').split(' ');
      return words.map((word, wIdx) =>
        React.createElement(
          'span',
          {
            key: wIdx,
            style: { display: 'inline-block', whiteSpace: 'nowrap' },
          },
          word.split('').map((char) => {
            const idx = charIndex++;
            return React.createElement(
              motion.span,
              {
                key: idx,
                className: 'inline-block will-change-transform',
                style: { display: 'inline-block', willChange: 'transform' },
                initial: reduced ? { opacity: 1 } : { opacity: 0, x: 10, y: 14 },
                animate: { opacity: 1, x: 0, y: 0 },
                transition: reduced
                  ? { duration: 0 }
                  : { duration: 0.65, ease: [0.22, 1, 0.36, 1], delay: idx * 0.025 },
              },
              char
            );
          }),
          wIdx < words.length - 1 ? '\u00A0' : null
        )
      );
    }

    const subCharCount = subtitle ? subtitle.replace(/\s+/g, '').length : 0;

    return React.createElement(
      'div',
      {
        className: `CardImgTxt w-full max-w-xs ${className}`.trim(),
        style: { width: '100%', height: '100%' },
        onPointerEnter: () => setHovered(true),
        onPointerLeave: () => setHovered(false),
      },
      React.createElement(
        'svg',
        { 'aria-hidden': 'true', width: '0', height: '0', style: { position: 'absolute', pointerEvents: 'none' } },
        React.createElement(
          'defs',
          null,
          React.createElement(
            'clipPath',
            { id: clipId, clipPathUnits: 'userSpaceOnUse' },
            React.createElement('path', { ref: pathRef })
          )
        )
      ),
      React.createElement(
        LiquidGlass,
        {
          backdropImage,
          width: '100%',
          height: '100%',
          borderRadius: '28px',
          bevel: 0.16,
          refraction: 1.15,
          frost: 0,
          edgeHighlight: 0.85,
          shadowIntensity: 'md',
          glowIntensity: 'sm',
          waveOnHover: true,
          className: 'w-full p-2.5',
          style: { boxSizing: 'border-box' },
        },
        React.createElement(
          'div',
          {
            ref: boxRef,
            'data-convex-lens': 'true',
            className: 'relative overflow-hidden transform-gpu',
            style: {
              position: 'relative',
              width: '100%',
              height: '100%',
              overflow: 'hidden',
              borderRadius: '20px',
              clipPath: hovered && !reduced ? `url(#${clipId})` : undefined,
              WebkitClipPath: hovered && !reduced ? `url(#${clipId})` : undefined,
            },
          },
          React.createElement(motion.img, {
            src,
            alt,
            draggable: false,
            className: 'h-44 w-full object-cover',
            animate: { scale: !reduced && hovered ? 1.07 : 1 },
            transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
            style: {
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
              WebkitMaskImage: hovered
                ? 'linear-gradient(to bottom, rgba(0,0,0,1) 65%, rgba(0,0,0,0.35) 100%)'
                : 'linear-gradient(to bottom, rgba(0,0,0,1) 100%, rgba(0,0,0,1) 100%)',
              maskImage: hovered
                ? 'linear-gradient(to bottom, rgba(0,0,0,1) 65%, rgba(0,0,0,0.35) 100%)'
                : 'linear-gradient(to bottom, rgba(0,0,0,1) 100%, rgba(0,0,0,1) 100%)',
            },
          }),
          children ||
            React.createElement(
              'div',
              {
                className: 'pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-start px-4 pb-3.5',
                style: {
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  zIndex: 2,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  justifyContent: 'flex-end',
                  pointerEvents: 'none',
                  textShadow: '0 2px 12px rgba(10, 15, 28, 0.65)',
                },
              },
              hovered
                ? React.createElement(
                    'span',
                    {
                      key: `hover-${hoverLabel}`,
                      'aria-label': hoverLabel,
                      className: 'text-sm font-bold tracking-[0.22em] uppercase text-white',
                      style: {
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignContent: 'flex-end',
                        minHeight: '2.2em',
                        color: '#fff',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                      },
                    },
                    renderWaveLine(hoverLabel, 0)
                  )
                : React.createElement(
                    React.Fragment,
                    null,
                    subtitle
                      ? React.createElement(
                          'span',
                          {
                            key: `sub-${subtitle}`,
                            className: 'prj-card-sub',
                            style: {
                              display: 'flex',
                              flexWrap: 'wrap',
                              color: 'rgba(235, 250, 255, 0.92)',
                              fontWeight: 600,
                            },
                          },
                          renderWaveLine(subtitle, 0)
                        )
                      : null,
                    React.createElement(
                      'span',
                      {
                        key: `title-${title}`,
                        'aria-label': title,
                        className: 'text-sm font-bold tracking-[0.22em] uppercase text-white',
                        style: {
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignContent: 'flex-end',
                          color: '#fff',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                        },
                      },
                      renderWaveLine(title, subCharCount)
                    )
                  )
            )
        )
      )
    );
  }


  /** .ToggleVert — vertical liquid glass toggle switch with bounce physics */
  function ToggleVert({ backdropImage, defaultOn = true, onToggle, className = '' }) {
    const [isOn, setIsOn] = useState(defaultOn);
    const [circleHovered, setCircleHovered] = useState(false);
    const [tint, setTint] = useState(defaultOn ? 0.42 : 0);
    const reduced = useReducedMotion();
    const circleRef = useRef(null);
    const pointerRef = useRef(null);

    const checkCircleHover = () => {
      const p = pointerRef.current;
      const el = circleRef.current;
      if (!p || !el) {
        setCircleHovered(false);
        return;
      }
      const r = el.getBoundingClientRect();
      setCircleHovered(p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom);
    };

    useEffect(() => {
      const target = isOn ? 0.42 : 0;
      if (reduced) {
        setTint(target);
        return;
      }
      let raf = 0;
      const start = performance.now();
      const from = tint;
      const duration = 300;
      function step(now) {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        setTint(from + (target - from) * eased);
        if (t < 1) raf = requestAnimationFrame(step);
      }
      raf = requestAnimationFrame(step);
      return () => cancelAnimationFrame(raf);
    }, [isOn, reduced]);

    const bounce = { duration: 1.2, ease: bounceEase };
    const spring = { type: 'spring', stiffness: 700, damping: 30 };

    const handleClick = () => {
      setIsOn((prev) => {
        const next = !prev;
        onToggle?.(next);
        return next;
      });
    };

    return React.createElement(
      'div',
      {
        role: 'switch',
        tabIndex: 0,
        'aria-checked': isOn,
        'aria-label': 'Toggle switch',
        onClick: handleClick,
        onKeyDown: (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleClick();
          }
        },
        onPointerMove: (e) => {
          pointerRef.current = { x: e.clientX, y: e.clientY };
          checkCircleHover();
        },
        onPointerLeave: () => {
          pointerRef.current = null;
          setCircleHovered(false);
        },
        className: `ToggleVert cursor-pointer rounded-[50px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${className}`.trim(),
      },
      React.createElement(
        LiquidGlass,
        {
          backdropImage,
          width: '100px',
          height: '220px',
          borderRadius: '50px',
          bevel: 0.22,
          refraction: 1.2,
          frost: 1,
          edgeHighlight: 0.55,
          shadowIntensity: 'md',
          glowIntensity: 'sm',
          waveOnHover: false,
          style: { padding: '10px', display: 'flex', alignItems: 'flex-start', cursor: 'pointer' },
        },
        React.createElement(
          motion.div,
          {
            ref: circleRef,
            initial: false,
            animate: { y: isOn ? 0 : 120 },
            transition: reduced ? { duration: 0 } : isOn ? spring : bounce,
            onUpdate: checkCircleHover,
            style: { willChange: 'transform' },
          },
          React.createElement(LiquidGlass, {
            backdropImage,
            width: '80px',
            height: '80px',
            borderRadius: '40px',
            bevel: 0.28,
            refraction: 1.35,
            frost: 0,
            edgeHighlight: 0.95,
            tint,
            shadowIntensity: 'md',
            glowIntensity: 'sm',
            waveOnHover: true,
            forceHover: circleHovered,
          })
        )
      )
    );
  }

  /** .HeadingOne — animated heading with wave reveal & convex lens hover */
  function HeadingOne({ text, children, className = '', style }) {
    const content = typeof text === 'string' ? text : typeof children === 'string' ? children : '';
    if (content) {
      return React.createElement(WaveHeaderReveal, {
        text: content,
        as: 'h1',
        className: `text-center text-4xl font-bold tracking-tight text-white sm:text-5xl ${className}`.trim(),
        style,
      });
    }
    return React.createElement(
      'h1',
      {
        'data-convex-lens': 'true',
        className: `HeadingOne text-center text-4xl font-bold tracking-tight text-white sm:text-5xl ${className}`.trim(),
        style: { textShadow: '0 4px 24px rgba(10, 15, 28, 0.45)', ...style },
      },
      children
    );
  }

  /** .Subtitle — animated subtitle lines with wave reveal & convex lens hover */
  function Subtitle({ lines, children, className = '', style }) {
    if (Array.isArray(lines)) {
      return React.createElement(
        'div',
        {
          'data-convex-lens': 'true',
          className: `Subtitle flex flex-col items-center gap-1 text-center text-sm text-white/90 sm:text-base ${className}`.trim(),
          style: { textShadow: '0 2px 14px rgba(10, 15, 28, 0.45)', ...style },
        },
        lines.map((line, lIdx) =>
          React.createElement(
            'p',
            { key: lIdx, 'aria-label': line },
            line.split(' ').map((word, wIdx) =>
              React.createElement(
                'span',
                { key: wIdx, className: 'inline-block whitespace-nowrap', 'aria-hidden': 'true' },
                word.split('').map((char, cIdx) => {
                  const idx = lIdx * 40 + wIdx * 6 + cIdx;
                  return React.createElement(
                    motion.span,
                    {
                      key: cIdx,
                      className: 'inline-block will-change-transform',
                      initial: { opacity: 0, x: 14, y: 24 },
                      animate: { opacity: 1, x: 0, y: 0 },
                      transition: {
                        duration: 1.15,
                        ease: [0.22, 1, 0.36, 1],
                        delay: 0.25 + idx * 0.015,
                      },
                    },
                    char
                  );
                }),
                wIdx < line.split(' ').length - 1 ? '\u00A0' : null
              )
            )
          )
        )
      );
    }
    return React.createElement(
      'div',
      {
        'data-convex-lens': 'true',
        className: `Subtitle text-center text-sm text-white/90 sm:text-base ${className}`.trim(),
        style: { textShadow: '0 2px 14px rgba(10, 15, 28, 0.45)', ...style },
      },
      children
    );
  }

  /** .BodyText — body text wrapper with convex lens hover */
  function BodyText({ children, className = '', style }) {
    return React.createElement(
      'p',
      {
        'data-convex-lens': 'true',
        className: `BodyText ${className}`.trim(),
        style,
      },
      children
    );
  }

  // Expose unified API on window.LiquidUI
  global.LiquidUI = {
    // Core optics & wave primitives
    LiquidGlass,
    WavyText,
    WavyLetter,
    WaveHeaderReveal,
    useWaveClipPath,
    ConvexLensCursor,
    LiquidGlassCursor,
    // Renamed UI components (unified animations, versatile content/layout)
    PillBtn,
    RoundBtn,
    RoundedBtn,
    CardDrag,
    CardNormal,
    CardImg,
    CardImgTxt,
    ToggleVert,
    NavBar,
    HeadingOne,
    BodyText,
    Subtitle,
    HamBtn,
  };
})(window);
