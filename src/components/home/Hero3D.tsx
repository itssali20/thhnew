"use client";

import { useEffect, useRef } from "react";
import type * as THREE from "three";

/* Interactive 3D hero, the client's showroom photo presented as a living
   "3D photo": full-width, tilts in 3D toward the cursor, warm embers drift
   through the room, and individual lights blink / flicker. Falls back to a
   still image on reduced-motion / no-WebGL. */

const PRIMARY = "/showroom.png";
const FALLBACK = "/scenes/modern-home-dusk.jpg";

/* Normalized light positions in the photo (origin = center, x→right, y→up,
   range -0.5..0.5). Soft warm glows pulse / blink on top of these. */
const LIGHTS: { x: number; y: number; s: number; blink?: boolean }[] = [
  { x: -0.37, y: 0.07, s: 1.0, blink: true }, // string lights
  { x: -0.4, y: -0.03, s: 0.9 },
  { x: -0.34, y: -0.12, s: 0.8, blink: true },
  { x: -0.17, y: 0.05, s: 1.0 }, // back wall sconces
  { x: -0.21, y: -0.16, s: 0.9, blink: true },
  { x: -0.12, y: -0.19, s: 0.85 }, // lanterns
  { x: 0.12, y: 0.06, s: 1.0 },
  { x: 0.16, y: -0.19, s: 0.85, blink: true },
  { x: 0.34, y: 0.11, s: 1.0 }, // right wall
  { x: 0.41, y: -0.02, s: 0.95, blink: true },
  { x: 0.36, y: -0.16, s: 0.9 },
];

export default function Hero3D() {
  const mountRef = useRef<HTMLDivElement>(null);
  const blurRef = useRef<HTMLDivElement>(null);
  const stillRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const resolveSrc = () =>
      new Promise<string>((resolve) => {
        const img = new window.Image();
        img.onload = () => resolve(PRIMARY);
        img.onerror = () => resolve(FALLBACK);
        img.src = PRIMARY;
      });

    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const src = await resolveSrc();
      if (disposed) return;
      if (blurRef.current) blurRef.current.style.backgroundImage = `url(${src})`;
      if (stillRef.current) stillRef.current.src = src;

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let gl = false;
      try {
        const c = document.createElement("canvas");
        gl = !!(c.getContext("webgl2") || c.getContext("webgl"));
      } catch {
        gl = false;
      }
      if (reduced || !gl) return;

      const mount = mountRef.current;
      if (!mount) return;

      const THREE = await import("three");
      const { EffectComposer } = await import(
        "three/examples/jsm/postprocessing/EffectComposer.js"
      );
      const { RenderPass } = await import(
        "three/examples/jsm/postprocessing/RenderPass.js"
      );
      const { UnrealBloomPass } = await import(
        "three/examples/jsm/postprocessing/UnrealBloomPass.js"
      );
      const gsap = (await import("gsap")).default;
      if (disposed || !mount) return;

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(mount.clientWidth, mount.clientHeight);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      mount.appendChild(renderer.domElement);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      renderer.domElement.style.display = "block";

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(
        38,
        mount.clientWidth / mount.clientHeight,
        0.1,
        100
      );
      camera.position.z = 7;

      const texture = await new Promise<THREE.Texture>((resolve, reject) => {
        new THREE.TextureLoader().load(src, resolve, undefined, reject);
      }).catch(() => null);
      if (disposed || !texture) {
        renderer.dispose();
        if (renderer.domElement.parentNode === mount)
          mount.removeChild(renderer.domElement);
        return;
      }
      texture.colorSpace = THREE.SRGBColorSpace;
      const imgEl = texture.image as { width?: number; height?: number } | undefined;
      const imgAspect =
        imgEl?.width && imgEl?.height ? imgEl.width / imgEl.height : 1.5;

      const group = new THREE.Group();
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ map: texture, transparent: true })
      );
      group.add(plane);
      scene.add(group);

      /* ── Soft warm glow texture (radial gradient) ── */
      const gc = document.createElement("canvas");
      gc.width = gc.height = 128;
      const ctx = gc.getContext("2d")!;
      const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0, "rgba(255,185,80,0.92)");
      grad.addColorStop(0.4, "rgba(210,130,30,0.38)");
      grad.addColorStop(1, "rgba(180,100,10,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
      const glowTex = new THREE.CanvasTexture(gc);

      /* ── Blinking light glows ── */
      const glows: THREE.Sprite[] = [];
      LIGHTS.forEach((L) => {
        const spr = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: glowTex,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            opacity: 0.5,
          })
        );
        spr.userData = {
          baseOpacity: 0.5 * L.s,
          speed: 1.2 + Math.random() * 2.5,
          phase: Math.random() * Math.PI * 2,
          blink: !!L.blink,
          blinkRate: 0.6 + Math.random() * 1.4,
          nx: L.x,
          ny: L.y,
          ns: L.s,
        };
        group.add(spr);
        glows.push(spr);
      });

      /* ── Drifting embers / dust ── */
      const COUNT = 260;
      const pPos = new Float32Array(COUNT * 3);
      const pSpd = new Float32Array(COUNT);
      const seed = () => {
        for (let i = 0; i < COUNT; i++) {
          pPos[i * 3] = (Math.random() - 0.5) * 9;
          pPos[i * 3 + 1] = (Math.random() - 0.5) * 6;
          pPos[i * 3 + 2] = 0.1 + Math.random() * 0.6;
          pSpd[i] = 0.12 + Math.random() * 0.35;
        }
      };
      seed();
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
      const dust = new THREE.Points(
        pGeo,
        new THREE.PointsMaterial({
          map: glowTex,
          color: 0xd07818,
          size: 0.09,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      group.add(dust);

      /* ── Cover fit (full-width, fills the section) ── */
      const fitPlane = () => {
        const dist = camera.position.z;
        const vH = 2 * Math.tan((camera.fov * Math.PI) / 180 / 2) * dist;
        const vW = vH * camera.aspect;
        let w = vW;
        let h = vW / imgAspect;
        if (h < vH) {
          h = vH;
          w = vH * imgAspect;
        }
        const over = 1.06;
        w *= over;
        h *= over;
        plane.scale.set(w, h, 1);
        glows.forEach((g) => {
          const u = g.userData;
          g.position.set(u.nx * w, u.ny * h, 0.04);
          const sz = 0.16 * w * u.ns;
          g.scale.set(sz, sz, 1);
        });
      };
      fitPlane();

      const composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      const bloom = new UnrealBloomPass(
        new THREE.Vector2(mount.clientWidth, mount.clientHeight),
        0.0,
        0.6,
        0.72
      );
      composer.addPass(bloom);
      composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

      /* ── Interaction ── */
      const target = { x: 0, y: 0 };
      const cur = { x: 0, y: 0 };
      const onMove = (e: PointerEvent) => {
        const r = mount.getBoundingClientRect();
        target.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
        target.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
      };
      const onLeave = () => {
        target.x = 0;
        target.y = 0;
      };
      window.addEventListener("pointermove", onMove);
      mount.addEventListener("pointerleave", onLeave);

      group.scale.setScalar(1.06);
      gsap.to(group.scale, { x: 1, y: 1, z: 1, duration: 2.2, ease: "power3.out" });
      gsap.to(bloom, { strength: 0.6, duration: 2.4, ease: "power2.out" });

      const clock = new THREE.Clock();
      let raf = 0;
      const pArr = pGeo.attributes.position.array as Float32Array;
      const animate = () => {
        raf = requestAnimationFrame(animate);
        const t = clock.getElapsedTime();
        const dt = Math.min(clock.getDelta(), 0.05);

        cur.x += (target.x - cur.x) * 0.06;
        cur.y += (target.y - cur.y) * 0.06;
        group.rotation.y = cur.x * 0.14 + Math.sin(t * 0.25) * 0.01;
        group.rotation.x = -cur.y * 0.1 + Math.cos(t * 0.2) * 0.008;
        group.position.x = -cur.x * 0.22;
        group.position.y = cur.y * 0.16;

        // blink / flicker individual lights
        glows.forEach((g) => {
          const u = g.userData;
          let m = 0.65 + 0.35 * Math.sin(t * u.speed + u.phase);
          if (u.blink && Math.sin(t * u.blinkRate + u.phase) > 0.86) m *= 0.18;
          (g.material as THREE.SpriteMaterial).opacity = u.baseOpacity * m;
        });

        // drift embers upward, recycle at top
        const halfH = plane.scale.y / 2;
        const halfW = plane.scale.x / 2;
        for (let i = 0; i < COUNT; i++) {
          pArr[i * 3 + 1] += pSpd[i] * dt;
          pArr[i * 3] += Math.sin(t * 0.5 + i) * 0.0008;
          if (pArr[i * 3 + 1] > halfH) {
            pArr[i * 3 + 1] = -halfH;
            pArr[i * 3] = (Math.random() - 0.5) * halfW * 2;
          }
        }
        pGeo.attributes.position.needsUpdate = true;

        // overall warm flicker
        bloom.strength =
          0.6 +
          Math.sin(t * 2.1) * 0.07 +
          Math.sin(t * 5.3) * 0.04 +
          (Math.sin(t * 0.9) > 0.94 ? -0.16 : 0);

        composer.render();
      };
      animate();

      const onResize = () => {
        if (!mount) return;
        const w = mount.clientWidth;
        const h = mount.clientHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        composer.setSize(w, h);
        fitPlane();
      };
      window.addEventListener("resize", onResize);

      if (stillRef.current) stillRef.current.style.opacity = "0";

      cleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("resize", onResize);
        mount.removeEventListener("pointerleave", onLeave);
        texture.dispose();
        glowTex.dispose();
        scene.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.geometry) m.geometry.dispose();
          const mm = m.material;
          if (Array.isArray(mm)) mm.forEach((x) => x.dispose());
          else if (mm) (mm as THREE.Material).dispose();
        });
        renderer.dispose();
        composer.dispose();
        if (renderer.domElement.parentNode === mount)
          mount.removeChild(renderer.domElement);
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Faint blurred safety fill behind the cover image */}
      <div
        ref={blurRef}
        className="absolute inset-0 bg-cover bg-center scale-110 blur-2xl opacity-25"
        aria-hidden="true"
      />
      {/* Still fallback (reduced-motion / no-WebGL); fades out when 3D mounts */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={stillRef}
        alt="THH Living outdoor living showroom"
        className="absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700"
      />
      {/* 3D canvas */}
      <div ref={mountRef} className="absolute inset-0" aria-hidden="true" />
    </div>
  );
}
