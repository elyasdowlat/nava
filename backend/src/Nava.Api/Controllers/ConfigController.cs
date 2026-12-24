using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using Nava.Core.Configuration;

namespace Nava.Api.Controllers;

/// <summary>
/// endpoint عمومی برای نام و برندینگ محصول.
/// کلاینت‌های وب و موبایل این endpoint را در startup فراخوانی می‌کنند.
/// بخش ۹.۹.۲ سند MVP-SPEC.
/// </summary>
[ApiController]
[Route("config")]
public class ConfigController : ControllerBase
{
    private readonly AppOptions _app;
    private readonly IWebHostEnvironment _env;

    public ConfigController(IOptions<AppOptions> app, IWebHostEnvironment env)
    {
        _app = app.Value;
        _env = env;
    }

    /// <summary>اطلاعات عمومی محصول (بدون احراز هویت).</summary>
    [HttpGet("app-info")]
    [ResponseCache(Duration = 60, Location = ResponseCacheLocation.Any)]
    public IActionResult GetAppInfo()
    {
        var etag = $"\"nava-{_app.Name}-{_env.EnvironmentName}\"";
        if (Request.Headers.IfNoneMatch == etag)
        {
            return StatusCode(StatusCodes.Status304NotModified);
        }

        Response.Headers.ETag = etag;

        return Ok(new
        {
            name = _app.Name,
            localizedName = _app.LocalizedName,
            tagline = _app.Tagline,
            apiVersion = "1.0.0",
            environment = _env.EnvironmentName
        });
    }
}
