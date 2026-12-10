using FluentValidation;
using Microsoft.Extensions.Logging;
using Pedidos.Application.Abstractions;
using Pedidos.Application.DTOs;
using Pedidos.Application.Exceptions;

namespace Pedidos.Application.Services;

public interface IAuthService
{
    Task<LoginResponse> LoginAsync(LoginRequest request, CancellationToken ct);
}

public sealed class AuthService(
    IUsuarioRepository usuarios,
    IPasswordHasher hasher,
    IJwtTokenGenerator tokenGenerator,
    IValidator<LoginRequest> validator,
    ILogger<AuthService> logger) : IAuthService
{
    public async Task<LoginResponse> LoginAsync(LoginRequest request, CancellationToken ct)
    {
        await validator.EnsureValidAsync(request, ct);

        var usuario = await usuarios.GetByEmailAsync(request.Email.Trim().ToLowerInvariant(), ct);

        if (usuario is null || !usuario.Activo || !hasher.Verify(request.Password, usuario.PasswordHash))
        {
            logger.LogWarning("Intento de login fallido para {Email}", request.Email);
            throw new InvalidCredentialsException();
        }

        var token = tokenGenerator.Generate(usuario);
        logger.LogInformation("Login exitoso para {Email} con rol {Rol}", usuario.Email, usuario.Rol);
        return new LoginResponse(token.Token, token.ExpiresIn, new UserInfo(usuario.Email, usuario.Nombre, usuario.Rol));
    }
}
