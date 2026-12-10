using System.Security.Claims;
using Pedidos.Application.Abstractions;

namespace Pedidos.Api.Services;

public sealed class HttpCurrentUser(IHttpContextAccessor accessor) : ICurrentUser
{
    public string? Email => accessor.HttpContext?.User.FindFirstValue("email")
                            ?? accessor.HttpContext?.User.FindFirstValue(ClaimTypes.Email);
}
