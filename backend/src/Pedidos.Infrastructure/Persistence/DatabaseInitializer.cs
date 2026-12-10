using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Polly;
using Polly.Retry;
using Pedidos.Application.Abstractions;
using Pedidos.Domain.Entities;
using Pedidos.Domain.Enums;

namespace Pedidos.Infrastructure.Persistence;

public static class DatabaseInitializer
{
    public static async Task InitializeAsync(IServiceProvider services, CancellationToken ct = default)
    {
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher>();
        var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger(typeof(DatabaseInitializer));

        var pipeline = new ResiliencePipelineBuilder()
            .AddRetry(new RetryStrategyOptions
            {
                MaxRetryAttempts = 6,
                Delay = TimeSpan.FromSeconds(2),
                BackoffType = DelayBackoffType.Exponential,
                UseJitter = true,
                ShouldHandle = new PredicateBuilder().Handle<Exception>(ex => ex is not OperationCanceledException),
                OnRetry = args =>
                {
                    logger.LogWarning(args.Outcome.Exception,
                        "Base de datos no disponible. Reintento {Attempt} en {Delay}", args.AttemptNumber + 1, args.RetryDelay);
                    return default;
                }
            })
            .Build();

        await pipeline.ExecuteAsync(async token =>
        {
            if (db.Database.IsRelational())
                await db.Database.MigrateAsync(token);
            else
                await db.Database.EnsureCreatedAsync(token);
        }, ct);

        await SeedAsync(db, hasher, logger, ct);
    }

    private static async Task SeedAsync(AppDbContext db, IPasswordHasher hasher, ILogger logger, CancellationToken ct)
    {
        if (!await db.Usuarios.AnyAsync(ct))
        {
            db.Usuarios.AddRange(
                new Usuario("admin@email.com", "Administrador", hasher.Hash("Admin123!"), Roles.Admin),
                new Usuario("user@email.com", "Usuario Demo", hasher.Hash("123456"), Roles.User));
            logger.LogInformation("Usuarios semilla creados");
        }

        if (!await db.Pedidos.IgnoreQueryFilters().AnyAsync(ct))
        {
            var hoy = DateTime.UtcNow.Date;
            var seed = new[]
            {
                Pedido.Crear("PED-001", "Juan Perez", hoy.AddDays(-12), 250.75m, EstadoPedido.Entregado),
                Pedido.Crear("PED-002", "María Gómez", hoy.AddDays(-9), 1320.00m, EstadoPedido.Enviado),
                Pedido.Crear("PED-003", "Carlos Ramírez", hoy.AddDays(-6), 89.90m, EstadoPedido.EnProceso),
                Pedido.Crear("PED-004", "Lucía Fernández", hoy.AddDays(-3), 540.40m, EstadoPedido.Registrado),
                Pedido.Crear("PED-005", "Comercial Andina SAC", hoy.AddDays(-1), 4999.99m, EstadoPedido.Registrado),
                Pedido.Crear("PED-006", "Pedro Castillo", hoy.AddDays(-15), 75.00m, EstadoPedido.Cancelado),
            };
            foreach (var p in seed) { p.CreatedAt = DateTime.UtcNow; p.CreatedBy = "seed"; }
            db.Pedidos.AddRange(seed);
            logger.LogInformation("Pedidos semilla creados");
        }

        await db.SaveChangesAsync(ct);
    }
}
