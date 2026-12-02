"use client";

import { useEffect, useRef } from "react";
import type * as THREE from "three";

/**
 * Interactive WebGL product viewer, the same "living light" treatment as the
 * homepage hero, applied to a single fixture: the cutout render is composited
 * over a dark studio stage, tilts in 3D toward the cursor, and its lit
 * surfaces (lens, diffuser, glass) glow and softly flicker as if powered on.
 *
 * The emissive mask is derived from the image itself, bright, low-saturation
 * regions are tinted toward `glow` and picked up by the bloom pass, so the
 * effect needs no hand-placed light coordinates per product.
 *
 * Falls back to the plain still image on reduced-motion or no-WebGL.
 */
export default function Product3DViewer({
  src,
  alt,
  glow = "#ffb347",
  className = "",
}: {
  src: string;
  alt: string;
  glow?: string;
  className?: string;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stillRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let hasGl = false;
      try {
        const c = document.createElement("canvas");
        hasGl = !!(c.getContext("webgl2") || c.getContext("webgl"));
      } catch {
        hasGl = false;
      }
      if (reduced || !hasGl) return;

      const mount = mountRef.current;
      if (!mount) return;

      const THREE = await import("three");
      const { EffectComposer } = await import("three/examples/jsm/postprocessing/EffectComposer.js");
      const { RenderPass } = await import("three/examples/jsm/postprocessing/RenderPass.js");
      const { UnrealBloomPass } = await import("three/examples/jsm/postprocessing/UnrealBloomPass.js");
      const gsap = (await import("gsap")).default;
      if (disposed || !mountRef.current) return;

      const texture = await new Promise<THREE.Texture | null>((resolve) => {
        new THREE.TextureLoader().load(src, resolve, undefined, () => resolve(null));
      });
      if (disposed || !texture || !mountRef.current) return;
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;

      const img = texture.image as { width?: number; height?: number } | undefined;
      const aspect = img?.width && img?.height ? img.width / img.height : 0.75;

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(mount.clientWidth, mount.clientHeight);
      renderer.setClearColor(0x000000, 0);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      mount.appendChild(renderer.domElement);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      renderer.domElement.style.display = "block";

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(40, mount.clientWidth / mount.clientHeight, 0.1, 100);
      camera.position.z = 6;

      const glowColor = new THREE.Color(glow);

      /* ── Radial glow sprite texture (halo, light pool, embers) ── */
      const gc = document.createElement("canvas");
      gc.width = gc.height = 128;
      const gctx = gc.getContext("2d")!;
      const grad = gctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0, "rgba(255,255,255,0.95)");
      grad.addColorStop(0.35, "rgba(255,255,255,0.35)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      gctx.fillStyle = grad;
      gctx.fillRect(0, 0, 128, 128);
      const glowTex = new THREE.CanvasTexture(gc);

      /* ── Dark studio backdrop (parallaxes opposite the fixture for depth) ── */
      const bc = document.createElement("canvas");
      bc.width = bc.height = 256;
      const bctx = bc.getContext("2d")!;
      const bgrad = bctx.createRadialGradient(128, 110, 10, 128, 128, 140);
      bgrad.addColorStop(0, "#332920");
      bgrad.addColorStop(0.55, "#251f18");
      bgrad.addColorStop(1, "#1e1b16");
      bctx.fillStyle = bgrad;
      bctx.fillRect(0, 0, 256, 256);
      const bgTex = new THREE.CanvasTexture(bc);
      const backdrop = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ map: bgTex, depthWrite: false })
      );
      backdrop.position.z = -2.2;
      scene.add(backdrop);

      /* ── The fixture ── */
      const group = new THREE.Group();
      scene.add(group);

      // Warm halo behind the fixture, reads as light spilling onto the wall.
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: glowColor,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          opacity: 0,
        })
      );
      halo.position.z = -0.35;
      group.add(halo);

      // Light pool beneath the fixture.
      const pool = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: glowColor,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          opacity: 0,
        })
      );
      pool.position.z = -0.3;
      group.add(pool);

      // MeshBasicMaterial + onBeforeCompile (rather than a raw ShaderMaterial)
      // so three's own colour-management and tone-mapping chunks stay intact.
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
      });
      const uniforms = {
        uGlow: { value: glowColor },
        uEmissive: { value: 0 },
        uPulse: { value: 0 },
      };
      material.onBeforeCompile = (shader) => {
        shader.uniforms.uGlow = uniforms.uGlow;
        shader.uniforms.uEmissive = uniforms.uEmissive;
        shader.uniforms.uPulse = uniforms.uPulse;
        shader.fragmentShader = shader.fragmentShader
          .replace(
            "void main() {",
            `uniform vec3 uGlow;
             uniform float uEmissive;
             uniform float uPulse;
             void main() {`
          )
          .replace(
            "#include <map_fragment>",
            `#include <map_fragment>
             {
               // Bright + low-saturation = the fixture's lens / diffuser / glass.
               float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
               float mx  = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
               float mn  = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
               float sat = mx - mn;
               float mask = smoothstep(0.30, 0.85, lum) * (1.0 - smoothstep(0.16, 0.42, sat));
               diffuseColor.rgb = mix(diffuseColor.rgb, uGlow, mask * uEmissive * 0.8);
               diffuseColor.rgb += uGlow * mask * uEmissive * uPulse;
             }`
          );
      };

      const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
      group.add(plane);

      /* ── Drifting embers ── */
      const COUNT = 90;
      const pPos = new Float32Array(COUNT * 3);
      const pSpd = new Float32Array(COUNT);
      for (let i = 0; i < COUNT; i++) {
        pPos[i * 3] = (Math.random() - 0.5) * 5;
        pPos[i * 3 + 1] = (Math.random() - 0.5) * 5;
        pPos[i * 3 + 2] = 0.2 + Math.random() * 0.5;
        pSpd[i] = 0.08 + Math.random() * 0.22;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
      const dust = new THREE.Points(
        pGeo,
        new THREE.PointsMaterial({
          map: glowTex,
          color: glowColor,
          size: 0.07,
          transparent: true,
          opacity: 0.4,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      group.add(dust);

      /* ── Fit: contain the fixture in view with breathing room ── */
      const fit = () => {
        const dist = camera.position.z;
        const vH = 2 * Math.tan(((camera.fov * Math.PI) / 180) / 2) * dist;
        const vW = vH * camera.aspect;

        let h = vH * 0.78;
        let w = h * aspect;
        if (w > vW * 0.86) {
          w = vW * 0.86;
          h = w / aspect;
        }
        plane.scale.set(w, h, 1);

        const halosize = Math.max(w, h) * 1.5;
        halo.scale.set(halosize, halosize, 1);
        pool.scale.set(w * 1.5, h * 0.35, 1);
        pool.position.y = -h * 0.52;

        // Backdrop always covers the frame (it sits further from the camera).
        const bDist = dist - backdrop.position.z;
        const bH = 2 * Math.tan(((camera.fov * Math.PI) / 180) / 2) * bDist;
        backdrop.scale.set(bH * camera.aspect * 1.15, bH * 1.15, 1);
      };
      fit();

      const composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      const bloom = new UnrealBloomPass(
        new THREE.Vector2(mount.clientWidth, mount.clientHeight),
        0.0,
        0.55,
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
      mount.addEventListener("pointermove", onMove);
      mount.addEventListener("pointerleave", onLeave);

      // Power-on: the fixture lights up and the scene settles into place.
      group.scale.setScalar(1.08);
      gsap.to(group.scale, { x: 1, y: 1, z: 1, duration: 1.6, ease: "power3.out" });
      gsap.to(uniforms.uEmissive, { value: 1, duration: 1.4, delay: 0.15, ease: "power2.out" });
      gsap.to(halo.material, { opacity: 0.5, duration: 1.8, delay: 0.15, ease: "power2.out" });
      gsap.to(pool.material, { opacity: 0.32, duration: 1.8, delay: 0.3, ease: "power2.out" });
      gsap.to(bloom, { strength: 0.85, duration: 1.8, ease: "power2.out" });

      const clock = new THREE.Clock();
      let raf = 0;
      const pArr = pGeo.attributes.position.array as Float32Array;

      const animate = () => {
        raf = requestAnimationFrame(animate);
        const t = clock.getElapsedTime();
        const dt = Math.min(clock.getDelta(), 0.05);

        cur.x += (target.x - cur.x) * 0.06;
        cur.y += (target.y - cur.y) * 0.06;

        // Kept deliberately shallow, it's a lit cutout on a plane, and a large
        // rotation would give away that it isn't true geometry.
        group.rotation.y = cur.x * 0.26 + Math.sin(t * 0.3) * 0.02;
        group.rotation.x = -cur.y * 0.18 + Math.cos(t * 0.24) * 0.015;
        group.position.x = -cur.x * 0.12;
        group.position.y = cur.y * 0.09 + Math.sin(t * 0.6) * 0.02;

        // Backdrop drifts the other way, cheap parallax depth.
        backdrop.position.x = cur.x * 0.25;
        backdrop.position.y = -cur.y * 0.18;

        // Live filament flicker on the lit surfaces.
        const flicker =
          0.35 +
          Math.sin(t * 2.3) * 0.1 +
          Math.sin(t * 6.1) * 0.05 +
          (Math.sin(t * 0.8) > 0.96 ? -0.18 : 0);
        uniforms.uPulse.value = Math.max(0, flicker);
        bloom.strength = 0.85 + Math.sin(t * 2.1) * 0.08 + Math.sin(t * 5.3) * 0.04;

        const em = uniforms.uEmissive.value;
        (halo.material as THREE.SpriteMaterial).opacity =
          0.5 * em * (0.85 + Math.sin(t * 1.7) * 0.15);

        for (let i = 0; i < COUNT; i++) {
          pArr[i * 3 + 1] += pSpd[i] * dt;
          pArr[i * 3] += Math.sin(t * 0.5 + i) * 0.0006;
          if (pArr[i * 3 + 1] > 2.6) {
            pArr[i * 3 + 1] = -2.6;
            pArr[i * 3] = (Math.random() - 0.5) * 5;
          }
        }
        pGeo.attributes.position.needsUpdate = true;

        composer.render();
      };
      animate();

      const onResize = () => {
        const el = mountRef.current;
        if (!el) return;
        const w = el.clientWidth;
        const h = el.clientHeight;
        if (!w || !h) return;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        composer.setSize(w, h);
        fit();
      };
      const ro = new ResizeObserver(onResize);
      ro.observe(mount);

      if (stillRef.current) stillRef.current.style.opacity = "0";

      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        mount.removeEventListener("pointermove", onMove);
        mount.removeEventListener("pointerleave", onLeave);
        texture.dispose();
        glowTex.dispose();
        bgTex.dispose();
        scene.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.geometry) m.geometry.dispose();
          const mm = m.material;
          if (Array.isArray(mm)) mm.forEach((x) => x.dispose());
          else if (mm) (mm as THREE.Material).dispose();
        });
        renderer.dispose();
        composer.dispose();
        if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, [src, glow]);

  return (
    <div className={`relative overflow-hidden bg-night ${className}`}>
      {/* Still fallback (reduced-motion / no-WebGL); fades out once 3D mounts. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={stillRef}
        src={src}
        alt={alt}
        className="absolute inset-0 w-full h-full object-contain p-8 transition-opacity duration-700"
      />
      <div ref={mountRef} className="absolute inset-0 cursor-grab" aria-hidden="true" />
      <span className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 text-[10px] tracking-[0.28em] uppercase font-light text-warm-muted/70">
        Move to explore
      </span>
    </div>
  );
}
