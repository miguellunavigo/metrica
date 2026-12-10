using FluentValidation;
using Pedidos.Application.DTOs;

namespace Pedidos.Application.Validators;

internal static class PedidoRules
{
    public const string NumeroPattern = "^[A-Za-z0-9-]+$";

    public static void Apply<T>(AbstractValidator<T> v,
        System.Linq.Expressions.Expression<Func<T, string>> numero,
        System.Linq.Expressions.Expression<Func<T, string>> cliente,
        System.Linq.Expressions.Expression<Func<T, DateTime>> fecha,
        System.Linq.Expressions.Expression<Func<T, decimal>> total,
        System.Linq.Expressions.Expression<Func<T, Domain.Enums.EstadoPedido>> estado)
    {
        v.RuleFor(numero).NotEmpty().WithMessage("El número de pedido es obligatorio.")
            .MaximumLength(50).WithMessage("El número de pedido no puede superar 50 caracteres.")
            .Matches(NumeroPattern).WithMessage("El número de pedido solo admite letras, números y guiones.");
        v.RuleFor(cliente).NotEmpty().WithMessage("El cliente es obligatorio.")
            .MaximumLength(150).WithMessage("El cliente no puede superar 150 caracteres.");
        v.RuleFor(fecha).NotEmpty().WithMessage("La fecha es obligatoria.")
            .Must(f => f.Year >= 2000 && f <= DateTime.UtcNow.AddYears(1))
            .WithMessage("La fecha no es válida.");
        v.RuleFor(total).GreaterThan(0).WithMessage("El total debe ser mayor a 0.")
            .LessThan(100_000_000).WithMessage("El total excede el máximo permitido.")
            .PrecisionScale(10, 2, true).WithMessage("El total admite como máximo 2 decimales.");
        v.RuleFor(estado).IsInEnum().WithMessage("El estado no es válido.");
    }
}

public sealed class CreatePedidoRequestValidator : AbstractValidator<CreatePedidoRequest>
{
    public CreatePedidoRequestValidator() =>
        PedidoRules.Apply(this, x => x.NumeroPedido, x => x.Cliente, x => x.Fecha, x => x.Total, x => x.Estado);
}

public sealed class UpdatePedidoRequestValidator : AbstractValidator<UpdatePedidoRequest>
{
    public UpdatePedidoRequestValidator() =>
        PedidoRules.Apply(this, x => x.NumeroPedido, x => x.Cliente, x => x.Fecha, x => x.Total, x => x.Estado);
}
