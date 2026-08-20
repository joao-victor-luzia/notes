using MarkNotes.Api.DTOs;

namespace MarkNotes.Api.Services;

/// <summary>
/// Result wrapper used by the service layer to signal outcomes
/// without leaking HTTP semantics into business logic.
/// </summary>
public class ServiceResult<T>
{
    public bool Success { get; private init; }

    public T? Data { get; private init; }

    public string? ErrorMessage { get; private init; }

    public static ServiceResult<T> Ok(T data) => new() { Success = true, Data = data };

    public static ServiceResult<T> Fail(string error) => new() { Success = false, ErrorMessage = error };
}
