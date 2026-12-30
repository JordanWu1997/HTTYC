import type { PlaygroundSurface } from '../core/types';
import type { HttycWorldObject } from './types';
import { YarnBallObject } from './YarnBallObject';
import { PaperBoxObject } from './PaperBoxObject';
import { FeatherWandObject } from './FeatherWandObject';
import { CatnipObject } from './CatnipObject';
import { DeskCupObject } from './DeskCupObject';
import { LaserPointerObject } from './LaserPointerObject';
import { FoodBowlObject } from './FoodBowlObject';
import { WaterDishObject } from './WaterDishObject';
import { LitterBoxObject } from './LitterBoxObject';
import { CatBedObject } from './CatBedObject';

/**
 * Manages HTTYC's dedicated #httyc-objects-layer (separate from host website DOM!)
 * and steps/toggles/notifies all pluggable HttycWorldObject instances cleanly.
 */
export class ObjectRegistry {
  private readonly items = new Map<string, HttycWorldObject>();
  private readonly listeners = new Set<() => void>();
  private layerEl: HTMLElement | null = null;

  mount(rootEl: HTMLElement): void {
    const doc = rootEl?.ownerDocument || document;
    let layer = doc.getElementById('httyc-objects-layer') as HTMLElement | null;
    if (!layer) {
      layer = doc.createElement('div');
      layer.id = 'httyc-objects-layer';
      layer.className = 'httyc-objects-layer';
      layer.setAttribute('aria-label', 'HTTYC Interactive World Objects');
      rootEl.appendChild(layer);
    }
    this.layerEl = layer;
    for (const obj of this.items.values()) {
      obj.mount(layer);
    }
  }

  register<T extends HttycWorldObject>(obj: T): T {
    this.items.set(obj.id, obj);
    if (this.layerEl) obj.mount(this.layerEl);
    this.emit();
    return obj;
  }

  unregister(id: string): void {
    const obj = this.items.get(id);
    if (!obj) return;
    obj.unmount();
    this.items.delete(id);
    this.emit();
  }

  get<T extends HttycWorldObject = HttycWorldObject>(id: string): T | undefined {
    return this.items.get(id) as T | undefined;
  }

  list(): HttycWorldObject[] {
    return Array.from(this.items.values());
  }

  toggle(id: string, on?: boolean): boolean {
    const obj = this.items.get(id);
    if (!obj) return false;
    const res = obj.toggle(on);
    this.emit();
    return res;
  }

  stepAll(dt: number, surfaces: PlaygroundSurface[]): void {
    for (const obj of this.items.values()) {
      obj.step(dt, surfaces);
    }
  }

  onChange(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  emit(): void {
    for (const cb of this.listeners) {
      try { cb(); } catch {}
    }
  }

  destroy(): void {
    for (const obj of this.items.values()) {
      obj.unmount();
    }
    this.items.clear();
    this.listeners.clear();
    this.layerEl?.remove?.();
    this.layerEl = null;
  }
}

export function createDefaultObjectRegistry(): {
  registry: ObjectRegistry;
  yarn: YarnBallObject;
  box: PaperBoxObject;
  feather: FeatherWandObject;
  catnip: CatnipObject;
  cup: DeskCupObject;
  laser: LaserPointerObject;
  foodBowl: FoodBowlObject;
  waterDish: WaterDishObject;
  litterBox: LitterBoxObject;
  catBed: CatBedObject;
} {
  const registry = new ObjectRegistry();
  const foodBowl = registry.register(new FoodBowlObject());
  const waterDish = registry.register(new WaterDishObject());
  const litterBox = registry.register(new LitterBoxObject());
  const catBed = registry.register(new CatBedObject());
  const yarn = registry.register(new YarnBallObject());
  const box = registry.register(new PaperBoxObject());
  const feather = registry.register(new FeatherWandObject());
  const catnip = registry.register(new CatnipObject());
  const cup = registry.register(new DeskCupObject());
  const laser = registry.register(new LaserPointerObject());
  return { registry, yarn, box, feather, catnip, cup, laser, foodBowl, waterDish, litterBox, catBed };
}
