export const KINETIC_ASCII_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const KINETIC_ASCII_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform sampler2D uGlyphAtlas;
  uniform sampler2D uCodeTex;
  uniform sampler2D uBrandTex;
  uniform sampler2D uMaskTex;
  uniform sampler2D uEasterTex;

  uniform vec2 uResolution;
  uniform vec2 uGridSize;
  uniform vec2 uPointer;
  uniform float uTime;
  uniform float uReducedMotion;
  uniform float uScrollExit;
  uniform float uBrandLen;
  uniform float uCodeRows;
  uniform float uCodeCols;
  uniform float uMaskScale;
  uniform vec2 uMaskCenter;
  uniform vec4 uEasterRects[3];   // x: startCol, y: row, z: phraseIdx, w: phraseLen
  uniform vec2 uEasterMeta;       // x: texWidth, y: texHeight
  uniform float uEasterAlphas[3]; // 0..1 smooth fade envelope per slot

  // Deterministic 2D hash
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  // Smooth value noise for organic low-frequency character mutation
  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float sampleGlyph(float glyphIndex, vec2 cellUv) {
    float idx = clamp(floor(glyphIndex + 0.5), 0.0, 95.0);
    float col = mod(idx, 16.0);
    float row = floor(idx / 16.0);
    // Flip Y for canvas top-left origin
    vec2 atlasUv = vec2(
      (col + cellUv.x) / 16.0,
      1.0 - (row + (1.0 - cellUv.y)) / 6.0
    );
    return texture2D(uGlyphAtlas, atlasUv).a;
  }

  void main() {
    // Subtle Convex Spherical Lens Warp (curved display bulge toward viewer, deepens slightly on scroll exit)
    vec2 centeredUv = vUv - 0.5;
    float r2 = dot(centeredUv, centeredUv);
    float lensStrength = mix(0.11 + uScrollExit * 0.055, 0.0, uReducedMotion);
    vec2 warpedUv = 0.5 + centeredUv * (1.0 - lensStrength * r2);

    vec2 gridCoord = warpedUv * uGridSize;
    vec2 cell = floor(gridCoord);
    vec2 cellUv = fract(gridCoord);
    vec2 cellCenterUv = (cell + 0.5) / uGridSize;

    // Aspect-corrected sampling of the 3D FBO emblem mask anchored at Golden Ratio focal point
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 maskUv = cellCenterUv - uMaskCenter;
    maskUv.x *= aspect;
    maskUv = maskUv / max(uMaskScale, 0.001) + 0.5;

    float maskLum = 0.0;
    if (maskUv.x >= 0.0 && maskUv.x <= 1.0 && maskUv.y >= 0.0 && maskUv.y <= 1.0) {
      maskLum = texture2D(uMaskTex, maskUv).r;
    }

    // Pointer magnetic proximity (aspect-corrected)
    vec2 pDiff = cellCenterUv - uPointer;
    pDiff.x *= aspect;
    float pointerDist = length(pDiff);
    float pointerGlow = exp(-pointerDist * pointerDist * 14.0) * (1.0 - uReducedMotion);

    // Subtle radial vignette focusing eye on central sculpture
    vec2 vDiff = (cellCenterUv - 0.5) * vec2(aspect * 0.72, 1.0);
    float vignette = clamp(1.0 - dot(vDiff, vDiff) * 1.15, 0.18, 1.0);

    // Ambient scrolling monospace stream (calm horizontal drift)
    float rowDir = mod(cell.y, 2.0) < 0.5 ? 1.0 : -1.0;
    float drift = uReducedMotion > 0.5 ? 0.0 : uTime * 1.4 * rowDir;
    float codeCol = mod(cell.x + floor(drift) + cell.y * 13.0, uCodeCols);
    float codeRow = mod(cell.y, uCodeRows);
    float ambientGlyph = texture2D(
      uCodeTex,
      vec2((codeCol + 0.5) / uCodeCols, (codeRow + 0.5) / uCodeRows)
    ).r * 255.0;

    // Kinetic brand glyph inside mask (low-frequency deterministic wave)
    float noiseField = valueNoise(cell * 0.16 + vec2(0.0, uTime * 0.18));
    float tick = uReducedMotion > 0.5
      ? 0.0
      : floor(uTime * 6.5 + noiseField * 4.5 + pointerGlow * 3.0);
    float brandPick = floor(hash21(cell + vec2(tick * 0.37, tick * 0.71)) * uBrandLen);
    float brandGlyph = texture2D(uBrandTex, vec2((brandPick + 0.5) / uBrandLen, 0.5)).r * 255.0;

    // Blend between ambient code stream & central 3D I2F logo kinetic mask
    float maskPresence = smoothstep(0.22, 0.72, maskLum);
    float chosenGlyph = maskPresence > 0.22 ? brandGlyph : ambientGlyph;

    // Occasional funny Easter-egg phrases (1 to 3 concurrent slots) gliding across the background grid
    float easterHit = 0.0;
    if (maskPresence < 0.25) {
      for (int s = 0; s < 3; s++) {
        float slotAlpha = uEasterAlphas[s];
        vec4 rect = uEasterRects[s];
        if (slotAlpha > 0.01 && abs(cell.y - rect.y) < 0.5) {
          float localCol = cell.x - floor(rect.x);
          if (localCol >= 0.0 && localCol < rect.w) {
            float eGlyph = texture2D(
              uEasterTex,
              vec2((localCol + 0.5) / uEasterMeta.x, (rect.z + 0.5) / uEasterMeta.y)
            ).r * 255.0;
            if (eGlyph > 0.5) {
              chosenGlyph = eGlyph;
              easterHit = max(easterHit, slotAlpha);
            }
          }
        }
      }
    }

    // Sample glyph alpha
    float glyphAlpha = sampleGlyph(chosenGlyph, cellUv);

    // Luminance tiers: Charcoal Silk (#131417), airy misty stream, clear Easter glow, crisp ivory (#ECEEF2)
    float ambientLum = (0.18 + pointerGlow * 0.26) * vignette;
    ambientLum = mix(ambientLum, 0.78, easterHit);
    float emblemLum = mix(0.32, 0.98, smoothstep(0.24, 0.80, maskLum));
    float finalLum = mix(ambientLum, emblemLum, maskPresence);

    vec3 bgColor = vec3(0.0745, 0.0784, 0.0902); // #131417 Charcoal Silk
    vec3 inkColor = mix(vec3(0.76, 0.79, 0.85), vec3(0.925, 0.933, 0.949), max(maskPresence, easterHit * 0.85));

    vec3 color = mix(bgColor, inkColor, clamp(glyphAlpha * finalLum, 0.0, 1.0));
    gl_FragColor = vec4(color, 1.0);
  }
`;
