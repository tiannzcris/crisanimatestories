import { EpisodeData } from "./types/episode";

// Pinoy Episodes
import pinoyDramaEp01 from "../content/pinoy/pinoy-drama/ep01-sample-drama/episode.json";
import pinoyDramaEp02 from "../content/pinoy/pinoy-drama/ep02-magsasaka-demo/episode.json";
import pinoyHorrorEp01 from "../content/pinoy/horror/ep01-huling-biyahe/episode.json";
import pinoyHorrorEp02 from "../content/pinoy/horror/ep02-suki-sa-tindahan/episode.json";

// English Episodes
import englishZackEp01 from "../content/english/zack-explainers/ep01-point-nemo-en/episode.json";

/**
 * Central episode registry.
 * Whenever you generate a new episode JSON via pipeline/story_generator.py
 * (or build_episode.py --register), it gets listed here and automatically
 * appears grouped by Language -> Genre in Remotion Studio!
 */
export const EPISODE_REGISTRY: EpisodeData[] = [
  pinoyDramaEp01 as unknown as EpisodeData,
  pinoyDramaEp02 as unknown as EpisodeData,
  pinoyHorrorEp01 as unknown as EpisodeData,
  pinoyHorrorEp02 as unknown as EpisodeData,
  englishZackEp01 as unknown as EpisodeData,
];
