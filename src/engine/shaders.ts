export const VOXEL_VERT = `
    attribute vec3 aColor;
    attribute float aAO;
    uniform float uTime;
    uniform vec3 uHoverCenter;
    uniform float uHoverRadius;
    uniform float uHoverActive;
    varying vec3 vColor;
    varying vec3 vNormal;
    varying vec3 vWorldPos;
    varying float vLocalY;
    varying float vAO;
    void main() {
        vColor = aColor;
        vNormal = normal;
        vLocalY = position.y;
        vAO = aAO;
        vec4 instPos = instanceMatrix * vec4(position, 1.0);
        vWorldPos = (modelMatrix * instPos).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * instPos;
    }
`;

export const VOXEL_FRAG = `
    precision highp float;
    uniform float uTime;
    uniform vec3 uHoverCenter;
    uniform float uHoverRadius;
    uniform float uHoverActive;
    varying vec3 vColor;
    varying vec3 vNormal;
    varying vec3 vWorldPos;
    varying float vLocalY;
    varying float vAO;
    void main() {
        float isTop = step(0.5, vNormal.y);
        float isBottom = step(0.5, -vNormal.y);
        // Side faces: subtle darkening only — no outlines at high density
        vec3 color = mix(vColor * 0.88, vColor, isTop);
        // Soft top-down light
        vec3 ld = normalize(vec3(0.15, 0.95, 0.20));
        float diff = max(dot(vNormal, ld), 0.0);
        color *= 0.82 + 0.18 * diff;
        // Gentle AO at column base (sides only)
        float ao = smoothstep(0.0, 0.30, vLocalY);
        color *= mix(mix(0.75, 0.95, ao), 1.0, isTop);
        // Neighbor AO: subtle shadow from taller neighbors
        color *= 1.0 - vAO * 0.18 * (1.0 - isTop * 0.8);
        // Hover: additive only — brighten hovered, leave rest untouched
        float hd = distance(vWorldPos.xz, uHoverCenter.xz);
        float inHov = smoothstep(uHoverRadius * 1.6, uHoverRadius * 0.2, hd);
        color *= 1.0 + inHov * uHoverActive * 0.12;
        // Solid opaque
        gl_FragColor = vec4(color, 1.0 - isBottom);
    }
`;
