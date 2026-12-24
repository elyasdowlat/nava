using Microsoft.EntityFrameworkCore;
using Nava.Core.Entities;
using Nava.Data;

namespace Nava.Services.Notifications;

public record NotificationDto(
    Guid Id,
    string Type,
    string Title,
    string? Body,
    string? Data,
    DateTime CreatedAt,
    bool IsRead)
{
    public static NotificationDto From(Notification n) => new(
        n.Id, n.Type, n.Title, n.Body, n.Data, n.CreatedAt, n.IsRead);
}

public interface INotificationService
{
    Task<List<NotificationDto>> GetNotificationsAsync(Guid userId, int limit = 20, CancellationToken ct = default);
    Task<int> GetUnreadCountAsync(Guid userId, CancellationToken ct = default);
    Task MarkAsReadAsync(Guid notificationId, Guid userId, CancellationToken ct = default);
    Task MarkAllAsReadAsync(Guid userId, CancellationToken ct = default);
    Task CreateAsync(Guid userId, string type, string title, string? body, string? data, CancellationToken ct = default);
}

public class NotificationService : INotificationService
{
    private readonly NavaDbContext _db;

    public NotificationService(NavaDbContext db)
    {
        _db = db;
    }

    public async Task<List<NotificationDto>> GetNotificationsAsync(Guid userId, int limit = 20, CancellationToken ct = default)
    {
        return await _db.Notifications
            .Where(n => n.UserId == userId)
            .OrderByDescending(n => n.CreatedAt)
            .Take(limit)
            .Select(n => NotificationDto.From(n))
            .ToListAsync(ct);
    }

    public async Task<int> GetUnreadCountAsync(Guid userId, CancellationToken ct = default)
    {
        return await _db.Notifications
            .CountAsync(n => n.UserId == userId && n.ReadAt == null, ct);
    }

    public async Task MarkAsReadAsync(Guid notificationId, Guid userId, CancellationToken ct = default)
    {
        var notif = await _db.Notifications
            .FirstOrDefaultAsync(n => n.Id == notificationId && n.UserId == userId, ct);
        if (notif is not null && notif.ReadAt == null)
        {
            notif.ReadAt = DateTime.UtcNow;
            await _db.SaveChangesAsync(ct);
        }
    }

    public async Task MarkAllAsReadAsync(Guid userId, CancellationToken ct = default)
    {
        var unread = await _db.Notifications
            .Where(n => n.UserId == userId && n.ReadAt == null)
            .ToListAsync(ct);

        foreach (var n in unread)
            n.ReadAt = DateTime.UtcNow;

        if (unread.Count > 0)
            await _db.SaveChangesAsync(ct);
    }

    public async Task CreateAsync(Guid userId, string type, string title, string? body, string? data, CancellationToken ct = default)
    {
        _db.Notifications.Add(new Notification
        {
            UserId = userId,
            Type = type,
            Title = title,
            Body = body,
            Data = data
        });
        await _db.SaveChangesAsync(ct);
    }
}
