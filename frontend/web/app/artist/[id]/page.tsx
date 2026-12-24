"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { AlbumCard, TrackList } from "@/components/Cards";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth";

export default function ArtistPage() {
  const params = useParams<{ id: string }>();
  const artistId = params.id;
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const { data: artist, isLoading, error } = useQuery({
    queryKey: ["artist", artistId],
    queryFn: () => api.getArtist(artistId),
    enabled: !!artistId,
  });

  const followQuery = useQuery({
    queryKey: ["is-following-artist", artistId],
    queryFn: () => api.isFollowing("Artist", artistId),
    enabled: !!artistId && isAuthenticated,
  });

  const followMutation = useMutation({
    mutationFn: () => {
      if (followQuery.data?.following) {
        return api.unfollow("Artist", artistId);
      }
      return api.follow("Artist", artistId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["is-following-artist", artistId] });
    },
  });

  if (isLoading) {
    return (
      <div className="container-app py-10 animate-pulse">
        <div className="flex flex-col items-center gap-4">
          <div className="h-32 w-32 rounded-full bg-bg-muted" />
          <div className="h-8 w-48 bg-bg-muted rounded" />
        </div>
      </div>
    );
  }

  if (error || !artist) {
    return (
      <div className="container-app py-20 text-center">
        <p className="text-fg-muted">هنرمند یافت نشد.</p>
        <Link href="/" className="mt-4 inline-block text-accent hover:underline">بازگشت به خانه</Link>
      </div>
    );
  }

  return (
    <div className="container-app py-6 md:py-10">
      {/* Hero */}
      <section className="mb-10 flex flex-col items-center gap-4">
        <div className="h-32 w-32 md:h-48 md:w-48 overflow-hidden rounded-full bg-gradient-to-br from-accent/30 to-accent-strong/20">
          {artist.imageUrl ? (
            <img src={artist.imageUrl} alt={artist.name} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-5xl font-bold text-accent">
              {artist.name.charAt(0)}
            </div>
          )}
        </div>
        <h1 className="text-3xl md:text-5xl font-bold text-fg">{artist.name}</h1>
        <p className="text-sm text-fg-muted">
          {artist.monthlyListeners.toLocaleString("fa-IR")} شنوندهٔ ماهانه
        </p>
        {artist.bio && (
          <p className="max-w-xl text-center text-xs text-fg-muted">{artist.bio}</p>
        )}
        {isAuthenticated && (
          <Button
            variant={followQuery.data?.following ? "secondary" : "primary"}
            loading={followMutation.isPending}
            onClick={() => followMutation.mutate()}
            className="mt-2"
          >
            {followQuery.data?.following ? "✓ دنبال‌شده" : "+ دنبال‌کردن"}
          </Button>
        )}
      </section>

      {/* Top tracks */}
      {artist.topTracks.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-4 text-xl font-semibold text-fg">محبوب‌ترین‌ها</h2>
          <TrackList tracks={artist.topTracks.slice(0, 5)} showAlbum={false} />
        </section>
      )}

      {/* Albums */}
      {artist.albums.length > 0 && (
        <section>
          <h2 className="mb-4 text-xl font-semibold text-fg">آلبوم‌ها</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6">
            {artist.albums.map((a) => (
              <AlbumCard key={a.id} album={a} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
