using System.ComponentModel.DataAnnotations;

namespace Pedidos.Infrastructure.Security;

public sealed class JwtOptions
{
    public const string SectionName = "Jwt";

    [Required] public string Issuer { get; init; } = default!;
    [Required] public string Audience { get; init; } = default!;
    [Required, MinLength(32)] public string Key { get; init; } = default!;
    [Range(1, 1440)] public int ExpirationMinutes { get; init; } = 60;
}
