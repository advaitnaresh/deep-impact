import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OceanCell, OceanScenario, OceanSpecies, cellTemperature } from '../../core/deep-impact/ocean-model';

export class OceanScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(38, 1, .1, 100);
  private objects = new THREE.Group();
  private observer: ResizeObserver;
  private frame = 0;
  private start = performance.now();
  private plumeMaterials: THREE.MeshBasicMaterial[] = [];
  private marineLife: { model: THREE.Group; baseY: number; phase: number }[] = [];
  private readonly models = new Map<string, THREE.Group>();
  private destroyed = false;
  private reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(private canvas: HTMLCanvasElement, private onModelsReady: () => void) {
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
    const loader = new GLTFLoader();
    for (const [id, file] of [['cod', 'atlantic-cod.glb'], ['lobster', 'american-lobster.glb']]) {
      loader.load(new URL(`assets/models/${file}`, document.baseURI).href, gltf => {
        if (this.destroyed) return;
        this.models.set(id, gltf.scene);
        this.onModelsReady();
      }, undefined, () => { /* Retain the labeled schematic if an asset fails to load. */ });
    }
  }

  update(cells: OceanCell[], species: OceanSpecies, scenario: OceanScenario, discharge: boolean, slice: number) {
    const threshold = species.threshold;
    this.objects.traverse(object => {
      if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) {
        object.geometry.dispose();
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) material.dispose();
      }
      if (object instanceof THREE.Sprite) { object.material.map?.dispose(); object.material.dispose(); }
    });
    this.objects.clear();
    this.plumeMaterials = [];
    this.marineLife = [];
    const water = new THREE.Mesh(new THREE.PlaneGeometry(13, 6.8), new THREE.MeshBasicMaterial({ color: '#24b8c5', transparent: true, opacity: .10, side: THREE.DoubleSide, depthWrite: false }));
    water.rotation.x = -Math.PI / 2;
    water.position.y = .3;
    this.objects.add(water);
    // A schematic shoreline anchors the model geographically; the cell grid is illustrative.
    const coast = new THREE.Mesh(new THREE.BoxGeometry(2, .28, 6.8), new THREE.MeshStandardMaterial({ color: '#34515a', roughness: 1 }));
    coast.position.set(-6.5, .12, 0);
    this.objects.add(coast);
    const facility = new THREE.Mesh(new THREE.BoxGeometry(1.25, .8, 1.15), new THREE.MeshStandardMaterial({ color: '#7cabb2', roughness: .8 }));
    facility.position.set(-6.4, .65, 0);
    this.objects.add(facility);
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
    this.addMarineLife(cells, species, scenario, discharge, slice);
  }

  private addMarineLife(cells: OceanCell[], species: OceanSpecies, scenario: OceanScenario, discharge: boolean, slice: number) {
    const habitat = cells.filter(cell => cell.habitat).sort((a, b) => a.depth - b.depth || a.x - b.x || a.z - b.z);
    // Sample fixed habitat cells before filtering by depth, so changing the slice reveals the same markers.
    const count = Math.min(4, habitat.length);
    const examples = Array.from({ length: count }, (_, index) => habitat[Math.floor((index + .5) * habitat.length / count)]);
    for (const [index, cell] of examples.entries()) {
      if (cell.depth > slice + 10) continue;
      const above = cellTemperature(cell, scenario, discharge) > species.threshold;
      const model = this.makeAnimal(species.id, above);
      model.position.set(cell.x - 5.5, -cell.depth / 30 + .1, cell.z - 2.5);
      model.rotation.y = -.35 + index * .22;
      model.scale.setScalar(1.8);
      if (index === 0 || index === examples.length - 1) this.addLabel(model, species.name, cell.depth, above);
      this.objects.add(model);
      this.marineLife.push({ model, baseY: model.position.y, phase: index * 1.7 });
    }
  }

  private addLabel(animal: THREE.Group, name: string, depth: number, above: boolean) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 112;
    const context = canvas.getContext('2d')!;
    context.fillStyle = 'rgba(3, 19, 28, .93)';
    context.beginPath();
    context.roundRect(2, 2, 508, 108, 18);
    context.fill();
    context.fillStyle = above ? '#ff927e' : '#76f3e8';
    context.beginPath();
    context.arc(30, 36, 10, 0, Math.PI * 2);
    context.fill();
    context.font = '600 31px Inter, sans-serif';
    context.fillStyle = '#ffffff';
    context.fillText(name, 52, 47);
    context.font = '23px Inter, sans-serif';
    context.fillStyle = '#cce5e7';
    context.fillText(`${depth} m · ${above ? 'above' : 'below'} demo threshold`, 52, 85);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false }));
    label.position.set(0, .65, 0);
    label.scale.set(3.3, .72, 1);
    label.renderOrder = 110;
    animal.add(label);
  }

  private makeAnimal(speciesId: string, above: boolean): THREE.Group {
    const animal = new THREE.Group();
    const source = this.models.get(speciesId);
    if (source) {
      const model = source.clone(true);
      const bounds = new THREE.Box3().setFromObject(model);
      const center = bounds.getCenter(new THREE.Vector3());
      const size = bounds.getSize(new THREE.Vector3());
      const extent = Math.max(size.x, size.y, size.z);
      if (extent > 0) {
        model.position.sub(center);
        model.scale.setScalar(1.15 / extent);
        model.position.multiplyScalar(1.15 / extent);
      }
      model.traverse(object => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry = object.geometry.clone();
        const material = object.material;
        const clone = (original: THREE.Material) => {
          const copy = original.clone();
          copy.transparent = true;
          copy.depthTest = false;
          copy.depthWrite = false;
          return copy;
        };
        object.material = Array.isArray(material) ? material.map(clone) : clone(material);
        object.renderOrder = 100;
      });
      animal.add(model);
      return animal;
    }
    const color = above ? '#ff745d' : '#76f3e8';
    const material = new THREE.MeshStandardMaterial({ color, roughness: .5, emissive: color, emissiveIntensity: .22, transparent: true, opacity: 1, depthTest: false, depthWrite: false });
    const add = (geometry: THREE.BufferGeometry, x: number, y: number, z: number, scale: [number, number, number]) => {
      const mesh = new THREE.Mesh(geometry, material.clone());
      mesh.position.set(x, y, z);
      mesh.scale.set(...scale);
      mesh.renderOrder = 100;
      animal.add(mesh);
      return mesh;
    };
    if (speciesId === 'cod') {
      add(new THREE.SphereGeometry(1, 14, 10), 0, 0, 0, [.48, .24, .18]);
      const tail = add(new THREE.ConeGeometry(.29, .42, 3), -.55, 0, 0, [1, 1, .6]);
      tail.rotation.z = -Math.PI / 2;
      const fin = add(new THREE.ConeGeometry(.15, .2, 3), -.03, .23, 0, [1, 1, .7]);
      fin.rotation.z = -.35;
      const eye = add(new THREE.SphereGeometry(.045, 8, 6), .31, .08, .16, [1, 1, 1]);
      (eye.material as THREE.MeshStandardMaterial).color.set('#062832');
      (eye.material as THREE.MeshStandardMaterial).emissive.set('#000000');
    } else if (speciesId === 'lobster') {
      add(new THREE.SphereGeometry(1, 12, 8), 0, 0, 0, [.38, .18, .23]);
      add(new THREE.SphereGeometry(1, 10, 8), -.38, -.03, 0, [.22, .12, .16]);
      add(new THREE.SphereGeometry(1, 10, 8), .42, 0, -.25, [.25, .11, .14]);
      add(new THREE.SphereGeometry(1, 10, 8), .42, 0, .25, [.25, .11, .14]);
    } else {
      const shell = add(new THREE.SphereGeometry(1, 14, 10), 0, 0, 0, [.37, .12, .34]);
      shell.rotation.z = -.2;
      add(new THREE.ConeGeometry(.2, .28, 5), -.18, .06, 0, [1, .8, 1]);
    }
    return animal;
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
      for (const animal of this.marineLife) {
        animal.model.position.y = animal.baseY + .08 * Math.sin(now / 900 + animal.phase);
      }
    }
    this.renderer.render(this.scene, this.camera);
  };
  destroy() { this.destroyed = true; cancelAnimationFrame(this.frame); this.observer.disconnect(); this.objects.traverse(object => { if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) {
        object.geometry.dispose();
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) material.dispose();
      } }); this.renderer.dispose(); }
}
