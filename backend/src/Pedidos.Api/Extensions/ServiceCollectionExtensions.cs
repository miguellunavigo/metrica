using System.Text;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using Pedidos.Api.Middleware;
using Pedidos.Api.Services;
using Pedidos.Application.Abstractions;
using Pedidos.Domain.Enums;
using Pedidos.Infrastructure.Persistence;
using Pedidos.Infrastructure.Security;

namespace Pedidos.Api.Extensions;

public static class ServiceCollectionExtensions
{
    public const string CorsPolicy = "frontend";

    public static IServiceCollection AddApiLayer(this IServiceCollection services, IConfiguration config)
    {
        services.AddControllers()
            .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()))
            .ConfigureApiBehaviorOptions(o =>
            {
                o.InvalidModelStateResponseFactory = ctx => new BadRequestObjectResult(
                    new ValidationProblemDetails(ctx.ModelState) { Title = "Error de validación", Status = 400 });
            });

        services.AddProblemDetails(o => o.CustomizeProblemDetails = ctx =>
        {
            ctx.ProblemDetails.Instance = $"{ctx.HttpContext.Request.Method} {ctx.HttpContext.Request.Path}";
            ctx.ProblemDetails.Extensions["traceId"] = ctx.HttpContext.TraceIdentifier;
        });
        services.AddExceptionHandler<GlobalExceptionHandler>();

        services.AddHttpContextAccessor();
        services.AddScoped<ICurrentUser, HttpCurrentUser>();

        services.AddJwtAuthentication(config);
        services.AddRateLimiting(config);

        var origins = config.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? ["http://localhost:5173"];
        services.AddCors(o => o.AddPolicy(CorsPolicy, p => p
            .WithOrigins(origins)
            .WithHeaders("Authorization", "Content-Type")
            .WithMethods("GET", "POST", "PUT", "DELETE")
            .WithExposedHeaders("Location")));

        services.AddHealthChecks().AddDbContextCheck<AppDbContext>("database");
        services.AddSwagger();
        return services;
    }

    private static void AddJwtAuthentication(this IServiceCollection services, IConfiguration config)
    {
        var jwt = config.GetSection(JwtOptions.SectionName).Get<JwtOptions>()
                  ?? throw new InvalidOperationException("Falta la sección Jwt en la configuración.");

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(o =>
            {
                o.MapInboundClaims = false;
                o.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidIssuer = jwt.Issuer,
                    ValidateAudience = true,
                    ValidAudience = jwt.Audience,
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Key)),
                    ValidateLifetime = true,
                    ClockSkew = TimeSpan.FromSeconds(30),
                    RoleClaimType = System.Security.Claims.ClaimTypes.Role,
                    NameClaimType = "name"
                };
                o.Events = new JwtBearerEvents
                {
                    OnChallenge = async ctx =>
                    {
                        ctx.HandleResponse();
                        var expired = ctx.AuthenticateFailure is SecurityTokenExpiredException;
                        if (expired) ctx.Response.Headers["X-Token-Expired"] = "true";
                        await WriteProblem(ctx.HttpContext, StatusCodes.Status401Unauthorized, "No autenticado",
                            expired ? "El token ha expirado. Inicie sesión nuevamente."
                                    : "Se requiere un token Bearer válido.");
                    },
                    OnForbidden = ctx => WriteProblem(ctx.HttpContext, StatusCodes.Status403Forbidden, "Acceso denegado",
                        "No tiene permisos para realizar esta acción.")
                };
            });

        services.AddAuthorizationBuilder()
            .AddPolicy(AuthPolicies.CanDelete, p => p.RequireRole(Roles.Admin));
    }

    private static Task WriteProblem(HttpContext ctx, int status, string title, string detail)
    {
        ctx.Response.StatusCode = status;
        var pds = ctx.RequestServices.GetRequiredService<IProblemDetailsService>();
        return pds.WriteAsync(new ProblemDetailsContext
        {
            HttpContext = ctx,
            ProblemDetails = new ProblemDetails { Status = status, Title = title, Detail = detail }
        }).AsTask();
    }

    private static void AddRateLimiting(this IServiceCollection services, IConfiguration config)
    {
        var loginLimit = config.GetValue("RateLimiting:LoginPermitLimit", 5);
        var globalLimit = config.GetValue("RateLimiting:GlobalPermitLimit", 200);
        services.AddRateLimiter(o =>
        {
            o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            o.OnRejected = (ctx, _) => new ValueTask(WriteProblem(ctx.HttpContext, 429, "Demasiadas solicitudes",
                "Ha superado el número de intentos permitidos. Espere un momento e intente nuevamente."));

            o.AddPolicy("login", ctx => RateLimitPartition.GetFixedWindowLimiter(
                ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                _ => new FixedWindowRateLimiterOptions { PermitLimit = loginLimit, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));

            o.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(ctx =>
                RateLimitPartition.GetFixedWindowLimiter(ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                    _ => new FixedWindowRateLimiterOptions { PermitLimit = globalLimit, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
        });
    }

    private static void AddSwagger(this IServiceCollection services)
    {
        services.AddEndpointsApiExplorer();
        services.AddSwaggerGen(c =>
        {
            c.SwaggerDoc("v1", new OpenApiInfo { Title = "Pedidos API", Version = "v1",
                Description = "API REST para la gestión de pedidos con autenticación JWT." });
            var scheme = new OpenApiSecurityScheme
            {
                Name = "Authorization", Type = SecuritySchemeType.Http, Scheme = "bearer", BearerFormat = "JWT",
                In = ParameterLocation.Header, Description = "Pegue solo el token JWT (sin 'Bearer ').",
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            };
            c.AddSecurityDefinition("Bearer", scheme);
            c.AddSecurityRequirement(new OpenApiSecurityRequirement { [scheme] = Array.Empty<string>() });
            var xml = Path.Combine(AppContext.BaseDirectory, "Pedidos.Api.xml");
            if (File.Exists(xml)) c.IncludeXmlComments(xml);
        });
    }
}
