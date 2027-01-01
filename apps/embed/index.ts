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
  CatAction,
  ActionRegistry,
  createDefaultActionConfigs,
  MAX_CUSTOM_AUDIO_DATA_URL_BYTES,
  type ActionSoundConfig,
  type CatActionConfig,
  type CatActionPatch,
  type ActionRegistryOptions,
  type ActionStickerPack,
} from '../../packages/actions/index';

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
  mountStickerInspector,
  validateAudioUpload,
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
  HTTYC_COAT_PALETTE,
  HTTYC_PROP_PALETTE,
  resolveCoatPalette,
  type CoatPaletteSpec,
} from '../../packages/core/index';
