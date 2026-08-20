using MarkNotes.Api.Models;

namespace MarkNotes.Api.Repositories;

/// <summary>Data access abstraction for notes.</summary>
public interface INoteRepository
{
    Task<IReadOnlyList<Note>> ListAsync(
        string? search,
        string sortBy,
        bool sortDescending,
        int page,
        int pageSize,
        bool includeContent);

    Task<int> CountAsync(string? search);

    Task<Note?> GetByIdAsync(int id);

    Task AddAsync(Note note);

    Task UpdateAsync(Note note);

    Task DeleteAsync(Note note);
}
