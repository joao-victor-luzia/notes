using MarkNotes.Api.DTOs;
using MarkNotes.Api.Models;
using MarkNotes.Api.Repositories;

namespace MarkNotes.Api.Services;

/// <summary>Business logic implementation for notes.</summary>
public class NoteService : INoteService
{
    private const int MaxPageSize = 100;
    private const int PreviewLength = 160;
    private static readonly string[] AllowedSortFields = ["title", "createdAt", "updatedAt"];

    private readonly INoteRepository _repository;
    private readonly ILogger<NoteService> _logger;

    public NoteService(INoteRepository repository, ILogger<NoteService> logger)
    {
        _repository = repository;
        _logger = logger;
    }

    public async Task<PagedResult<NoteSummaryResponse>> ListAsync(string? search, string sortBy, bool sortDescending, int page, int pageSize)
    {
        var normalizedSort = AllowedSortFields.Contains(sortBy, StringComparer.OrdinalIgnoreCase)
            ? sortBy
            : "updatedAt";

        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, MaxPageSize);

        var notes = await _repository.ListAsync(search, normalizedSort, sortDescending, page, pageSize, includeContent: false);
        var totalCount = await _repository.CountAsync(search);

        return new PagedResult<NoteSummaryResponse>
        {
            Items = notes.Select(ToSummary).ToList(),
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize
        };
    }

    public async Task<ServiceResult<NoteResponse>> GetByIdAsync(int id)
    {
        var note = await _repository.GetByIdAsync(id);
        return note is null
            ? ServiceResult<NoteResponse>.Fail($"Nota com id {id} não encontrada.")
            : ServiceResult<NoteResponse>.Ok(ToResponse(note));
    }

    public async Task<ServiceResult<NoteResponse>> CreateAsync(CreateNoteRequest request)
    {
        var now = DateTime.UtcNow;

        var note = new Note
        {
            Title = request.Title.Trim(),
            Content = request.Content,
            CreatedAt = now,
            UpdatedAt = now
        };

        await _repository.AddAsync(note);
        _logger.LogInformation("Note {NoteId} created", note.Id);

        return ServiceResult<NoteResponse>.Ok(ToResponse(note));
    }

    public async Task<ServiceResult<NoteResponse>> UpdateAsync(int id, UpdateNoteRequest request)
    {
        var existing = await _repository.GetByIdAsync(id);
        if (existing is null)
        {
            return ServiceResult<NoteResponse>.Fail($"Nota com id {id} não encontrada.");
        }

        existing.Title = request.Title.Trim();
        existing.Content = request.Content;
        existing.UpdatedAt = DateTime.UtcNow;

        await _repository.UpdateAsync(existing);
        _logger.LogInformation("Note {NoteId} updated", id);

        return ServiceResult<NoteResponse>.Ok(ToResponse(existing));
    }

    public async Task<ServiceResult<bool>> DeleteAsync(int id)
    {
        var existing = await _repository.GetByIdAsync(id);
        if (existing is null)
        {
            return ServiceResult<bool>.Fail($"Nota com id {id} não encontrada.");
        }

        await _repository.DeleteAsync(existing);
        _logger.LogInformation("Note {NoteId} deleted", id);

        return ServiceResult<bool>.Ok(true);
    }

    private static NoteResponse ToResponse(Note note) => new()
    {
        Id = note.Id,
        Title = note.Title,
        Content = note.Content,
        CreatedAt = note.CreatedAt,
        UpdatedAt = note.UpdatedAt
    };

    private static NoteSummaryResponse ToSummary(Note note)
    {
        var preview = note.Content.ReplaceLineEndings(" ");
        if (preview.Length > PreviewLength)
        {
            preview = preview[..PreviewLength] + "…";
        }

        return new NoteSummaryResponse
        {
            Id = note.Id,
            Title = note.Title,
            Preview = preview,
            CreatedAt = note.CreatedAt,
            UpdatedAt = note.UpdatedAt
        };
    }
}
