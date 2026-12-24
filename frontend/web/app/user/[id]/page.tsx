"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { AlbumCard } from "@/components/Cards";
import { useAuth } from "@/lib/auth";

export default function UserProfilePage() {
  const params = useParams<{ id: string }>();
  const userId = params.id;
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();

  const { data: profile, isLoading } = useQuery({
    queryKey: ["user-profile", userId],
    queryFn: () => api.getUserProfile(userId),
    enabled: !!userId,
  });

  const { data: playlists } = useQuery({
    queryKey: ["user-playlists", userId],
    queryFn: () => api.getPublicPlaylists(userId),
    enabled: !!userId,
  });

  const followQuery = useQuery({
    queryKey: ["is-following-user", userId],
    queryFn: () => api.isFollowing("User", userId),
    enabled: !!userId && !!currentUser,
  });

  const followMutation = useMutation({
    mutationFn: () => {
      if (followQuery.data?.following) return api.unfollow("User", userId);
      return api.follow("User", userId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["is-following-user", userId] });
    },
  });

  if (isLoading) {
    return <div className="container-app py-20 text-center text-fg-muted">بارگذاری…</div>;
  }

  if (!profile) {
    return (
      <div className="container-app py-20 text-center">
        <p className="text-fg-muted">کاربر یافت نشد.</p>
        <Link href="/" className="mt-4 inline-block text-accent hover:underline">→ خانه</Link>
      </div>
    );
  }

  const isSelf = currentUser?.id === profile.id;

  return (
    <div className="container-app py-6 md:py-10">
      {/* Profile header */}
      <div className="mb-8 flex items-center gap-4">
        <div className="h-20 w-20 md:h-24 md:w-24 rounded-full bg-gradient-to-br from-accent/30 to-accent-strong/20 flex items-center justify-center text-3xl font-bold text-accent">
          {(profile.displayName ?? profile.username).charAt(0).toUpperCase()}
        </div>
        <div className="flex-1">
          <h1 className="text-2xl md:text-3xl font-bold text-fg">
            {profile.displayName ?? profile.username}
          </h1>
          <p className="text-sm text-fg-muted">@{profile.username}</p>
          <div className="mt-2 flex gap-4 text-xs text-fg-muted">
            <span><strong className="text-fg">{profile.followersCount}</strong> دنبال‌کننده</span>
            <span><strong className="text-fg">{profile.followingCount}</strong> دنبال‌شده</span>
            <span><strong className="text-fg">{profile.publicPlaylistsCount}</strong> پلی‌لیست عمومی</span>
          </div>
        </div>
        {!isSelf && currentUser && (
          <Button
            variant={followQuery.data?.following ? "secondary" : "primary"}
            loading={followMutation.isPending}
            onClick={() => followMutation.mutate()}
          >
            {followQuery.data?.following ? "✓ دنبال‌شده" : "+ دنبال‌کردن"}
          </Button>
        )}
      </div>

      {/* Public playlists */}
      <section>
        <h2 className="mb-4 text-xl font-semibold text-fg">پلی‌لیست‌های عمومی</h2>
        {playlists && playlists.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6">
            {playlists.map((p) => (
              <Link
                key={p.id}
                href={`/playlist/${p.id}`}
                className="rounded-lg border border-border bg-bg-elevated p-3 transition hover:border-border-strong hover:bg-bg-hover"
              >
                <div className="mb-3 aspect-square w-full overflow-hidden rounded-md bg-gradient-to-br from-accent/30 to-accent-strong/20">
                  <div className="flex h-full w-full items-center justify-center text-3xl text-accent">♪</div>
                </div>
                <h3 className="truncate text-sm font-medium text-fg">{p.title}</h3>
                <p className="truncate text-xs text-fg-muted">{p.trackCount} ترک</p>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-md border border-border bg-bg-elevated p-8 text-center">
            <p className="text-sm text-fg-muted">پلی‌لیست عمومی وجود ندارد.</p>
          </div>
        )}
      </section>

      <Link
        href="/feed"
        className="mt-6 inline-block rounded-md border border-border bg-bg-elevated px-4 py-2 text-sm hover:bg-bg-hover"
      >
        → فید فعالیت
      </Link>
    </div>
  );
}
