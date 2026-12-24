using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using Nava.Core.Configuration;

namespace Nava.Api.Controllers;

/// <summary>
/// سلامت سرویس. برای readiness/liveness probes.
/// </summary>
[ApiController]
[Route("health")]
public class HealthController : ControllerBase
{
    private readonly AppOptions _app;

    public HealthController(IOptions<AppOptions> app)
    {
        _app = app.Value;
    }

    [HttpGet]
    public IActionResult Get()
    {
        return Ok(new
        {
            status = "healthy",
            service = _app.Name,
            timestamp = DateTime.UtcNow
        });
    }
}
