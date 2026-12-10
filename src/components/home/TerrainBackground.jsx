import { useEffect, useRef } from "react";

// Brand purple, same hue as PixelBackground.
const TERRAIN_VALLEY = "#1a0b3a";
const TERRAIN_CREST = "#c86bff";

const CAMERA = { y: 7, z: 62, lookY: 72, lookZ: -40 };
// Dots fade in between CLEAR_* so the ground right under the camera stays empty, and out toward the horizon.
const CLEAR_START = 50;
const CLEAR_END = 85;
// Quarter-pipe: flat near the camera, curving up to a near-vertical wall at the far end.
const TERRAIN_WIDTH = 340;
const RAMP_RADIUS = 120;
const RAMP_LENGTH = 190;
const FOG_NEAR = 115;
const FOG_FAR = 180;
const SCROLL_SPEED = 3;

const HEIGHT_GLSL = /* glsl */ `
  vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
  vec2 mod289(vec2 x){return x-floor(x*(1.0/289.0))*289.0;}
  vec3 permute(vec3 x){return mod289(((x*34.0)+1.0)*x);}
  float snoise(vec2 v){
    const vec4 C=vec4(0.211324865405187,0.366025403784439,-0.577350269189626,0.024390243902439);
    vec2 i=floor(v+dot(v,C.yy));
    vec2 x0=v-i+dot(i,C.xx);
    vec2 i1=(x0.x>x0.y)?vec2(1.0,0.0):vec2(0.0,1.0);
    vec4 x12=x0.xyxy+C.xxzz;
    x12.xy-=i1;
    i=mod289(i);
    vec3 p=permute(permute(i.y+vec3(0.0,i1.y,1.0))+i.x+vec3(0.0,i1.x,1.0));
    vec3 m=max(0.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.0);
    m=m*m;m=m*m;
    vec3 x=2.0*fract(p*C.www)-1.0;
    vec3 h=abs(x)-0.5;
    vec3 ox=floor(x+0.5);
    vec3 a0=x-ox;
    m*=1.79284291400159-0.85373472095312*(a0*a0+h*h);
    vec3 g;
    g.x=a0.x*x0.x+h.x*x0.y;
    g.yz=a0.yz*x12.xz+h.yz*x12.yw;
    return 130.0*dot(m,g);
  }
  float heightAt(vec2 p, float t){
    vec2 q=vec2(p.x,p.y+t*${SCROLL_SPEED.toFixed(1)});
    float h=snoise(q*0.011)*22.0+snoise(q*0.028)*6.0;
    h+=sin(q.x*0.05+t*0.3)*3.0;
    float u=clamp((${CAMERA.z.toFixed(1)}-p.y)/${RAMP_LENGTH.toFixed(1)},0.0,0.97);
    h+=${RAMP_RADIUS.toFixed(1)}*(1.0-sqrt(1.0-u*u));
    return h;
  }
`;

const TERRAIN_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uSize;
  uniform vec3 uCamera;
  varying float vH;
  varying float vFog;
  varying float vTwinkle;
  ${HEIGHT_GLSL}
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  void main(){
    vec3 pos=position;
    pos.y=heightAt(pos.xz,uTime);
    vH=clamp((pos.y+10.0)/130.0,0.0,1.0);
    vec4 mv=modelViewMatrix*vec4(pos,1.0);
    float d=distance(pos,uCamera);
    vFog=smoothstep(${CLEAR_START.toFixed(1)},${CLEAR_END.toFixed(1)},d)*(1.0-smoothstep(${FOG_NEAR.toFixed(1)},${FOG_FAR.toFixed(1)},d));
    vTwinkle=0.65+0.35*sin(uTime*2.0+hash(position.xz)*40.0);
    gl_PointSize=uSize*(60.0/-mv.z);
    gl_Position=projectionMatrix*mv;
  }
`;

const TERRAIN_FRAG = /* glsl */ `
  uniform vec3 uValley;
  uniform vec3 uCrest;
  varying float vH;
  varying float vFog;
  varying float vTwinkle;
  void main(){
    vec2 c=gl_PointCoord-0.5;
    float r=length(c);
    if(r>0.5) discard;
    vec3 col=mix(uValley,uCrest,smoothstep(0.1,0.95,vH));
    float a=(1.0-r*2.0)*vFog*vTwinkle;
    gl_FragColor=vec4(col,a);
  }
`;

/**
 * Animated dot-terrain, drawn with Three.js.
 * Fills its positioned parent. Three is imported on mount so it stays out of the main bundle.
 */
export default function TerrainBackground({ className = "" }) {
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import("three");
      const { EffectComposer } = await import("three/examples/jsm/postprocessing/EffectComposer.js");
      const { RenderPass } = await import("three/examples/jsm/postprocessing/RenderPass.js");
      const { UnrealBloomPass } = await import("three/examples/jsm/postprocessing/UnrealBloomPass.js");
      if (disposed) return;

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const small = window.innerWidth < 768;
      const segments = small ? 110 : 380;

      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
      } catch {
        return; // No WebGL: the page just keeps its plain dark background.
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 1);
      host.appendChild(renderer.domElement);
      renderer.domElement.style.cssText = "display:block;width:100%;height:100%";

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 300);
      camera.position.set(0, CAMERA.y, CAMERA.z);
      camera.lookAt(0, CAMERA.lookY, CAMERA.lookZ);

      const terrainGeo = new THREE.PlaneGeometry(TERRAIN_WIDTH, 260, Math.round((segments * TERRAIN_WIDTH) / 260), segments);
      terrainGeo.rotateX(-Math.PI / 2);
      const terrainMat = new THREE.ShaderMaterial({
        vertexShader: TERRAIN_VERT,
        fragmentShader: TERRAIN_FRAG,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uSize: { value: small ? 1.8 : 2.3 },
          uCamera: { value: camera.position },
          uValley: { value: new THREE.Color(TERRAIN_VALLEY) },
          uCrest: { value: new THREE.Color(TERRAIN_CREST) },
        },
      });
      scene.add(new THREE.Points(terrainGeo, terrainMat));

      const composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.9, 0.6, 0.15);
      composer.addPass(bloom);

      const resize = () => {
        const w = Math.max(host.clientWidth, 1);
        const h = Math.max(host.clientHeight, 1);
        renderer.setSize(w, h, false);
        composer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        // setSize clears the canvas, and the frozen reduced-motion view has no loop to repaint it.
        if (reduced) composer.render();
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(host);

      const mouse = { x: 0, y: 0 };
      const onMove = (e) => {
        mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
        mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
      };
      if (!reduced) window.addEventListener("pointermove", onMove, { passive: true });

      const clock = new THREE.Clock();
      let raf = 0;
      let visible = true;
      const frame = () => {
        const t = clock.getElapsedTime();
        terrainMat.uniforms.uTime.value = t;
        camera.position.x += (mouse.x * 4 - camera.position.x) * 0.04;
        camera.position.y += (CAMERA.y + mouse.y * -1.5 - camera.position.y) * 0.04;
        camera.lookAt(0, CAMERA.lookY, CAMERA.lookZ);
        composer.render();
        if (!reduced && visible) raf = requestAnimationFrame(frame);
      };
      // Pause when the hero scrolls out of view so it doesn't burn the GPU.
      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !reduced) {
          cancelAnimationFrame(raf);
          raf = requestAnimationFrame(frame);
        }
      });
      io.observe(host);
      frame();

      cleanup = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
        window.removeEventListener("pointermove", onMove);
        terrainGeo.dispose();
        terrainMat.dispose();
        bloom.dispose();
        composer.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 -z-10 opacity-70 [mask-image:linear-gradient(to_bottom,black_65%,transparent)] ${className}`}
    />
  );
}
