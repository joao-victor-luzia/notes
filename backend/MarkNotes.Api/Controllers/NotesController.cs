using Asp.Versioning;
using MarkNotes.Api.DTOs;
using MarkNotes.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace MarkNotes.Api.Controllers;

[ApiController]
[Route("api/v{version:apiVersion}/notes")]
[ApiVersion("1.0")]
[Produces("application/json")]
public class NotesController : ControllerBase
{
    private readonly INoteService _noteService;

    public NotesController(INoteService noteService) => _noteService = noteService;

    /// <summary>Lists notes with optional search, sorting and pagination.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<NoteSummaryResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<PagedResult<NoteSummaryResponse>>> List(
        [FromQuery] string? search,
        [FromQuery] string sortBy = "updatedAt",
        [FromQuery] bool sortDescending = true,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50)
    {
        var result = await _noteService.ListAsync(search, sortBy, sortDescending, page, pageSize);
        return Ok(result);
    }

    /// <summary>Gets a single note by id.</summary>
    [HttpGet("{id:int}", Name = "GetNoteById")]
    [ProducesResponseType(typeof(NoteResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<NoteResponse>> GetById(int id)
    {
        var result = await _noteService.GetByIdAsync(id);
        return result.Success
            ? Ok(result.Data)
            : NotFound(new ProblemDetails { Title = "Nota não encontrada", Detail = result.ErrorMessage, Status = StatusCodes.Status404NotFound });
    }

    /// <summary>Creates a new note.</summary>
    [HttpPost]
    [ProducesResponseType(typeof(NoteResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<NoteResponse>> Create([FromBody] CreateNoteRequest request)
    {
        var result = await _noteService.CreateAsync(request);
        return result.Success
            ? CreatedAtRoute("GetNoteById", new { id = result.Data!.Id, version = "1" }, result.Data)
            : BadRequest(new ProblemDetails { Title = "Não foi possível criar a nota", Detail = result.ErrorMessage, Status = StatusCodes.Status400BadRequest });
    }

    /// <summary>Updates an existing note.</summary>
    [HttpPut("{id:int}")]
    [ProducesResponseType(typeof(NoteResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<NoteResponse>> Update(int id, [FromBody] UpdateNoteRequest request)
    {
        var result = await _noteService.UpdateAsync(id, request);
        if (result.Success)
        {
            return Ok(result.Data);
        }

        return result.ErrorMessage!.Contains("não encontrada")
            ? NotFound(new ProblemDetails { Title = "Nota não encontrada", Detail = result.ErrorMessage, Status = StatusCodes.Status404NotFound })
            : BadRequest(new ProblemDetails { Title = "Não foi possível atualizar a nota", Detail = result.ErrorMessage, Status = StatusCodes.Status400BadRequest });
    }

    /// <summary>Deletes a note.</summary>
    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(int id)
    {
        var result = await _noteService.DeleteAsync(id);
        return result.Success
            ? NoContent()
            : NotFound(new ProblemDetails { Title = "Nota não encontrada", Detail = result.ErrorMessage, Status = StatusCodes.Status404NotFound });
    }
}
