using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using Pedidos.Application.Abstractions;
using Pedidos.Application.DTOs;
using Pedidos.Domain.Entities;

namespace Pedidos.Infrastructure.Security;

public sealed class JwtTokenGenerator(IOptions<JwtOptions> options, IDateTimeProvider clock) : IJwtTokenGenerator
{
    private readonly JwtOptions _opt = options.Value;

    public TokenResult Generate(Usuario usuario)
    {
        var now = clock.UtcNow;
        var expires = now.AddMinutes(_opt.ExpirationMinutes);

        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, usuario.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.Email, usuario.Email),
            new Claim(JwtRegisteredClaimNames.Name, usuario.Nombre),
            new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            new Claim(ClaimTypes.Role, usuario.Rol),
        };

        var credentials = new SigningCredentials(
            new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_opt.Key)), SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(_opt.Issuer, _opt.Audience, claims, now, expires, credentials);
        return new TokenResult(new JwtSecurityTokenHandler().WriteToken(token), (int)(expires - now).TotalSeconds);
    }
}
