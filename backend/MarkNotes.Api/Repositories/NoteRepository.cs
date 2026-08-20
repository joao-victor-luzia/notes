using MarkNotes.Api.Data;
using MarkNotes.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace MarkNotes.Api.Repositories;

/// <summary>EF Core implementation of the notes data access layer.</summary>
public class NoteRepository : INoteRepository
{
    private const int PreviewLength = 160;

    private readonly MarkNotesDbContext _context;

    public NoteRepository(MarkNotesDbContext context) => _context = context;

    public async Task<IReadOnlyList<Note>> ListAsync(
        string? search,
        string sortBy,
        bool sortDescending,
        int page,
        int pageSize,
        bool includeContent)
    {
        var query = BuildSearchQuery(search);

        query = sortBy.ToLowerInvariant() switch
        {
            "title" => sortDescending ? query.OrderByDescending(n => n.Title) : query.OrderBy(n => n.Title),
            "createdat" => sortDescending ? query.OrderByDescending(n => n.CreatedAt) : query.OrderBy(n => n.CreatedAt),
            _ => sortDescending ? query.OrderByDescending(n => n.UpdatedAt) : query.OrderBy(n => n.UpdatedAt)
        };

        query = query.Skip((page - 1) * pageSize).Take(pageSize);

        if (!includeContent)
        {
            // Project only a content preview to keep the listing payload small.
            query = query.Select(n => new Note
            {
                Id = n.Id,
                Title = n.Title,
                Content = n.Content.Length > PreviewLength
                    ? n.Content.Substring(0, PreviewLength)
                    : n.Content,
                CreatedAt = n.CreatedAt,
                UpdatedAt = n.UpdatedAt
            });
        }

        return await query.AsNoTracking().ToListAsync();
    }

    public async Task<int> CountAsync(string? search) =>
        await BuildSearchQuery(search).CountAsync();

    public async Task<Note?> GetByIdAsync(int id) =>
        await _context.Notes.AsNoTracking().FirstOrDefaultAsync(n => n.Id == id);

    public async Task AddAsync(Note note)
    {
        _context.Notes.Add(note);
        await _context.SaveChangesAsync();
    }

    public async Task UpdateAsync(Note note)
    {
        _context.Notes.Update(note);
        await _context.SaveChangesAsync();
    }

    public async Task DeleteAsync(Note note)
    {
        _context.Notes.Remove(note);
        await _context.SaveChangesAsync();
    }

    private IQueryable<Note> BuildSearchQuery(string? search)
    {
        var query = _context.Notes.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(n => n.Title.Contains(term) || n.Content.Contains(term));
        }

        return query;
    }
}
