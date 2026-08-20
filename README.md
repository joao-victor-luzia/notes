# MarkNotes

Aplicação completa de anotações com editor de Markdown, construída com arquitetura desacoplada entre frontend e backend.

| Camada | Tecnologia |
|---|---|
| Frontend | Angular 21 + PO UI 21 |
| Backend | C# / ASP.NET Core Web API (.NET 10) |
| Banco de dados | SQLite (via Entity Framework Core) |
| Formato das notas | Markdown (`.md`) |

---

## Funcionalidades

### Editor de notas
- Título da nota + conteúdo em Markdown
- Títulos/subtítulos (`#`, `##`, `###`), negrito, itálico, tachado
- Links, listas ordenadas/não ordenadas, checkboxes (tarefas)
- Citações, blocos de código, código inline, separadores e tabelas (GFM)
- Atalhos de teclado para as principais ações
- Três modos de visualização: edição, dividido (split) e prévia
- Prévia renderizada com sanitização (DOMPurify)

### Gerenciamento
- Criar, editar, salvar, excluir e listar notas
- Pesquisa por título e conteúdo
- Ordenação por título, data de criação e última alteração
- Visualização das datas de criação/alteração
- Exportação de nota como arquivo `.md`
- Cópia do Markdown para a área de transferência

### Experiência
- Indicador visual de alterações não salvas
- Confirmação antes de exclusões e descarte de alterações
- Notificações (PO UI toaster) após operações
- Estados de carregamento e mensagens de erro amigáveis
- Layout responsivo (sidebar + área de edição)
- Sem necessidade de recarregar a página

---

## Estrutura do projeto

```
marknotes/
├── backend/
│   └── MarkNotes.Api/                  # ASP.NET Core Web API
│       ├── Controllers/                # NotesController (REST, versionada)
│       ├── Services/                   # Regra de negócio (NoteService)
│       ├── Repositories/               # Acesso a dados (EF Core)
│       ├── Data/                       # DbContext + configuração do banco
│       ├── Models/                     # Entidade Note
│       ├── DTOs/                       # Contratos de entrada/saída
│       ├── Migrations/                 # Migrations do EF Core
│       ├── Properties/                 # launchSettings (porta 5000)
│       ├── appsettings.json            # Connection string + CORS
│       └── Program.cs                  # Pipeline, DI, Swagger, CORS
│
└── frontend/
    └── marknotes-web/                  # Angular + PO UI
        └── src/app/
            ├── core/config/            # AppConfig (environment)
            ├── shared/
            │   ├── components/
            │   │   └── markdown-editor/  # Editor Markdown (CVA + toolbar + atalhos)
            │   └── services/             # MarkdownService (marked + DOMPurify)
            └── notes/
                ├── models/              # Interfaces (Note, NoteSummary, etc.)
                ├── services/            # NoteApiService (único ponto HTTP)
                ├── components/
                │   ├── notes-list/      # Sidebar: busca, ordenação, listagem
                │   └── note-editor/     # Painel de edição e ações
                └── pages/
                    └── notes-page/      # Orquestração da tela principal
```

---

## Como executar

### Pré-requisitos
- [.NET SDK 10](https://dotnet.microsoft.com/download) (ou superior)
- [Node.js 20+](https://nodejs.org) e npm

### Backend (porta 5000)

```bash
cd backend/MarkNotes.Api
dotnet run
```

- API: `http://localhost:5000/api/v1/notes`
- Swagger: `http://localhost:5000/swagger`
- O banco SQLite (`marknotes.db`) é criado automaticamente na primeira execução (a aplicação aplica as migrations no startup em ambiente de desenvolvimento).

### Frontend (porta 4200)

Em outro terminal:

```bash
cd frontend/marknotes-web
npm install        # apenas na primeira vez
npm start          # ou: npx ng serve
```

- Aplicação: `http://localhost:4200`
- O endereço da API é configurado em `src/environments/environment.development.ts` (produção usa `environment.ts`).
- O CORS permitido para o frontend é definido em `appsettings.json` (`Cors:AllowedOrigins`).

---

## API REST (v1)

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/v1/notes` | Lista notas (query: `search`, `sortBy`, `sortDescending`, `page`, `pageSize`) |
| `GET` | `/api/v1/notes/{id}` | Obtém uma nota completa |
| `POST` | `/api/v1/notes` | Cria uma nota (`{ title, content }`) |
| `PUT` | `/api/v1/notes/{id}` | Atualiza uma nota |
| `DELETE` | `/api/v1/notes/{id}` | Exclui uma nota |

Exemplo de criação:

```bash
curl -X POST http://localhost:5000/api/v1/notes \
  -H "Content-Type: application/json" \
  -d '{"title": "Minha nota", "content": "# Título\n\n- [ ] tarefa"}'
```

A entidade `Note` possui `Id`, `Title` (máx. 200 caracteres), `Content` (Markdown), `CreatedAt` e `UpdatedAt`. A listagem devolve um resumo com prévia do conteúdo, para manter o payload leve.

---

## Decisões de arquitetura

- **Frontend/backend totalmente desacoplados**: o frontend consome exclusivamente a API HTTP; o backend não contém lógica de apresentação.
- **Markdown como formato canônico**: o editor manipula Markdown puro, garantindo conversão sem perdas para o formato final (exportação/cópia são o próprio conteúdo da nota).
- **Serviço HTTP único**: `NoteApiService` concentra todas as chamadas à API; componentes não fazem HTTP diretamente.
- **Versionamento de API**: rotas no padrão `api/v{version}/notes` via `Asp.Versioning`.
- **Tratamento de erros**: `ProblemDetails` no backend; mensagens amigáveis + notificações no frontend.
- **Segurança**: prévia do Markdown é sanitizada com DOMPurify antes da renderização.
- **Extensibilidade**: estrutura em camadas (Controllers → Services → Repositories → DbContext) pronta para receber autenticação, usuários e outros recursos no futuro, sem alterar o desenho atual.

## Atalhos do editor

| Atalho | Ação |
|---|---|
| `Ctrl+B` / `Ctrl+I` / `Ctrl+Shift+X` | Negrito / itálico / tachado |
| `Ctrl+E` | Código inline |
| `Ctrl+K` | Link |
| `Ctrl+1` / `Ctrl+2` / `Ctrl+3` | H1 / H2 / H3 |
| `Ctrl+Shift+8` / `Ctrl+Shift+7` | Lista não ordenada / ordenada |
| `Ctrl+Shift+T` | Tarefa (checkbox) |
| `Ctrl+Shift+9` | Citação |
| `Ctrl+Shift+K` | Bloco de código |
| `Ctrl+S` | Salvar nota (no painel do editor) |
| `Tab` | Indentar |
