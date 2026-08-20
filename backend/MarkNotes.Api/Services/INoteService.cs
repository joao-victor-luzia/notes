using MarkNotes.Api.DTOs;
using MarkNotes.Api.Models;
using MarkNotes.Api.Repositories;

namespace MarkNotes.Api.Services;

/// <summary>Business logic abstraction for notes.</summary>
public interface INoteService
{
    Task<PagedResult<NoteSummaryResponse>> ListAsync(string? search, string sortBy, bool sortDescending, int page, int pageSize);

    Task<ServiceResult<NoteResponse>> GetByIdAsync(int id);

    Task<ServiceResult<NoteResponse>> CreateAsync(CreateNoteRequest request);

    Task<ServiceResult<NoteResponse>> UpdateAsync(int id, UpdateNoteRequest request);

    Task<ServiceResult<bool>> DeleteAsync(int id);
}
