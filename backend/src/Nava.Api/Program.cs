using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Nava.Api.Auth;
using Nava.Core.Configuration;
using Nava.Data;
using Nava.Data.Seed;
using Nava.Services.Ads;
using Nava.Services.Auth;
using Nava.Services.Catalog;
using Nava.Services.Infrastructure.Sms;
using Nava.Services.Library;
using Nava.Services.Notifications;
using Nava.Services.Playback;
using Nava.Services.Recommendations;
using Nava.Services.Search;
using Nava.Services.Social;
using Scalar.AspNetCore;
using Serilog;

var builder = WebApplication.CreateBuilder(args);

// --- Serilog (فایل + کنسول) ---
builder.Host.UseSerilog((ctx, lc) => lc
    .ReadFrom.Configuration(ctx.Configuration)
    .Enrich.FromLogContext()
    .WriteTo.Console()
    .WriteTo.File("logs/nava-.log", rollingInterval: RollingInterval.Day));

// --- Options ---
builder.Services.Configure<AppOptions>(builder.Configuration.GetSection(AppOptions.SectionName));
builder.Services.Configure<SmsOptions>(builder.Configuration.GetSection(SmsOptions.SectionName));
builder.Services.Configure<JwtOptions>(builder.Configuration.GetSection(JwtOptions.SectionName));

// --- DbContext (SQL Server در Production — SQLite در Development برای راه‌اندازی سریع) ---
// در Development با تنظیم "Database:Provider": "Sqlite" نیازی به SQL Server نیست؛
// دیتابیس SQLite با EnsureCreated ساخته می‌شود (nava-dev.db).
var databaseProvider = builder.Configuration["Database:Provider"] ?? "SqlServer";
var connectionString = builder.Configuration.GetConnectionString("Default")
    ?? throw new InvalidOperationException("ConnectionStrings:Default در پیکربندی یافت نشد.");

builder.Services.AddDbContext<NavaDbContext>(options =>
{
    var useSqlite = builder.Environment.IsDevelopment()
                    && databaseProvider.Equals("Sqlite", StringComparison.OrdinalIgnoreCase);

    if (useSqlite)
    {
        options.UseSqlite(builder.Configuration.GetConnectionString("Sqlite") ?? "Data Source=nava-dev.db");
    }
    else
    {
        options.UseSqlServer(connectionString, sql =>
        {
            sql.MigrationsAssembly(typeof(NavaDbContext).Assembly.FullName);
            sql.EnableRetryOnFailure(
                maxRetryCount: 3,
                maxRetryDelay: TimeSpan.FromSeconds(5),
                errorNumbersToAdd: null);
        });
    }

    if (builder.Environment.IsDevelopment())
    {
        options.EnableDetailedErrors();
        options.EnableSensitiveDataLogging();
    }
});

// --- آپلود فایل‌های بزرگ (موزیک تا ۱۰۰ مگابایت) ---
builder.Services.Configure<Microsoft.AspNetCore.Http.Features.FormOptions>(o =>
{
    o.MultipartBodyLengthLimit = 105_000_000;
    o.ValueLengthLimit = 105_000_000;
});

// --- SMS Provider (انتخاب پویا از پیکربندی) ---
builder.Services.AddSmsProvider(builder.Environment);

// --- Auth Services ---
builder.Services.AddMemoryCache();   // برای IOtpService
builder.Services.AddAuthServices();
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUser, CurrentUser>();

// --- Catalog / Library / Playback / Search Services ---
builder.Services.AddScoped<ICatalogService, CatalogService>();
builder.Services.AddScoped<ILibraryService, LibraryService>();
builder.Services.AddScoped<IPlaybackService, PlaybackService>();
builder.Services.AddScoped<ISearchService, SearchService>();
builder.Services.AddScoped<IAdService, AdService>();
builder.Services.AddScoped<IRecommendationService, RecommendationService>();
builder.Services.AddScoped<ISocialService, SocialService>();
builder.Services.AddScoped<INotificationService, NotificationService>();

// --- CORS ---
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials());
});

// --- JWT Authentication ---
var jwtOpts = builder.Configuration.GetSection(JwtOptions.SectionName).Get<JwtOptions>()
    ?? new JwtOptions();

if (jwtOpts.SigningKey.Length < 32)
{
    throw new InvalidOperationException(
        "Jwt:SigningKey باید حداقل ۳۲ کاراکتر باشد. در Production از env vars استفاده کنید.");
}

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtOpts.Issuer,
            ValidateAudience = true,
            ValidAudience = jwtOpts.Audience,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtOpts.SigningKey)),
            ClockSkew = TimeSpan.FromSeconds(30)
        };
    });

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("Premium", policy =>
        policy.RequireAuthenticatedUser()
              .RequireClaim("subscription", "Premium"));
});

// --- Controllers + Validation ---
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();

// --- OpenAPI (built-in .NET 10) ---
builder.Services.AddOpenApi();

// --- Health Checks (شامل DB) ---
builder.Services.AddHealthChecks()
    .AddDbContextCheck<NavaDbContext>("database", tags: new[] { "ready" });

// --- Problem details (RFC 7807) ---
builder.Services.AddProblemDetails();

// --- Production readiness validation (فقط در محیط Production) ---
if (builder.Environment.IsProduction())
    {
    // در Production: کلید JWT باید قوی باشد
    if (jwtOpts.SigningKey.Length < 32 || jwtOpts.SigningKey.Contains("REPLACE"))
    {
        throw new InvalidOperationException(
            "Jwt:SigningKey در Production باید حداقل ۳۲ کاراکتر باشد و نباید مقدار پیشفرض باشد. " +
            "از env var Jwt__SigningKey استفاده کنید.");
    }

    // در Production: پروایدر پیامک نباید Console باشد
    var smsProvider = builder.Configuration["Sms:Provider"] ?? "Console";
    if (smsProvider.Equals("Console", StringComparison.OrdinalIgnoreCase))
    {
        throw new InvalidOperationException(
            "Sms:Provider در Production نباید Console باشد. " +
            "یکی از Kavenegar/MeliPayamak/Faraz/SmsIr را تنظیم کنید.");
    }
}

var app = builder.Build();

// --- حالت SQLite در Development: ساخت خودکار دیتابیس برای اجرای بدون SQL Server ---
if (app.Environment.IsDevelopment()
    && databaseProvider.Equals("Sqlite", StringComparison.OrdinalIgnoreCase))
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<NavaDbContext>();
    db.Database.EnsureCreated();
}

// --- Middleware pipeline ---
// Static files — serving sample audio from wwwroot/samples/
app.UseStaticFiles();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();                            // /openapi/v1.json
    app.MapScalarApiReference("/scalar");        // /scalar — UI برای مستندات API
}

app.UseSerilogRequestLogging();
app.UseCors();
app.UseExceptionHandler();
app.UseStatusCodePages();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// Minimal API endpoints
app.MapGet("/", () => Results.Redirect("/health"))
   .ExcludeFromDescription();

app.MapGet("/healthz", () => Results.Ok(new { status = "ok", ts = DateTime.UtcNow }))
   .ExcludeFromDescription();

// --- Sample data seeding (CLI: dotnet run -- seed) ---
if (args.Contains("--seed") || args.Contains("seed"))
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<NavaDbContext>();
    app.Logger.LogInformation("Running data seeder...");
    await DataSeeder.SeedAsync(db);
    app.Logger.LogInformation("Sample data seeding complete. Use 'dotnet ef database update' first if migration not applied.");
    return;
}

app.Run();

public partial class Program { }
