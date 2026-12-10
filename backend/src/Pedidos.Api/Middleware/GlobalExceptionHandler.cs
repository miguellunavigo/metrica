using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Pedidos.Application.Exceptions;
using Pedidos.Domain.Exceptions;

namespace Pedidos.Api.Middleware;

public sealed class GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger, IProblemDetailsService problemDetails)
    : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken ct)
    {
        ProblemDetails problem = exception switch
        {
            RequestValidationException ve => new ValidationProblemDetails(ve.Errors)
            {
                Status = StatusCodes.Status400BadRequest, Title = "Error de validación", Detail = ve.Message
            },
            DomainException de => Problem(StatusCodes.Status400BadRequest, "Regla de negocio incumplida", de.Message),
            InvalidCredentialsException ic => Problem(StatusCodes.Status401Unauthorized, "No autorizado", ic.Message),
            NotFoundException nf => Problem(StatusCodes.Status404NotFound, "Recurso no encontrado", nf.Message),
            ConflictException ce => Problem(StatusCodes.Status409Conflict, "Conflicto", ce.Message),
            DbUpdateException { InnerException.Message: var m } when m.Contains("UX_Pedidos_NumeroPedido") =>
                Problem(StatusCodes.Status409Conflict, "Conflicto", "Ya existe un pedido con ese número."),
            OperationCanceledException => Problem(499, "Solicitud cancelada", "El cliente canceló la solicitud."),
            _ => Problem(StatusCodes.Status500InternalServerError, "Error interno",
                "Ocurrió un error inesperado. Intente nuevamente más tarde.")
        };

        if (problem.Status >= 500)
            logger.LogError(exception, "Error no controlado procesando {Method} {Path}", context.Request.Method, context.Request.Path);
        else
            logger.LogInformation("Solicitud rechazada ({Status}): {Message}", problem.Status, exception.Message);

        context.Response.StatusCode = problem.Status!.Value;
        return await problemDetails.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = context, ProblemDetails = problem, Exception = exception
        });
    }

    private static ProblemDetails Problem(int status, string title, string detail) =>
        new() { Status = status, Title = title, Detail = detail };
}
