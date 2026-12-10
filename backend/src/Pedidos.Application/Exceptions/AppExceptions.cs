namespace Pedidos.Application.Exceptions;

public class NotFoundException(string message) : Exception(message);

public class ConflictException(string message) : Exception(message);

public class InvalidCredentialsException() : Exception("Credenciales inválidas.");

public class RequestValidationException(IDictionary<string, string[]> errors)
    : Exception("Uno o más campos no son válidos.")
{
    public IDictionary<string, string[]> Errors { get; } = errors;
}
