using System.Text;
using Microsoft.AspNetCore.Mvc;
using Nava.Core.Infrastructure.Sms;

namespace Nava.Api.Controllers;

/// <summary>
/// endpoint توسعه برای خواندن آخرین OTP تولیدشده برای یک شماره موبایل.
/// فقط در محیط Development فعال است؛ در Production با کد ۴۰۴ پاسخ می‌دهد.
/// بخش ۹.۸.۶ سند MVP-SPEC.
/// </summary>
[ApiController]
[Route("dev")]
public class DevController : ControllerBase
{
    private readonly IWebHostEnvironment _env;
    private readonly ISmsProvider _sms;

    public DevController(IWebHostEnvironment env, ISmsProvider sms)
    {
        _env = env;
        _sms = sms;
    }

    [HttpGet("otp/latest")]
    public IActionResult GetLatestOtp([FromQuery] string phone)
    {
        if (!_env.IsDevelopment())
        {
            return NotFound();
        }

        // در پیاده‌سازی Console، OTP در لاگ چاپ می‌شود.
        // در آینده می‌توان آن را در یک cache موقت (مثلاً IMemoryCache) ذخیره کرد.
        return Ok(new
        {
            provider = _sms.ProviderName,
            phone,
            note = "OTP در لاگ سرور قابل‌مشاهده است. جستجو برای [SMS-DEV] OTP for ..."
        });
    }
}
