import * as THREE from 'three';

/**
 * Creates an animated GLSL Northern Lights (Aurora Borealis) ribbon in the night sky.
 */
export function createAuroraBorealis() {
  const geometry = new THREE.PlaneGeometry(96, 22, 96, 24);

  // Curve the aurora ribbon gently across the northern horizon
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const zCurve = Math.sin(x * 0.055) * 6.5 - (x * x) * 0.004;
    pos.setZ(i, zCurve);
  }
  geometry.computeVertexNormals();

  const uniforms = {
    uTime: { value: 0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uTime;

      void main() {
        vUv = uv;
        vec3 p = position;
        p.z += sin(p.x * 0.14 + uTime * 0.65) * 1.4;
        p.y += cos(p.x * 0.09 - uTime * 0.4) * 0.8;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uTime;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        float curtain1 = noise(vec2(vUv.x * 7.5 + uTime * 0.08, vUv.y * 1.8 - uTime * 0.05));
        float curtain2 = noise(vec2(vUv.x * 13.0 - uTime * 0.11, vUv.y * 2.4 + uTime * 0.04));
        float ribbons = smoothstep(0.32, 0.82, curtain1 * 0.65 + curtain2 * 0.45);

        // Soft vertical and horizontal edge fade
        float verticalFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
        float horizontalFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);

        vec3 emerald = vec3(0.14, 0.92, 0.64);
        vec3 teal = vec3(0.16, 0.68, 0.95);
        vec3 violet = vec3(0.58, 0.32, 0.95);

        vec3 col = mix(emerald, teal, vUv.y * 0.8);
        col = mix(col, violet, smoothstep(0.55, 0.95, vUv.y) * 0.75);

        float alpha = ribbons * verticalFade * horizontalFade * 0.38;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(0, 22, -36);
  return { mesh, uniforms };
}

/**
 * Creates ground-level specular snow micro-sparkles that glint softly over time.
 */
export function createSnowGlitter(getGroundHeight, count = 750) {
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const r = 3.5 + Math.random() * 28;
    const angle = Math.random() * Math.PI * 2;
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    positions[i * 3] = x;
    positions[i * 3 + 1] = getGroundHeight(x, z) + 0.08;
    positions[i * 3 + 2] = z;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const uniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aPhase;
      varying float vPhase;
      uniform float uTime;
      uniform float uPixelRatio;

      void main() {
        vPhase = aPhase;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float glint = 0.5 + 0.5 * sin(uTime * 3.2 + aPhase * 5.0);
        gl_PointSize = (10.0 + glint * 14.0) * uPixelRatio / max(1.0, -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vPhase;
      uniform float uTime;

      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float dist = length(c);
        if (dist > 0.5) discard;

        float sparkle = pow(max(0.0, sin(uTime * 2.8 + vPhase * 7.0)), 6.0);
        float core = smoothstep(0.5, 0.05, dist);
        vec3 col = mix(vec3(0.75, 0.9, 1.0), vec3(1.0, 0.95, 0.78), fract(vPhase));
        gl_FragColor = vec4(col, core * (0.12 + sparkle * 0.88));
      }
    `,
  });

  const points = new THREE.Points(geometry, material);
  return { points, uniforms };
}
