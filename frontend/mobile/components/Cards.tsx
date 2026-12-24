/**
 * کامپوننت‌های مشترک: AlbumCard, ArtistCard, TrackRow, TrackList.
 */
import React from "react";
import { View, Text, Pressable, Image, StyleSheet } from "react-native";
import { router } from "expo-router";
import { usePlayer } from "@/lib/player-store";
import { colors } from "@/lib/theme";
import type { Album, Artist, Track } from "@/lib/api";

export function AlbumCard({ album }: { album: Album }) {
  return (
    <Pressable
      style={styles.albumCard}
      onPress={() => router.push(`/album/${album.id}`)}
    >
      <View style={styles.albumCover}>
        {album.coverUrl ? (
          <Image source={{ uri: album.coverUrl }} style={styles.albumCoverImg} />
        ) : (
          <Text style={styles.albumCoverPlaceholder}>{album.title.charAt(0)}</Text>
        )}
      </View>
      <Text style={styles.albumTitle} numberOfLines={1}>{album.title}</Text>
      <Text style={styles.albumArtist} numberOfLines={1}>{album.artistName}</Text>
    </Pressable>
  );
}

export function ArtistCard({ artist }: { artist: Artist }) {
  return (
    <Pressable
      style={styles.artistCard}
      onPress={() => router.push(`/artist/${artist.id}`)}
    >
      <View style={styles.artistCover}>
        {artist.imageUrl ? (
          <Image source={{ uri: artist.imageUrl }} style={styles.artistCoverImg} />
        ) : (
          <Text style={styles.artistPlaceholder}>{artist.name.charAt(0)}</Text>
        )}
      </View>
      <Text style={styles.artistName} numberOfLines={1}>{artist.name}</Text>
      <Text style={styles.artistLabel}>هنرمند</Text>
    </Pressable>
  );
}

export function TrackRow({
  track,
  index,
  queue,
}: {
  track: Track;
  index?: number;
  queue?: Track[];
}) {
  const { currentTrack, isPlaying, play, togglePlay } = usePlayer();
  const isCurrent = currentTrack?.id === track.id;
  const fullQueue = queue ?? [track];

  return (
    <Pressable
      style={({ pressed }) => [
        styles.trackRow,
        isCurrent && styles.trackRowActive,
        pressed && styles.trackRowPressed,
      ]}
      onLongPress={() => {
        // در V2: نمایش context menu با گزینه‌های دانلود (Premium)، پسندیدن، افزودن به پلی‌لیست
      }}
      onPress={() => (isCurrent ? togglePlay() : play(track, fullQueue))}
    >
      <View style={styles.trackIndexCol}>
        {isCurrent && isPlaying ? (
          <Text style={styles.trackPlayIcon}>{"\u275A\u275A"}</Text>
        ) : (
          <Text style={styles.trackIndex}>{index ?? track.trackNumber}</Text>
        )}
      </View>
      <View style={styles.trackInfoCol}>
        <Text
          style={[styles.trackTitle, isCurrent && styles.trackTitleActive]}
          numberOfLines={1}
        >
          {track.title}
        </Text>
        <Text style={styles.trackArtist} numberOfLines={1}>{track.artistName}</Text>
      </View>
      <Text style={styles.trackDuration}>{formatMs(track.durationMs)}</Text>
    </Pressable>
  );
}

export function TrackList({ tracks }: { tracks: Track[] }) {
  return (
    <View>
      {tracks.map((t, i) => (
        <TrackRow key={t.id} track={t} index={i + 1} queue={tracks} />
      ))}
    </View>
  );
}

function formatMs(ms: number): string {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

const styles = StyleSheet.create({
  albumCard: {
    flex: 1,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 8,
    margin: 4,
  },
  albumCover: {
    aspectRatio: 1,
    backgroundColor: colors.bgMuted,
    borderRadius: 6,
    marginBottom: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  albumCoverImg: {
    width: "100%",
    height: "100%",
    borderRadius: 6,
  },
  albumCoverPlaceholder: {
    fontSize: 36,
    fontWeight: "bold",
    color: colors.accent,
  },
  albumTitle: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.fg,
  },
  albumArtist: {
    fontSize: 11,
    color: colors.fgMuted,
    marginTop: 2,
  },
  artistCard: {
    flex: 1,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    margin: 4,
    alignItems: "center",
  },
  artistCover: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.bgMuted,
    marginBottom: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  artistCoverImg: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  artistPlaceholder: {
    fontSize: 28,
    fontWeight: "bold",
    color: colors.accent,
  },
  artistName: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.fg,
  },
  artistLabel: {
    fontSize: 11,
    color: colors.fgMuted,
    marginTop: 2,
  },
  trackRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 6,
    gap: 12,
  },
  trackRowActive: {
    backgroundColor: colors.bgHover,
  },
  trackRowPressed: {
    backgroundColor: colors.bgHover,
  },
  trackIndexCol: {
    width: 28,
    alignItems: "center",
  },
  trackIndex: {
    fontSize: 13,
    color: colors.fgMuted,
  },
  trackPlayIcon: {
    fontSize: 12,
    color: colors.accent,
  },
  trackInfoCol: {
    flex: 1,
  },
  trackTitle: {
    fontSize: 14,
    color: colors.fg,
  },
  trackTitleActive: {
    color: colors.accent,
  },
  trackArtist: {
    fontSize: 12,
    color: colors.fgMuted,
    marginTop: 2,
  },
  trackDuration: {
    fontSize: 12,
    color: colors.fgMuted,
  },
});
