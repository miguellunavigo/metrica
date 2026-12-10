namespace Pedidos.Application.DTOs;

public sealed record LoginRequest(string Email, string Password);

public sealed record LoginResponse(string Token, int ExpiresIn, UserInfo User);

public sealed record UserInfo(string Email, string Nombre, string Rol);

public sealed record TokenResult(string Token, int ExpiresIn);
