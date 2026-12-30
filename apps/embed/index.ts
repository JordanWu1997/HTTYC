/**
 * HTTYC (How To Train Your Cat) — Public Embed SDK Entrypoint (apiVersion = 1)
 */

export {
  apiVersion,
  mountHttyc,
  type HttycGoToOptions,
  type HttycHandle,
  type HttycMood,
  type HttycMountOptions,
} from './runtime';

export {
  ObjectRegistry,
  createDefaultObjectRegistry,
  BaseCareObject,
  FoodBowlObject,
  WaterDishObject,
  LitterBoxObject,
  CatBedObject,
  PaperBoxObject,
  YarnBallObject,
  FeatherWandObject,
  CatnipObject,
  DeskCupObject,
  LaserPointerObject,
  type HttycWorldObject,
  type HttycObjectKind,
  type HttycCareMode,
  type HttycObjectPoint,
} from '../../packages/objects/index';

export {
  BEHAVIOR_WARDROBE,
  BEHAVIOR_GROUPS,
  mountCareDockPanel,
  mountTrickBarPanel,
  mountConfigPanel,
  mountPlaygroundArena,
  type BehaviorWardrobeEntry,
  type CareDockController,
  type TrickBarController,
  type ConfigPanelController,
  type ConfigPanelOptions,
  type PlaygroundArenaController,
} from '../../packages/ui/index';

export {
  HttycLlmClient,
  parseOpenAiSseLine,
  type ChatContentPart,
  type HttycLlmClientOptions,
  type OpenAiChatMessage,
  type OpenAiModelItem,
} from '../../packages/llm-client/index';

export {
  PhysicsEngine,
  PHYSICS,
  EnvironmentScanner,
  NavigationSystem,
  KittyBrain,
  PerceptionSystem,
  BodyLanguageController,
  LivingEnvironment,
  InteractiveProps,
  SoundAndTactile,
} from '../../packages/core/index';
