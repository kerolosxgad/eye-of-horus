import { useFrame, useLoader } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { BackSide, AdditiveBlending, SRGBColorSpace, TextureLoader, Vector3, type Group, type ShaderMaterial } from 'three';
import { gstime, jday, sunPos } from 'satellite.js';
import { eciToScene } from './frame.ts';

const tex = (name: string) => `${import.meta.env.BASE_URL}textures/${name}`;

/** Unit vector from the Earth towards the Sun, in scene coordinates. */
function sunDirection(date: Date, out: Vector3) {
  const { rsun } = sunPos(jday(date));
  const v = [0, 0, 0];
  eciToScene(rsun.x, rsun.y, rsun.z, v, 0, 1);
  return out.set(v[0], v[1], v[2]).normalize();
}

const earthVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vUv = uv;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vPosW = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const earthFragment = /* glsl */ `
  uniform sampler2D dayMap;
  uniform sampler2D nightMap;
  uniform sampler2D specMap;
  uniform vec3 sunDir;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vec3 n = normalize(vNormalW);
    vec3 viewDir = normalize(cameraPosition - vPosW);
    float cosSun = dot(n, sunDir);
    float day = smoothstep(-0.12, 0.18, cosSun);

    vec3 dayColor = texture2D(dayMap, vUv).rgb * (0.16 + 0.88 * max(cosSun, 0.0));
    vec3 lights = texture2D(nightMap, vUv).rgb;
    vec3 nightColor = lights * vec3(1.0, 0.82, 0.55) * 1.6 + texture2D(dayMap, vUv).rgb * 0.025;
    vec3 color = mix(nightColor, dayColor, day);

    // Sun glint on the oceans.
    vec3 h = normalize(sunDir + viewDir);
    float spec = pow(max(dot(n, h), 0.0), 120.0) * texture2D(specMap, vUv).r * day;
    color += vec3(1.0, 0.92, 0.78) * spec * 0.35;

    // Thin blue haze at the limb, stronger on the day side.
    float rim = pow(1.0 - max(dot(n, viewDir), 0.0), 3.0);
    color += vec3(0.32, 0.62, 1.0) * rim * (0.12 + 0.6 * day);

    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const atmosphereVertex = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vPosW = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const atmosphereFragment = /* glsl */ `
  uniform vec3 sunDir;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vec3 n = normalize(vNormalW);
    vec3 viewDir = normalize(cameraPosition - vPosW);
    // Rendered on the back faces: d is 0 at the shell's outline and about -0.3 at the Earth's limb.
    // Peak just outside the limb and fade to nothing at the outline, so there is no hard edge.
    float d = dot(n, viewDir);
    float edge = 2.2 * smoothstep(0.0, -0.22, d) * pow(clamp(1.0 + d, 0.0, 1.0), 6.0);
    float lit = 0.25 + 0.75 * smoothstep(-0.35, 0.45, dot(n, sunDir));
    gl_FragColor = vec4(vec3(0.3, 0.6, 1.0) * edge * lit, 1.0);
    #include <colorspace_fragment>
  }
`;

/** The Earth, rotated by sidereal time inside the inertial scene, with day/night lighting from the real Sun. */
export function Earth() {
  const group = useRef<Group>(null);
  const earthMat = useRef<ShaderMaterial>(null);
  const [day, night, spec] = useLoader(TextureLoader, [
    tex('earth_atmos_2048.jpg'),
    tex('earth_lights_2048.png'),
    tex('earth_specular_2048.jpg'),
  ]);
  day.colorSpace = SRGBColorSpace;
  night.colorSpace = SRGBColorSpace;
  for (const t of [day, night, spec]) t.anisotropy = 8;

  const sunDir = useMemo(() => new Vector3(1, 0, 0), []);
  const uniforms = useMemo(
    () => ({ dayMap: { value: day }, nightMap: { value: night }, specMap: { value: spec }, sunDir: { value: sunDir } }),
    [day, night, spec, sunDir],
  );
  const atmosphereUniforms = useMemo(() => ({ sunDir: { value: sunDir } }), [sunDir]);

  useFrame(() => {
    const now = new Date();
    // Greenwich faces the sidereal angle; texture longitude 0 sits on the +x axis at rotation 0.
    if (group.current) group.current.rotation.y = gstime(now);
    sunDirection(now, sunDir);
  });

  return (
    <>
      <group ref={group}>
        <mesh>
          <sphereGeometry args={[1, 128, 64]} />
          <shaderMaterial ref={earthMat} uniforms={uniforms} vertexShader={earthVertex} fragmentShader={earthFragment} />
        </mesh>
      </group>
      <mesh scale={1.03}>
        <sphereGeometry args={[1, 96, 48]} />
        <shaderMaterial
          uniforms={atmosphereUniforms}
          vertexShader={atmosphereVertex}
          fragmentShader={atmosphereFragment}
          side={BackSide}
          blending={AdditiveBlending}
          transparent
          depthWrite={false}
        />
      </mesh>
    </>
  );
}
