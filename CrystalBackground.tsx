import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * CrystalBackground
 * ------------------
 * Renders a continuously rotating, glass-like crystal as an ambient hero
 * background using Three.js. Purely decorative and non-interactive from a
 * layout perspective: it never intercepts clicks on UI above it, but it
 * does gently respond to pointer / touch movement for a subtle parallax
 * "alive" feeling (a soft nudge to rotation, not a drag-to-orbit control).
 *
 * Design intent carried over from the provided reference file:
 * - Icosahedron core + translucent shell + glowing edge lines
 * - White key light + purple rim light for realistic bi-color lighting
 * - Continuous auto-rotation with a soft floating bob
 */
export default function CrystalBackground() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    // ---- Renderer -------------------------------------------------------
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true, // transparent background so page gradient shows through
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.appendChild(renderer.domElement);

    // ---- Scene / Camera ---------------------------------------------------
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 0, 4.6);

    const group = new THREE.Group();
    scene.add(group);

    const geometry = new THREE.IcosahedronGeometry(1.3, 0);

    // Dark metallic inner core gives the crystal visual depth/weight
    const core = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        color: 0x0c0a12,
        metalness: 0.8,
        roughness: 0.35,
      })
    );
    core.scale.setScalar(0.935);
    group.add(core);

    // Translucent neon-purple crystal shell
    const shell = new THREE.Mesh(
      geometry,
      new THREE.MeshPhysicalMaterial({
        color: 0x8a5cf7,
        transparent: true,
        opacity: 0.38,
        metalness: 0.15,
        roughness: 0.1,
        transmission: 0.35,
        clearcoat: 0.6,
        clearcoatRoughness: 0.2,
      })
    );
    group.add(shell);

    // Glowing edge lines (facet outlines) for that "cut gem" look
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geometry),
      new THREE.LineBasicMaterial({
        color: 0xc9b8ff,
        transparent: true,
        opacity: 0.65,
      })
    );
    group.add(edges);

    // A second, larger faint shell adds bloom-like depth without post-processing cost
    const haloGeometry = new THREE.IcosahedronGeometry(1.62, 0);
    const halo = new THREE.Mesh(
      haloGeometry,
      new THREE.MeshBasicMaterial({
        color: 0x7c5cff,
        transparent: true,
        opacity: 0.05,
        side: THREE.BackSide,
      })
    );
    group.add(halo);

    // ---- Lighting: white key + purple rim, per brief ----------------------
    scene.add(new THREE.AmbientLight(0xffffff, 0.55));

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
    keyLight.position.set(3, 4, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x8b5cf6, 0.9);
    rimLight.position.set(-3, -1, -3);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0xbda7ff, 0.6, 10);
    fillLight.position.set(-2, 2, 2);
    scene.add(fillLight);

    // ---- Resize handling ---------------------------------------------------
    const resize = () => {
      const { clientWidth, clientHeight } = mount;
      if (clientWidth === 0 || clientHeight === 0) return;
      camera.aspect = clientWidth / clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(clientWidth, clientHeight, false);
    };
    resize();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(mount);
    window.addEventListener('resize', resize);

    // ---- Gentle pointer / touch parallax (never blocks page scroll/clicks) -
    // Target rotation offsets are eased toward on every frame for smoothness.
    let targetOffsetX = 0;
    let targetOffsetY = 0;
    let currentOffsetX = 0;
    let currentOffsetY = 0;

    const handlePointerMove = (clientX: number, clientY: number) => {
      const nx = (clientX / window.innerWidth) * 2 - 1; // -1..1
      const ny = (clientY / window.innerHeight) * 2 - 1;
      targetOffsetX = nx * 0.35; // subtle influence only
      targetOffsetY = ny * 0.22;
    };

    const onMouseMove = (e: MouseEvent) => handlePointerMove(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    // Listen on window (not the canvas) so the crystal never steals input
    // focus from buttons/inputs that sit visually above it.
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });

    // ---- Animation loop -----------------------------------------------------
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Continuous, never-stopping rotation
      group.rotation.y += 0.0032;
      group.rotation.x = Math.sin(t * 0.35) * 0.12;

      // Soft eternal floating bob
      group.position.y = Math.sin(t * 0.6) * 0.08;

      // Ease pointer influence in for smooth 60fps-friendly parallax
      currentOffsetX += (targetOffsetX - currentOffsetX) * 0.04;
      currentOffsetY += (targetOffsetY - currentOffsetY) * 0.04;
      group.rotation.y += currentOffsetX * 0.15;
      group.rotation.x += currentOffsetY * 0.1;

      // Slow edge-glow shimmer
      (edges.material as THREE.LineBasicMaterial).opacity = 0.55 + Math.sin(t * 1.4) * 0.1;

      renderer.render(scene, camera);
    };
    animate();

    // ---- Cleanup --------------------------------------------------------
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchmove', onTouchMove);
      resizeObserver.disconnect();
      geometry.dispose();
      haloGeometry.dispose();
      (core.material as THREE.Material).dispose();
      (shell.material as THREE.Material).dispose();
      (halo.material as THREE.Material).dispose();
      (edges.material as THREE.Material).dispose();
      renderer.dispose();
      if (mount.contains(renderer.domElement)) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      id="crystal-hero-canvas"
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
    />
  );
}
