# Nava — سرویس مستقل کشف و پخش موسیقی

> این مخزن، منبع رسمی پیاده‌سازی محصول «Nava» است — یک سرویس مستقل کشف و پخش موسیقی با تمرکز بر بازار ایران. هویت بصری این محصول کاملاً مستقل است و از کپی‌کردن دارایی‌ها یا طراحی محصولات دیگر (به‌ویژه Spotify) پرهیز می‌کند.

وضعیت: **فاز ۰ — پایه‌گذاری Monorepo**

سند کامل مشخصات: [`docs/MVP-SPEC.md`](docs/MVP-SPEC.md) (نسخهٔ v1.0 — نهایی).

## ساختار پروژه

```
nava/
├── backend/                  .NET 10 LTS — API و سرویس‌ها
│   ├── src/
│   │   ├── Nava.Api/         ASP.NET Core (کندترلرها، میان‌افزارها)
│   │   ├── Nava.Core/        Domain + EF Core
│   │   └── Nava.Services/    Business logic
│   ├── tests/
│   │   └── Nava.Tests/       xUnit + FluentAssertions
│   └── Nava.sln
├── frontend/
│   ├── web/                  Next.js + React + TS (ریسپانسیو، RTL)
│   └── mobile/               Expo + React Native (Android)
├── packages/                 پکیج‌های مشترک TS
│   ├── ui/                   سیستم طراحی مشترک
│   ├── audio-player/         موتور پخش مشترک
│   ├── i18n/                 fa/en + RTL helpers
│   ├── types/                TS types مشترک
│   └── api-client/           SDK تولید‌شده از OpenAPI
├── docs/
│   └── MVP-SPEC.md           سند مشخصات نسخهٔ اول
├── docker-compose.yml        PostgreSQL + Redis + MinIO (dev)
├── package.json              workspace root
├── pnpm-workspace.yaml
└── turbo.json
```

## پیش‌نیازها

- [.NET 10 SDK](https://dot.net) (LTS)
- [Node.js 20+](https://nodejs.org) و [pnpm](https://pnpm.io)
- [Docker](https://www.docker.com) (برای زیرساخت dev: SQL Server 2022 + Redis + MinIO)
- [ffmpeg](https://ffmpeg.org) (برای تولید دادهٔ نمونه)

## راه‌اندازی سریع

### ۱) زیرساخت dev

```bash
docker compose up -d          # SQL Server 2022 + Redis + MinIO
```

### ۲) بک‌اند (.NET 10)

```bash
cd backend
dotnet restore
dotnet ef migrations add InitialCreate --project src/Nava.Data --startup-project src/Nava.Api
dotnet ef database update --project src/Nava.Data --startup-project src/Nava.Api
dotnet run --project src/Nava.Api
# API روی http://localhost:5045
```

### ۳) وب (Next.js)

```bash
pnpm install
pnpm dev:web
# وب روی http://localhost:3000
```

### ۴) موبایل Android (Expo)

```bash
pnpm dev:mobile
# اسکن QR با Expo Go روی Android
```

## Endpointهای پایه

| Endpoint | توضیح |
|----------|------|
| `GET /health` | سلامت سرویس |
| `GET /config/app-info` | نام و برندینگ محصول از پیکربندی (`App:Name`) |

## پیکربندی

نام محصول و پروایدر پیامک به‌صورت configuration-driven هستند:

```jsonc
// backend/src/Nava.Api/appsettings.json
{
  "App": { "Name": "Nava", "LocalizedName": "نوا", "Tagline": "موسیقی را کشف کن" },
  "Sms":  { "Provider": "Console", "OtpTtlSeconds": 120, "OtpLength": 6 }
}
```

اعتبارنامه‌های حساس در `appsettings.Secrets.json` (git-ignored) یا env vars.

## مجوز

محصول و تمام دارایی‌ها در این مخزن مستقل هستند و هیچ وابستگی حقوقی به سرویس‌های موسیقی شخص ثالث ندارند. دادهٔ نمونهٔ صوتی به‌صورت رویه‌ای (procedural) تولید می‌شود و بدون حق نشر است.
