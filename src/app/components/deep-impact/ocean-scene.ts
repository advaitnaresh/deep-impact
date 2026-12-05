import * as THREE from 'three';
import { OceanCell, OceanScenario, cellTemperature } from '../../core/deep-impact/ocean-model';

export class OceanScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(38, 1, .1, 100);
  private objects = new THREE.Group();
  private observer: ResizeObserver;
  private frame = 0;
  private start = performance.now();
  private plumeMaterials: THREE.MeshBasicMaterial[] = [];
  private reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.scene.background = new THREE.Color('#061522');
    this.scene.fog = new THREE.Fog('#061522', 18, 45);
    this.camera.position.set(14, 12, 20);
    this.camera.lookAt(0, -2, 0);
    this.scene.add(this.objects);
    this.scene.add(new THREE.HemisphereLight(0xc6f6ff, 0x101725, 2));
    const light = new THREE.DirectionalLight(0xffffff, 1.6);
    light.position.set(-4, 12, 8);
    this.scene.add(light);
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    this.resize();
    this.animate();
  }

  update(cells: OceanCell[], threshold: number, scenario: OceanScenario, discharge: boolean, slice: number) {
    this.objects.traverse(object => {
      if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) { object.geometry.dispose(); (object.material as THREE.Material).dispose(); }
    });
    this.objects.clear();
    this.plumeMaterials = [];
    const water = new THREE.Mesh(new THREE.PlaneGeometry(13, 6.8), new THREE.MeshBasicMaterial({ color: '#24b8c5', transparent: true, opacity: .10, side: THREE.DoubleSide, depthWrite: false }));
    water.rotation.x = -Math.PI / 2;
    water.position.y = .3;
    this.objects.add(water);
    // A schematic shoreline anchors the model geographically; the cell grid is illustrative.
    const coast = new THREE.Mesh(new THREE.BoxGeometry(2, .28, 6.8), new THREE.MeshStandardMaterial({ color: '#34515a', roughness: 1 }));
    coast.position.set(-6.5, .12, 0);
    this.objects.add(coast);
    if (scenario === 'warming_plus_discharge' && discharge) {
      const outfall = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 1.7, 10), new THREE.MeshBasicMaterial({ color: '#ffbf64' }));
      outfall.rotation.z = Math.PI / 2;
      outfall.position.set(-5.7, -.2, 0);
      this.objects.add(outfall);
    }
    const floorGeometry = new THREE.PlaneGeometry(12, 6, 12, 6);
    const positions = floorGeometry.attributes['position'];
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i) + 6;
      const z = positions.getY(i) + 3;
      positions.setZ(i, -(40 + x * 13 + 9 * Math.sin(z * .9)) / 30);
    }
    floorGeometry.computeVertexNormals();
    const floor = new THREE.Mesh(floorGeometry, new THREE.MeshStandardMaterial({ color: '#17394b', wireframe: true, transparent: true, opacity: .65, side: THREE.DoubleSide }));
    floor.rotation.x = -Math.PI / 2;
    this.objects.add(floor);
    for (const cell of cells) {
      if (cell.depth > slice + 10) continue;
      const hot = cellTemperature(cell, scenario, discharge) > threshold;
      const plume = scenario === 'warming_plus_discharge' && discharge && cell.plume > .3;
      if (!cell.habitat && !hot && !plume) continue;
      const overlap = cell.habitat && hot;
      const geometry = new THREE.BoxGeometry(.89, .58, .89);
      const material = new THREE.MeshBasicMaterial({ color: overlap ? '#fff0af' : hot ? '#ff934f' : plume ? '#ffbf64' : '#2cd4df', transparent: true, opacity: overlap ? .88 : plume ? .38 : .24, depthWrite: false });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(cell.x - 5.5, -cell.depth / 30, cell.z - 2.5);
      this.objects.add(mesh);
      if (plume && !overlap) this.plumeMaterials.push(material);
      if (overlap) {
        const outline = new THREE.LineSegments(new THREE.EdgesGeometry(geometry), new THREE.LineBasicMaterial({ color: '#fff8cc', transparent: true, opacity: .8 }));
        outline.position.copy(mesh.position);
        this.objects.add(outline);
      }
    }
  }

  private resize() { const width = this.canvas.clientWidth || 1; const height = this.canvas.clientHeight || 1; this.renderer.setSize(width, height, false); this.camera.aspect = width / height; this.camera.updateProjectionMatrix(); }
  startDive() { this.start = performance.now(); }
  private animate = () => {
    this.frame = requestAnimationFrame(this.animate);
    if (!this.reduceMotion) {
      const now = performance.now();
      const t = Math.min(1, (now - this.start) / 1800);
      this.camera.position.y = 16 - 4 * (t * t * (3 - 2 * t));
      this.camera.lookAt(0, -2, 0);
      const opacity = .31 + .08 * (1 + Math.sin(now / 550));
      for (const material of this.plumeMaterials) material.opacity = opacity;
    }
    this.renderer.render(this.scene, this.camera);
  };
  destroy() { cancelAnimationFrame(this.frame); this.observer.disconnect(); this.objects.traverse(object => { if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) { object.geometry.dispose(); (object.material as THREE.Material).dispose(); } }); this.renderer.dispose(); }
}
