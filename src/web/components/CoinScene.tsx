import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { ACESFilmicToneMapping, LatheGeometry, MeshStandardMaterial, Object3D, PMREMGenerator, Vector2, type Group, type InstancedMesh } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export const MOST_COINS = 1000;
const STACK = 20;
const RADIUS = 0.6;
const THICKNESS = 0.15;
const SPACING = 1.32;
const EYE_LEVEL = 2.5;

interface SceneProps { left: number; right: number; split: number; dark: boolean; /** Room kept free at the top for the amounts, in pixels. */ headroom: number }

/** Two piles of coins drawn to the same scale. `split` is where the right pile's area starts, from 0 to 1. */
export default function CoinScene({ left, right, split, dark, headroom }: SceneProps) {
  return (
    <Canvas
      aria-hidden="true" frameloop="demand" shadows="percentage" dpr={[1, 2]}
      camera={{ position: [0, 4.6, 15], fov: 26, near: 1, far: 50 }}
      gl={{ antialias: true, alpha: true, toneMapping: ACESFilmicToneMapping }}
      onCreated={({ camera }) => camera.lookAt(0, EYE_LEVEL, 0)}
    >
      <Lighting dark={dark} />
      <Piles left={left} right={right} split={split} headroom={headroom} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[40, 20]} />
        <shadowMaterial transparent opacity={dark ? 0.5 : 0.22} />
      </mesh>
    </Canvas>
  );
}

function Lighting({ dark }: { dark: boolean }) {
  const { gl, scene, invalidate } = useThree();
  useLayoutEffect(() => {
    const generator = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const target = generator.fromScene(room, 0.03);
    scene.environment = target.texture;
    return () => { scene.environment = null; target.dispose(); generator.dispose(); };
  }, [gl, scene]);
  useLayoutEffect(() => {
    scene.environmentIntensity = dark ? 0.75 : 0.95;
    invalidate();
  }, [dark, scene, invalidate]);
  return (
    <directionalLight
      position={[-5, 10, 6]} intensity={dark ? 2.6 : 2.2} color={dark ? '#ffe9bf' : '#fff6e2'} castShadow
      shadow-mapSize={[2048, 2048]} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={9} shadow-camera-bottom={-6} shadow-radius={5}
    />
  );
}

function Piles({ left, right, split, headroom }: Omit<SceneProps, 'dark'>) {
  const width = useThree(({ viewport, camera }) => viewport.getCurrentViewport(camera, [0, 1, 0]).width);
  const pixels = useThree(({ size }) => size);
  const { camera, invalidate, gl } = useThree();
  const pointer = useRef(0);

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const area = gl.domElement.closest('section') ?? gl.domElement;
    const move = (event: Event) => {
      const box = area.getBoundingClientRect();
      pointer.current = ((event as PointerEvent).clientX - box.left) / box.width - 0.5;
      invalidate();
    };
    area.addEventListener('pointermove', move);
    return () => area.removeEventListener('pointermove', move);
  }, [gl, invalidate]);

  useFrame(() => {
    const goal = pointer.current * 2.2;
    if (Math.abs(goal - camera.position.x) < 0.004) return;
    camera.position.x += (goal - camera.position.x) * 0.08;
    camera.lookAt(0, EYE_LEVEL, 0);
    invalidate();
  });

  const areas = [split * width, (1 - split) * width];
  const free = (width / pixels.width) * (pixels.height - headroom) - 0.9;
  const tallest = Math.min(STACK, Math.max(left, right)) * THICKNESS;
  const scale = Math.max(0.2, Math.min(1.35, free / tallest, ...[left, right].map((count, index) => (areas[index]! * 0.84) / pileWidth(count))));
  return (
    <>
      <Pile count={left} x={-width / 2 + areas[0]! / 2} scale={scale} away={-1} />
      <Pile count={right} x={width / 2 - areas[1]! / 2} scale={scale} away={1} />
    </>
  );
}

const stacksFor = (count: number) => Math.ceil(count / STACK);
const pileWidth = (count: number) => {
  const xs = STACKS.slice(0, stacksFor(count)).map(({ x }) => x);
  return Math.max(...xs) - Math.min(...xs) + RADIUS * 2;
};

/** Stack positions on a honeycomb, nearest to the middle first, so a pile grows outward. */
const STACKS = (() => {
  const spots: { x: number; z: number }[] = [];
  for (let row = -5; row <= 5; row++) {
    for (let column = -8; column <= 8; column++) spots.push({ x: (column + (row % 2 ? 0.5 : 0)) * SPACING, z: row * SPACING * 0.866 });
  }
  return spots.sort((a, b) => Math.hypot(a.x * 0.72, a.z) - Math.hypot(b.x * 0.72, b.z) || a.x - b.x).slice(0, MOST_COINS / STACK);
})();

const noise = (seed: number) => { const value = Math.sin(seed * 127.1) * 43758.5453; return value - Math.floor(value); };

const coin = (() => {
  const [r, h] = [RADIUS, THICKNESS];
  const outline = [[0, 0.02], [r * 0.8, 0.02], [r * 0.84, 0], [r * 0.96, 0], [r, 0.03], [r, h - 0.03], [r * 0.96, h], [r * 0.84, h], [r * 0.8, h - 0.02], [0, h - 0.02]];
  return new LatheGeometry(outline.map(([x, y]) => new Vector2(x, y)), 48);
})();
const gold = new MeshStandardMaterial({ color: '#e3a83a', metalness: 1, roughness: 0.27 });

interface PileProps { count: number; x: number; scale: number; away: 1 | -1 }

function Pile({ count, x, scale, away }: PileProps) {
  const group = useRef<Group>(null);
  const mesh = useRef<InstancedMesh>(null);
  const change = useRef({ from: 0, to: 0, started: 0, running: false });
  const placed = useRef(false);
  const body = useMemo(() => new Object3D(), []);
  const invalidate = useThree((state) => state.invalidate);

  useLayoutEffect(() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    change.current = { from: change.current.to, to: count, started: calm ? -Infinity : performance.now(), running: true };
    invalidate();
  }, [count, invalidate]);

  useLayoutEffect(() => {
    if (!placed.current) {
      group.current!.position.x = x;
      group.current!.scale.setScalar(scale);
      placed.current = true;
    }
    invalidate();
  }, [x, scale, invalidate]);

  // Ease to the new place and size when the other pile changes.
  useFrame((_, seconds) => {
    const { position, scale: size } = group.current!;
    if (Math.abs(position.x - x) < 0.002 && Math.abs(size.x - scale) < 0.0005) return;
    const share = 1 - Math.exp(-6 * Math.min(seconds, 0.05));
    position.x += (x - position.x) * share;
    size.setScalar(size.x + (scale - size.x) * share);
    invalidate();
  });

  useFrame(() => {
    const { from, to, started, running } = change.current;
    if (!running) return;
    const elapsed = (performance.now() - started) / 1000;
    const total = Math.max(from, to);
    const moving = Math.max(1, Math.abs(to - from));
    const spread = Math.min(0.9, moving * 0.03);
    for (let index = 0; index < total; index++) {
      const { x: stackX, z } = STACKS[Math.floor(index / STACK)]!;
      const level = index % STACK;
      const wobble = level === 0 ? 0 : 0.045;
      let [px, py, pz] = [stackX + (noise(index) - 0.5) * wobble, level * THICKNESS, z + (noise(index + 0.5) - 0.5) * wobble];
      let [turnX, turnZ, size] = [0, 0, 1];
      if (index >= to) {
        const share = clamp((elapsed - ((total - 1 - index) / moving) * spread) / 0.85);
        px += away * share * share * (5 + noise(index) * 5);
        py += share * (3.5 + noise(index + 2) * 3);
        pz += share * (noise(index + 3) - 0.3) * 4;
        turnX = share * (noise(index + 4) - 0.5) * 14;
        turnZ = share * (noise(index + 5) - 0.5) * 14;
        size = 1 - clamp((share - 0.6) / 0.4);
      } else if (index >= from) {
        const share = clamp((elapsed - ((index - from) / moving) * spread) / 0.5);
        py += (1 - share) ** 2 * 6;
        size = share === 0 ? 0 : 1;
      }
      body.position.set(px, py, pz);
      body.rotation.set(turnX, noise(index) * Math.PI * 2, turnZ);
      body.scale.setScalar(size);
      body.updateMatrix();
      mesh.current!.setMatrixAt(index, body.matrix);
    }
    const finished = elapsed > spread + 0.9;
    mesh.current!.count = finished ? to : total;
    mesh.current!.instanceMatrix.needsUpdate = true;
    if (finished) change.current.running = false;
    else invalidate();
  });

  return (
    <group ref={group}>
      <instancedMesh ref={mesh} args={[coin, gold, MOST_COINS]} castShadow receiveShadow frustumCulled={false} />
    </group>
  );
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));
