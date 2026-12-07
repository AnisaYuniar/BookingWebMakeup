"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { onScroll, prefersReducedMotion } from "@/engine";
import { useTheme } from "@/lib/theme/ThemeProvider";

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uScroll;
  uniform float uDark;
  uniform vec2 uResolution;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.04 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 st = vUv;
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 p = (st - 0.5) * vec2(aspect, 1.0);

    vec2 pointerOffset = (uPointer - 0.5) * 0.35;
    float t = uTime * 0.14 + uScroll * 0.45;

    float q = fbm(p * 1.45 + vec2(t * 0.6, -t * 0.4) + pointerOffset);
    float r = fbm(p * 2.1 + q * 1.65 - vec2(t * 0.35, t * 0.5));
    float silk = fbm(p * 1.15 + r * 1.9);

    vec3 lBase = vec3(0.9686, 0.9490, 0.9255);    // #F7F2EC
    vec3 lBlush = vec3(0.9490, 0.8392, 0.8275);   // #F2D6D3
    vec3 lCrimson = vec3(0.6196, 0.1216, 0.1804); // #9E1F2E

    vec3 dBase = vec3(0.0706, 0.0549, 0.0549);    // #120E0E
    vec3 dPlum = vec3(0.1686, 0.1137, 0.1176);    // #2B1D1E
    vec3 dRose = vec3(0.8784, 0.3529, 0.4078);    // #E05A68

    vec3 base = mix(lBase, dBase, uDark);
    vec3 mid = mix(lBlush, dPlum, uDark);
    vec3 accent = mix(lCrimson, dRose, uDark);

    vec3 col = mix(base, mid, smoothstep(0.22, 0.72, silk));
    float vein = smoothstep(0.58, 0.88, r) * (0.11 + 0.05 * sin(uTime * 0.4));
    col = mix(col, accent, vein);

    float grain = (hash(st * uResolution + fract(uTime) * 37.0) - 0.5) * 0.022;
    col += grain;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function SilkPigmentCanvas({ className }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const { theme } = useTheme();
  const darkTargetRef = useRef(theme === "dark" ? 1 : 0);

  useEffect(() => {
    darkTargetRef.current = theme === "dark" ? 1 : 0;
  }, [theme]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const lowCores =
      typeof navigator !== "undefined" &&
      typeof navigator.hardwareConcurrency === "number" &&
      navigator.hardwareConcurrency > 0 &&
      navigator.hardwareConcurrency <= 2;

    if (prefersReducedMotion() || lowCores) {
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: false,
        powerPreference: "low-power",
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const canvas = renderer.domElement;
    canvas.className = "h-full w-full block";
    canvas.setAttribute("aria-hidden", "true");
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const geometry = new THREE.PlaneGeometry(2, 2);
    const uniforms = {
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      uScroll: { value: 0 },
      uDark: { value: darkTargetRef.current },
      uResolution: { value: new THREE.Vector2(host.clientWidth || 1, host.clientHeight || 1) },
    };

    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      depthWrite: false,
      depthTest: false,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const syncSize = () => {
      const w = Math.max(host.clientWidth, 1);
      const h = Math.max(host.clientHeight, 1);
      renderer.setSize(w, h, false);
      uniforms.uResolution.value.set(w, h);
    };
    syncSize();

    const resizeObserver = new ResizeObserver(syncSize);
    resizeObserver.observe(host);

    const targetPointer = new THREE.Vector2(0.5, 0.5);
    const onPointerMove = (e: PointerEvent) => {
      targetPointer.set(
        e.clientX / Math.max(window.innerWidth, 1),
        1 - e.clientY / Math.max(window.innerHeight, 1),
      );
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let scrollTarget = 0;
    const unsubScroll = onScroll((s) => {
      scrollTarget = Math.min(1, s.progress);
    });

    const timer = new THREE.Timer();
    let rafId = 0;
    let inView = true;
    let tabVisible = document.visibilityState !== "hidden";

    const renderFrame = (timestamp: number) => {
      if (!inView || !tabVisible) {
        rafId = 0;
        return;
      }
      timer.update(timestamp);
      uniforms.uTime.value = timer.getElapsed();
      uniforms.uPointer.value.lerp(targetPointer, 0.045);
      uniforms.uScroll.value += (scrollTarget - uniforms.uScroll.value) * 0.06;
      uniforms.uDark.value += (darkTargetRef.current - uniforms.uDark.value) * 0.08;
      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(renderFrame);
    };

    const startLoop = () => {
      if (!rafId && inView && tabVisible) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView) {
          startLoop();
        } else if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.02 },
    );
    intersectionObserver.observe(host);

    const onVisibility = () => {
      tabVisible = document.visibilityState !== "hidden";
      if (tabVisible) {
        startLoop();
      } else if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    startLoop();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onPointerMove);
      unsubScroll();
      timer.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className={className}
      style={{
        background:
          "radial-gradient(120% 90% at 28% 24%, var(--bg-blush-tint) 0%, var(--bg-ground) 62%, var(--bg-elevated) 100%)",
      }}
    />
  );
}
