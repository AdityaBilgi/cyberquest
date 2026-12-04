import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { CharacterCustomizationState } from '@shared/types';
import { useArcadePreferences } from '@/lib/preferences';
import { arcadeSound } from '@/lib/sound';
import {
  CyberCityFallbackStage,
  resolveCharacterPalette,
} from './CyberGuardianFallback';

interface CyberCityStageProps {
  character?: Partial<CharacterCustomizationState>;
  levelNumber?: number;
  className?: string;
}

export function CyberCityStage({
  character,
  levelNumber = 1,
  className = 'w-full h-[340px] sm:h-[380px]',
}: CyberCityStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { prefs } = useArcadePreferences();
  const [webglFailed, setWebglFailed] = useState(false);
  const [jumping, setJumping] = useState(false);
  const jumpTriggerRef = useRef(0);

  const palette = resolveCharacterPalette(character);

  const triggerCharacterTrick = () => {
    arcadeSound.xp();
    jumpTriggerRef.current = 1;
    setJumping(true);
    window.setTimeout(() => setJumping(false), 380);
  };

  useEffect(() => {
    if (prefs.animationMode === 'lightweight') {
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      const testCanvas = document.createElement('canvas');
      const gl =
        testCanvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
        testCanvas.getContext('webgl', { failIfMajorPerformanceCaveat: false });
      if (!gl) {
        setWebglFailed(true);
        return;
      }

      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'default',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = Math.max(300, container.clientWidth);
    const height = Math.max(240, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b0c14');
    scene.fog = new THREE.FogExp2('#151226', 0.032);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 100);
    camera.position.set(0, 2.9, 6.4);
    camera.lookAt(0, 1.3, -1.5);

    // Bright Multi-Color Subway Surfers Lighting
    const ambient = new THREE.AmbientLight('#e0f2fe', 1.2);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight('#fef9c3', 1.6);
    keyLight.position.set(4, 9, 6);
    scene.add(keyLight);

    const cyanRim = new THREE.PointLight('#22d3ee', 4.5, 20);
    cyanRim.position.set(-3.5, 3, 2);
    scene.add(cyanRim);

    const orangeRim = new THREE.PointLight('#f97316', 4, 20);
    orangeRim.position.set(3.5, 2.8, 1);
    scene.add(orangeRim);

    // Vibrant 3-Lane Cyber Subway Track
    const groundMat = new THREE.MeshStandardMaterial({
      color: '#1e3a8a',
      roughness: 0.65,
      metalness: 0.2,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(18, 70), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.z = -18;
    scene.add(ground);

    const laneColors = ['#38bdf8', '#facc15', '#4ade80'];
    [-1.9, 0, 1.9].forEach((xPos, idx) => {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.06, 70),
        new THREE.MeshBasicMaterial({ color: laneColors[idx] }),
      );
      rail.position.set(xPos, 0.03, -18);
      scene.add(rail);
    });

    // Scrolling Speed Ties along track
    const tieGroup = new THREE.Group();
    const tieGeo = new THREE.BoxGeometry(5.6, 0.04, 0.24);
    const tieMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
    for (let i = 0; i < 22; i += 1) {
      const tie = new THREE.Mesh(tieGeo, tieMat);
      tie.position.set(0, 0.02, 4 - i * 2.4);
      tieGroup.add(tie);
    }
    scene.add(tieGroup);

    // Colorful Subway Surfers Urban Skyline flanking the track
    const cityGroup = new THREE.Group();
    const buildingPalette = ['#0284c7', '#16a34a', '#ea580c', '#eab308', '#0d9488'];
    const neonPalette = ['#facc15', '#4ade80', '#38bdf8', '#fb923c'];

    for (let side of [-1, 1]) {
      for (let i = 0; i < 10; i += 1) {
        const bHeight = 3.2 + ((i * 1.7) % 5.2);
        const bWidth = 1.9 + (i % 2) * 0.5;
        const x = side * (4.6 + (i % 2) * 1.4);
        const z = 2 - i * 4.5;
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(bWidth, bHeight, 2.2),
          new THREE.MeshStandardMaterial({
            color: buildingPalette[i % buildingPalette.length],
            roughness: 0.5,
            metalness: 0.3,
          }),
        );
        body.position.set(x, bHeight / 2, z);
        cityGroup.add(body);

        // Glowing Neon Signboards on buildings
        const neonColor = neonPalette[(i + (side > 0 ? 1 : 0)) % neonPalette.length];
        const sign = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.55, 1.5),
          new THREE.MeshBasicMaterial({ color: neonColor }),
        );
        sign.position.set(x - side * (bWidth / 2 + 0.08), bHeight * 0.65, z);
        cityGroup.add(sign);
      }
    }
    scene.add(cityGroup);

    // Animated Background Hover Drones / Cyber Trains
    const hoverObjects: Array<{ mesh: THREE.Object3D; speed: number; baseZ: number }> = [];
    for (let i = 0; i < 4; i += 1) {
      const drone = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.45, 1.8),
        new THREE.MeshStandardMaterial({
          color: i % 2 === 0 ? '#0ea5e9' : '#f97316',
          metalness: 0.4,
          roughness: 0.3,
        }),
      );
      const glowStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.1, 1.6),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#34d399' : '#facc15' }),
      );
      glowStrip.position.y = -0.1;
      drone.add(body, glowStrip);
      const laneX = i % 2 === 0 ? -2.6 : 2.6;
      const startZ = -6 - i * 9;
      drone.position.set(laneX, 0.65 + (i % 2) * 0.4, startZ);
      scene.add(drone);
      hoverObjects.push({ mesh: drone, speed: 4.2 + i * 0.7, baseZ: startZ });
    }

    // Floating Holographic XP Crystals & Security Shields
    const holoObjects: THREE.Object3D[] = [];
    const crystalGeo = new THREE.OctahedronGeometry(0.32, 0);
    for (let i = 0; i < 6; i += 1) {
      const crystal = new THREE.Mesh(
        crystalGeo,
        new THREE.MeshStandardMaterial({
          color: i % 2 === 0 ? '#facc15' : '#34d399',
          emissive: i % 2 === 0 ? '#ca8a04' : '#059669',
          emissiveIntensity: 0.55,
          roughness: 0.2,
        }),
      );
      crystal.position.set(i % 2 === 0 ? -2.2 : 2.2, 2.2 + (i % 3) * 0.45, -2 - i * 4.5);
      scene.add(crystal);
      holoObjects.push(crystal);
    }

    // Illuminated Pedestal for Cyber Guardian
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.35, 0.2, 24),
      new THREE.MeshStandardMaterial({
        color: '#0f2544',
        metalness: 0.5,
        roughness: 0.25,
      }),
    );
    pedestal.position.set(0, 0.1, 1.4);
    scene.add(pedestal);

    const pedestalRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.25, 0.05, 10, 32),
      new THREE.MeshBasicMaterial({ color: palette.charAura }),
    );
    pedestalRing.rotation.x = Math.PI / 2;
    pedestalRing.position.set(0, 0.22, 1.4);
    scene.add(pedestalRing);

    // Level-Evolving Orbiting Holo-Shield Ring
    const rankRing = new THREE.Group();
    rankRing.position.set(0, 1.4, 1.4);
    const shieldCount = Math.min(5, Math.max(1, levelNumber));
    for (let s = 0; s < shieldCount; s += 1) {
      const node = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        new THREE.MeshBasicMaterial({ color: s % 2 === 0 ? '#22d3ee' : '#facc15' }),
      );
      const angle = (s / shieldCount) * Math.PI * 2;
      node.position.set(Math.cos(angle) * 1.45, 0, Math.sin(angle) * 1.45);
      rankRing.add(node);
    }
    scene.add(rankRing);

    // Stylized 3D Cyber Guardian Character
    const characterGroup = new THREE.Group();
    characterGroup.position.set(0, 0.22, 1.4);

    // Sneakers
    const shoeMat = new THREE.MeshStandardMaterial({ color: palette.shoeColor, roughness: 0.35 });
    const soleMat = new THREE.MeshBasicMaterial({ color: palette.shoeSole });
    [-0.24, 0.24].forEach((sx) => {
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.44), shoeMat);
      shoe.position.set(sx, 0.14, 0.05);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.46), soleMat);
      sole.position.set(sx, 0.03, 0.05);
      characterGroup.add(shoe, sole);
    });

    // Streetwear Joggers
    const legMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 });
    [-0.22, 0.22].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.68, 10), legMat);
      leg.position.set(lx, 0.56, 0);
      characterGroup.add(leg);
    });

    // Futuristic Jacket Torso
    const jacketMat = new THREE.MeshStandardMaterial({
      color: palette.jacketColor,
      roughness: 0.38,
      metalness: 0.2,
    });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.86, 0.46), jacketMat);
    torso.position.set(0, 1.28, 0);
    characterGroup.add(torso);

    const chestStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.82, 0.49),
      new THREE.MeshBasicMaterial({ color: palette.jacketAccent }),
    );
    chestStrip.position.set(0, 1.28, 0);
    characterGroup.add(chestStrip);

    // Tech Backpack
    const packMat = new THREE.MeshStandardMaterial({ color: palette.packColor, roughness: 0.35 });
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.66, 0.28), packMat);
    pack.position.set(0, 1.3, -0.35);
    characterGroup.add(pack);

    if (palette.hasHoloShield) {
      const holoPlate = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        new THREE.MeshBasicMaterial({ color: '#34d399', wireframe: true }),
      );
      holoPlate.position.set(0, 1.34, -0.54);
      characterGroup.add(holoPlate);
    }

    if (palette.hasThrusters) {
      [-0.18, 0.18].forEach((tx) => {
        const flame = new THREE.Mesh(
          new THREE.ConeGeometry(0.1, 0.28, 8),
          new THREE.MeshBasicMaterial({ color: '#facc15' }),
        );
        flame.rotation.x = Math.PI;
        flame.position.set(tx, 0.9, -0.36);
        characterGroup.add(flame);
      });
    }

    // Arms
    const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.68, 10), jacketMat);
    leftArm.position.set(-0.52, 1.26, 0);
    leftArm.rotation.z = 0.22;
    const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.68, 10), jacketMat);
    rightArm.position.set(0.52, 1.26, 0);
    rightArm.rotation.z = -0.22;
    characterGroup.add(leftArm, rightArm);

    // Head + Cyber Cap + Visor/Eyes + Headphones
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.52, 0.52),
      new THREE.MeshStandardMaterial({ color: '#fdba74', roughness: 0.55 }),
    );
    head.position.set(0, 2.02, 0);
    characterGroup.add(head);

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.18, 0.58),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4 }),
    );
    cap.position.set(0, 2.28, 0.04);
    characterGroup.add(cap);

    if (palette.hasVisor) {
      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.16, 0.1),
        new THREE.MeshBasicMaterial({ color: palette.accAccent }),
      );
      visor.position.set(0, 2.02, 0.26);
      characterGroup.add(visor);
    } else {
      [-0.13, 0.13].forEach((ex) => {
        const eye = new THREE.Mesh(
          new THREE.SphereGeometry(0.055, 8, 8),
          new THREE.MeshBasicMaterial({ color: '#0f172a' }),
        );
        eye.position.set(ex, 2.02, 0.26);
        characterGroup.add(eye);
      });
    }

    // Headphones Band & Earcups
    const hpBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.045, 8, 20, Math.PI),
      new THREE.MeshStandardMaterial({ color: palette.accColor, metalness: 0.3 }),
    );
    hpBand.position.set(0, 2.05, 0);
    characterGroup.add(hpBand);

    [-0.32, 0.32].forEach((hx) => {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.13, 0.1, 12),
        new THREE.MeshBasicMaterial({ color: palette.accColor }),
      );
      cup.rotation.z = Math.PI / 2;
      cup.position.set(hx, 2.02, 0);
      characterGroup.add(cup);
    });

    if (palette.hasCrown) {
      const crown = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.04, 6, 18),
        new THREE.MeshBasicMaterial({ color: '#facc15' }),
      );
      crown.rotation.x = Math.PI / 2;
      crown.position.set(0, 2.48, 0);
      characterGroup.add(crown);
    }

    scene.add(characterGroup);

    // Interactive pointer parallax
    let targetYaw = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      targetYaw = nx * 0.45;
    };
    container.addEventListener('pointermove', onPointerMove);

    const resizeObserver = new ResizeObserver(() => {
      if (!renderer || !container) return;
      const w = Math.max(300, container.clientWidth);
      const h = Math.max(240, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let animId = 0;
    let prevTime = performance.now();
    let jumpProgress = 0;

    const animate = (now: number) => {
      animId = window.requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;
      const elapsed = now / 1000;

      // Scroll speed ties forward like Subway Surfers lobby
      tieGroup.position.z = (elapsed * 5.2) % 2.4;

      // Animate hover vehicles
      for (const hObj of hoverObjects) {
        hObj.mesh.position.z += hObj.speed * dt;
        if (hObj.mesh.position.z > 6) {
          hObj.mesh.position.z = -34;
        }
      }

      // Spin floating crystals
      holoObjects.forEach((obj, idx) => {
        obj.rotation.y += dt * 1.4;
        obj.position.y = 2.1 + (idx % 3) * 0.35 + Math.sin(elapsed * 2 + idx) * 0.16;
      });

      // Rank holo ring orbit
      rankRing.rotation.y += dt * 0.75;

      // Idle bounce + interactive jump/spin trick
      if (jumpTriggerRef.current > 0) {
        jumpProgress += dt * 2.8;
        if (jumpProgress >= 1) {
          jumpTriggerRef.current = 0;
          jumpProgress = 0;
          characterGroup.position.y = 0.22;
        } else {
          characterGroup.position.y = 0.22 + Math.sin(jumpProgress * Math.PI) * 1.15;
          characterGroup.rotation.y = targetYaw + jumpProgress * Math.PI * 2;
        }
      } else {
        characterGroup.position.y = 0.22 + Math.sin(elapsed * 3.1) * 0.07;
        characterGroup.rotation.y += (targetYaw + Math.sin(elapsed * 1.1) * 0.12 - characterGroup.rotation.y) * 0.08;
      }

      leftArm.rotation.x = Math.sin(elapsed * 3.1) * 0.18;
      rightArm.rotation.x = -Math.sin(elapsed * 3.1) * 0.18;

      renderer?.render(scene, camera);
    };
    animId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(animId);
      container.removeEventListener('pointermove', onPointerMove);
      resizeObserver.disconnect();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer?.dispose();
    };
  }, [
    prefs.animationMode,
    levelNumber,
    palette.accAccent,
    palette.accColor,
    palette.charAura,
    palette.hasCrown,
    palette.hasHoloShield,
    palette.hasThrusters,
    palette.hasVisor,
    palette.jacketAccent,
    palette.jacketColor,
    palette.packColor,
    palette.shoeColor,
    palette.shoeSole,
  ]);

  if (webglFailed || prefs.animationMode === 'lightweight') {
    return (
      <div className={`relative rounded-md overflow-hidden border border-cyan-400/35 ${className}`}>
        <CyberCityFallbackStage
          character={character}
          jumping={jumping}
          onInteract={triggerCharacterTrick}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative rounded-md overflow-hidden border-2 border-cyan-300/60 bg-sky-600 ${className}`}
    >
      <div
        ref={containerRef}
        onClick={triggerCharacterTrick}
        className="w-full h-full cursor-pointer"
        title="Tap Cyber Guardian"
      />
      <div className="pointer-events-none absolute bottom-2.5 left-3 px-2.5 py-1 rounded bg-slate-950/85 border-2 border-amber-300/60 text-[11px] font-mono-tech font-bold text-amber-200">
        {palette.characterName}
      </div>
    </div>
  );
}
