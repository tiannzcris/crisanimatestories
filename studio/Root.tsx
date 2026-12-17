import React from "react";
import { Composition, Folder } from "remotion";
import { EpisodePlayer } from "./shared/EpisodePlayer";
import { EPISODE_REGISTRY } from "./registry";
import { EpisodeData, GenreId, LanguageGroup } from "./types/episode";

const getTotalFrames = (ep: EpisodeData): number => {
  const fps = ep.fps ?? 30;
  const totalSec = ep.scenes.reduce((acc, s) => acc + s.durationSec, 0);
  return Math.max(fps, Math.round(totalSec * fps));
};

const toFolderLabel = (slug: string): string =>
  slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("-");

export const RemotionRoot: React.FC = () => {
  const languages: LanguageGroup[] = ["pinoy", "english"];

  return (
    <>
      {languages.map((lang) => {
        const langEpisodes = EPISODE_REGISTRY.filter((e) => e.language === lang);
        const genres = Array.from(
          new Set(langEpisodes.map((e) => e.genre))
        ) as GenreId[];

        return (
          <Folder key={lang} name={toFolderLabel(lang)}>
            {genres.map((genre) => {
              const genreEpisodes = langEpisodes.filter(
                (e) => e.genre === genre
              );
              return (
                <Folder key={genre} name={toFolderLabel(genre)}>
                  {genreEpisodes.map((ep) => {
                    const fps = ep.fps ?? 30;
                    const durationInFrames = getTotalFrames(ep);
                    const safeId = ep.id.replace(/[^a-zA-Z0-9-]/g, "-");

                    return (
                      <Folder key={ep.id} name={safeId}>
                        <Composition
                          id={`${safeId}-9x16`}
                          component={EpisodePlayer as unknown as React.ComponentType<Record<string, unknown>>}
                          durationInFrames={durationInFrames}
                          fps={fps}
                          width={1080}
                          height={1920}
                          defaultProps={{ episode: ep }}
                        />
                        <Composition
                          id={`${safeId}-16x9`}
                          component={EpisodePlayer as unknown as React.ComponentType<Record<string, unknown>>}
                          durationInFrames={durationInFrames}
                          fps={fps}
                          width={1920}
                          height={1080}
                          defaultProps={{ episode: ep }}
                        />
                      </Folder>
                    );
                  })}
                </Folder>
              );
            })}
          </Folder>
        );
      })}
    </>
  );
};
