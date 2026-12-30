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
