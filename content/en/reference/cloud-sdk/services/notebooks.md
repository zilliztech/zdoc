---
title: "notebooks | Cloud"
slug: /cloud-sdk/services/notebooks
sidebar_label: "notebooks"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Region Notebook client adding cell editing, version management, and execution helpers. | Cloud"
sidebar_position: 18
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# notebooks

Region Notebook client adding cell editing, version management, and execution helpers.

## Client\{#client}
- Client: `NotebooksClient` — `client.notebooks`
- Region control plane

Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter tables.

## Methods\{#methods}

### `list_notebooks`\{#notebooks-list_notebooks}

List Notebooks in a project and region (GET /v2/notebooks).

RESTful API operation: `GET /v2/notebooks`

```python
list_notebooks(project_id: str | None = None, region_id: str | None = None, after_id: str | None = None, page: int | None = None, limit: int | None = None, folder_id: str | None = None, include_subfolders: bool | None = None, search: str | None = None, created_by: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `after_id` | `str \| None` |  | `None` |
| `page` | `int \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |
| `folder_id` | `str \| None` |  | `None` |
| `include_subfolders` | `bool \| None` |  | `None` |
| `search` | `str \| None` |  | `None` |
| `created_by` | `str \| None` |  | `None` |

**Pagination:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**Iteration:** `iter_notebooks(...)` walks every page of this operation — see [`iter_notebooks`](#notebooks-iter_notebooks).

### `iter_notebooks`\{#notebooks-iter_notebooks}

Iterate all items from list_notebooks across pages.

```python
iter_notebooks(project_id: str | None = None, region_id: str | None = None, after_id: str | None = None, page: int | None = None, limit: int | None = None, folder_id: str | None = None, include_subfolders: bool | None = None, search: str | None = None, created_by: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `after_id` | `str \| None` |  | `None` |
| `page` | `int \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |
| `folder_id` | `str \| None` |  | `None` |
| `include_subfolders` | `bool \| None` |  | `None` |
| `search` | `str \| None` |  | `None` |
| `created_by` | `str \| None` |  | `None` |

### `create_notebook`\{#notebooks-create_notebook}

Create a Notebook (POST /v2/notebooks).

RESTful API operation: `POST /v2/notebooks`

```python
create_notebook(project_id: str | None = None, region_id: str | None = None, request_id: str | None = None, name: str | None = None, cells: list[Mapping[str, Any]] | None = None, folder_id: str | None = None, compute_spec_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `request_id` | `str \| None` |  | `None` |
| `name` | `str \| None` |  | `None` |
| `cells` | `list[Mapping[str, Any]] \| None` |  | `None` |
| `folder_id` | `str \| None` |  | `None` |
| `compute_spec_id` | `str \| None` |  | `None` |

### `list_notebook_folders`\{#notebooks-list_notebook_folders}

List shared Notebook folders in a project and region (all folders by default, or filtered by parentFolderId) (GET /v2/notebooks/folders).

RESTful API operation: `GET /v2/notebooks/folders`

```python
list_notebook_folders(project_id: str | None = None, region_id: str | None = None, parent_folder_id: str | None = None, after_id: str | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `parent_folder_id` | `str \| None` |  | `None` |
| `after_id` | `str \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

**Pagination:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**Iteration:** `iter_notebook_folders(...)` walks every page of this operation — see [`iter_notebook_folders`](#notebooks-iter_notebook_folders).

### `iter_notebook_folders`\{#notebooks-iter_notebook_folders}

Iterate all items from list_notebook_folders across pages.

```python
iter_notebook_folders(project_id: str | None = None, region_id: str | None = None, parent_folder_id: str | None = None, after_id: str | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `parent_folder_id` | `str \| None` |  | `None` |
| `after_id` | `str \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

### `create_notebook_folder`\{#notebooks-create_notebook_folder}

Create a shared Notebook folder in a project and region (POST /v2/notebooks/folders).

RESTful API operation: `POST /v2/notebooks/folders`

```python
create_notebook_folder(project_id: str | None = None, region_id: str | None = None, name: str | None = None, parent_folder_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `name` | `str \| None` |  | `None` |
| `parent_folder_id` | `str \| None` |  | `None` |

### `delete_notebook_folder`\{#notebooks-delete_notebook_folder}

Soft-delete a Notebook folder (rejects non-empty folders unless recursive=true) (DELETE /v2/notebooks/folders/\{folderId\}).

RESTful API operation: `DELETE /v2/notebooks/folders/{folderId}`

```python
delete_notebook_folder(folder_id: str, project_id: str | None = None, region_id: str | None = None, recursive: bool | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `folder_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `recursive` | `bool \| None` |  | `None` |

### `get_notebook_folder`\{#notebooks-get_notebook_folder}

Read a shared Notebook folder with recursive subfolder, notebook, and active pipeline counts (GET /v2/notebooks/folders/\{folderId\}).

RESTful API operation: `GET /v2/notebooks/folders/{folderId}`

```python
get_notebook_folder(folder_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `folder_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `rename_notebook_folder`\{#notebooks-rename_notebook_folder}

Rename a shared Notebook folder (PATCH /v2/notebooks/folders/\{folderId\}).

RESTful API operation: `PATCH /v2/notebooks/folders/{folderId}`

```python
rename_notebook_folder(folder_id: str, project_id: str | None = None, region_id: str | None = None, name: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `folder_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `name` | `str \| None` |  | `None` |

### `move_notebook_folder`\{#notebooks-move_notebook_folder}

Move a shared Notebook folder to another parent folder or project root (POST /v2/notebooks/folders/\{folderId\}/move).

RESTful API operation: `POST /v2/notebooks/folders/{folderId}/move`

```python
move_notebook_folder(folder_id: str, project_id: str | None = None, region_id: str | None = None, parent_folder_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `folder_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `parent_folder_id` | `str \| None` |  | `None` |

### `list_notebook_secrets`\{#notebooks-list_notebook_secrets}

List encrypted Secret metadata in a project and region (values are never returned) (GET /v2/notebooks/secrets).

RESTful API operation: `GET /v2/notebooks/secrets`

```python
list_notebook_secrets(project_id: str | None = None, region_id: str | None = None, after_id: str | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `after_id` | `str \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

**Pagination:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**Iteration:** `iter_notebook_secrets(...)` walks every page of this operation — see [`iter_notebook_secrets`](#notebooks-iter_notebook_secrets).

### `iter_notebook_secrets`\{#notebooks-iter_notebook_secrets}

Iterate all items from list_notebook_secrets across pages.

```python
iter_notebook_secrets(project_id: str | None = None, region_id: str | None = None, after_id: str | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `after_id` | `str \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

### `create_notebook_secret`\{#notebooks-create_notebook_secret}

Create an encrypted project-scoped Secret (value is write-only) (POST /v2/notebooks/secrets).

RESTful API operation: `POST /v2/notebooks/secrets`

```python
create_notebook_secret(project_id: str | None = None, region_id: str | None = None, name: str | None = None, value: str | None = None, description: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `name` | `str \| None` |  | `None` |
| `value` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |

### `delete_notebook_secret`\{#notebooks-delete_notebook_secret}

Delete an encrypted Secret, wipe its ciphertext, and remove all Notebook bindings (DELETE /v2/notebooks/secrets/\{secretId\}).

RESTful API operation: `DELETE /v2/notebooks/secrets/{secretId}`

```python
delete_notebook_secret(secret_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `secret_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `rotate_notebook_secret`\{#notebooks-rotate_notebook_secret}

Rotate an encrypted Secret value or update its description (PUT /v2/notebooks/secrets/\{secretId\}).

RESTful API operation: `PUT /v2/notebooks/secrets/{secretId}`

```python
rotate_notebook_secret(secret_id: str, project_id: str | None = None, region_id: str | None = None, value: str | None = None, description: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `secret_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `value` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |

### `list_notebook_compute_specs`\{#notebooks-list_notebook_compute_specs}

List active compute specs available for Notebooks and Pipelines in a region (GET /v2/notebooks/specs).

RESTful API operation: `GET /v2/notebooks/specs`

```python
list_notebook_compute_specs(project_id: str | None = None, region_id: str | None = None, job_only: bool | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `job_only` | `bool \| None` |  | `None` |

### `list_notebook_variables`\{#notebooks-list_notebook_variables}

List project-scoped plaintext Variables (GET /v2/notebooks/variables).

RESTful API operation: `GET /v2/notebooks/variables`

```python
list_notebook_variables(project_id: str | None = None, region_id: str | None = None, after_id: str | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `after_id` | `str \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

**Pagination:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**Iteration:** `iter_notebook_variables(...)` walks every page of this operation — see [`iter_notebook_variables`](#notebooks-iter_notebook_variables).

### `iter_notebook_variables`\{#notebooks-iter_notebook_variables}

Iterate all items from list_notebook_variables across pages.

```python
iter_notebook_variables(project_id: str | None = None, region_id: str | None = None, after_id: str | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `after_id` | `str \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

### `create_notebook_variable`\{#notebooks-create_notebook_variable}

Create a project-scoped plaintext Variable (POST /v2/notebooks/variables).

RESTful API operation: `POST /v2/notebooks/variables`

```python
create_notebook_variable(project_id: str | None = None, region_id: str | None = None, name: str | None = None, value: str | None = None, description: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `name` | `str \| None` |  | `None` |
| `value` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |

### `delete_notebook_variable`\{#notebooks-delete_notebook_variable}

Delete a project-scoped plaintext Variable (DELETE /v2/notebooks/variables/\{variableId\}).

RESTful API operation: `DELETE /v2/notebooks/variables/{variableId}`

```python
delete_notebook_variable(variable_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `variable_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `update_notebook_variable`\{#notebooks-update_notebook_variable}

Update a project-scoped plaintext Variable (PATCH /v2/notebooks/variables/\{variableId\}).

RESTful API operation: `PATCH /v2/notebooks/variables/{variableId}`

```python
update_notebook_variable(variable_id: str, project_id: str | None = None, region_id: str | None = None, value: str | None = None, description: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `variable_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `value` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |

### `delete_notebook`\{#notebooks-delete_notebook}

Delete a Notebook and reclaim its schedules, executions, sandboxes and runtime keys (DELETE /v2/notebooks/\{notebookId\}).

RESTful API operation: `DELETE /v2/notebooks/{notebookId}`

```python
delete_notebook(notebook_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `get_notebook`\{#notebooks-get_notebook}

Read a Notebook document (GET /v2/notebooks/\{notebookId\}).

RESTful API operation: `GET /v2/notebooks/{notebookId}`

```python
get_notebook(notebook_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `patch_notebook`\{#notebooks-patch_notebook}

Apply Notebook cell edits with optimistic concurrency (PATCH /v2/notebooks/\{notebookId\}).

RESTful API operation: `PATCH /v2/notebooks/{notebookId}`

```python
patch_notebook(notebook_id: str, project_id: str | None = None, region_id: str | None = None, request_id: str | None = None, expected_edit_seq: int | None = None, operations: list[Mapping[str, Any]] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `request_id` | `str \| None` |  | `None` |
| `expected_edit_seq` | `int \| None` |  | `None` |
| `operations` | `list[Mapping[str, Any]] \| None` |  | `None` |

### `clone_notebook`\{#notebooks-clone_notebook}

Clone an existing Notebook (cells, compute spec, and default environment) into a new Notebook (POST /v2/notebooks/\{notebookId\}/clone).

RESTful API operation: `POST /v2/notebooks/{notebookId}/clone`

```python
clone_notebook(notebook_id: str, project_id: str | None = None, region_id: str | None = None, request_id: str | None = None, name: str | None = None, folder_id: str | None = None, version_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `request_id` | `str \| None` |  | `None` |
| `name` | `str \| None` |  | `None` |
| `folder_id` | `str \| None` |  | `None` |
| `version_id` | `str \| None` |  | `None` |

### `get_notebook_dependencies`\{#notebooks-get_notebook_dependencies}

Read saved Notebook draft dependencies and resolved package lock (GET /v2/notebooks/\{notebookId\}/dependencies).

RESTful API operation: `GET /v2/notebooks/{notebookId}/dependencies`

```python
get_notebook_dependencies(notebook_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `submit_notebook_execution`\{#notebooks-submit_notebook_execution}

Submit a Notebook execution directly to QUEUED (POST /v2/notebooks/\{notebookId\}/executions).

RESTful API operation: `POST /v2/notebooks/{notebookId}/executions`

```python
submit_notebook_execution(notebook_id: str, project_id: str | None = None, region_id: str | None = None, request_id: str | None = None, expected_edit_seq: int | None = None, cell_ids: list[str] | None = None, params: Mapping[str, Any] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `request_id` | `str \| None` |  | `None` |
| `expected_edit_seq` | `int \| None` |  | `None` |
| `cell_ids` | `list[str] \| None` |  | `None` |
| `params` | `Mapping[str, Any] \| None` |  | `None` |

### `get_notebook_execution`\{#notebooks-get_notebook_execution}

Read execution state and bounded cell results (GET /v2/notebooks/\{notebookId\}/executions/\{executionId\}).

RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}`

```python
get_notebook_execution(notebook_id: str, execution_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `execution_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `cancel_notebook_execution`\{#notebooks-cancel_notebook_execution}

Cancel a Notebook execution (POST /v2/notebooks/\{notebookId\}/executions/\{executionId\}/cancel).

RESTful API operation: `POST /v2/notebooks/{notebookId}/executions/{executionId}/cancel`

```python
cancel_notebook_execution(notebook_id: str, execution_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `execution_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `get_cell_ray_progress`\{#notebooks-get_cell_ray_progress}

Read lightweight live Ray progress, cluster prepare phase, and background task state for one Notebook cell execution (GET /v2/notebooks/\{notebookId\}/executions/\{executionId\}/cells/\{cellExecutionId\}/ray-progress).

RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/cells/{cellExecutionId}/ray-progress`

```python
get_cell_ray_progress(notebook_id: str, execution_id: str, cell_execution_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `execution_id` | `str` | Yes |  |
| `cell_execution_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `get_cell_spark_progress`\{#notebooks-get_cell_spark_progress}

Read lightweight live Spark progress and cluster prepare phase for one Notebook cell execution (GET /v2/notebooks/\{notebookId\}/executions/\{executionId\}/cells/\{cellExecutionId\}/spark-progress).

RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/cells/{cellExecutionId}/spark-progress`

```python
get_cell_spark_progress(notebook_id: str, execution_id: str, cell_execution_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `execution_id` | `str` | Yes |  |
| `cell_execution_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `get_notebook_cell_artifact`\{#notebooks-get_notebook_cell_artifact}

Stream a binary artifact emitted by a Notebook execution cell (GET /v2/notebooks/\{notebookId\}/executions/\{executionId\}/cells/\{cellId\}/artifacts/\{artifactId\}).

RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/cells/{cellId}/artifacts/{artifactId}`

```python
get_notebook_cell_artifact(notebook_id: str, execution_id: str, cell_id: str, artifact_id: str, project_id: str | None = None, region_id: str | None = None, byte_start: int | None = None, byte_end: int | None = None, if_none_match: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `execution_id` | `str` | Yes |  |
| `cell_id` | `str` | Yes |  |
| `artifact_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `byte_start` | `int \| None` |  | `None` |
| `byte_end` | `int \| None` |  | `None` |
| `if_none_match` | `str \| None` |  | `None` |

### `get_notebook_cell_output`\{#notebooks-get_notebook_cell_output}

Read the full structured output manifest for a Notebook execution cell (GET /v2/notebooks/\{notebookId\}/executions/\{executionId\}/cells/\{cellId\}/output).

RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/cells/{cellId}/output`

```python
get_notebook_cell_output(notebook_id: str, execution_id: str, cell_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `execution_id` | `str` | Yes |  |
| `cell_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `list_spark_history`\{#notebooks-list_spark_history}

Read Spark cell history using the original Notebook's current result-view permission (GET /v2/notebooks/\{notebookId\}/executions/\{executionId\}/spark-history).

RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/spark-history`

```python
list_spark_history(notebook_id: str, execution_id: str, kind: str, cell_execution_id: str, project_id: str | None = None, region_id: str | None = None, stage_id: int | None = None, stage_attempt: int | None = None, after_id: int | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `execution_id` | `str` | Yes |  |
| `kind` | `str` | Yes |  |
| `cell_execution_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `stage_id` | `int \| None` |  | `None` |
| `stage_attempt` | `int \| None` |  | `None` |
| `after_id` | `int \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

**Pagination:** Paged with mode `after_id`, page=`after_id`, size=`limit`, cursor=`nextAfterId`

### `get_spark_history_details`\{#notebooks-get_spark_history_details}

Read Spark execution details using current Notebook result-view permission (GET /v2/notebooks/\{notebookId\}/executions/\{executionId\}/spark-history/details).

RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/spark-history/details`

```python
get_spark_history_details(notebook_id: str, execution_id: str, kind: str, cell_execution_id: str, project_id: str | None = None, region_id: str | None = None, object_key: str | None = None, after_id: int | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `execution_id` | `str` | Yes |  |
| `kind` | `str` | Yes |  |
| `cell_execution_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `object_key` | `str \| None` |  | `None` |
| `after_id` | `int \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

**Pagination:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`details`, cursor=`nextAfterId`

**Iteration:** `iter_spark_history_details(...)` walks every page of this operation — see [`iter_spark_history_details`](#notebooks-iter_spark_history_details).

### `iter_spark_history_details`\{#notebooks-iter_spark_history_details}

Iterate all items from get_spark_history_details across pages.

```python
iter_spark_history_details(notebook_id: str, execution_id: str, kind: str, cell_execution_id: str, project_id: str | None = None, region_id: str | None = None, object_key: str | None = None, after_id: int | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `execution_id` | `str` | Yes |  |
| `kind` | `str` | Yes |  |
| `cell_execution_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `object_key` | `str \| None` |  | `None` |
| `after_id` | `int \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

### `get_spark_execution_logs`\{#notebooks-get_spark_execution_logs}

Read Spark Driver and Executor logs with current Notebook view permission (GET /v2/notebooks/\{notebookId\}/executions/\{executionId\}/spark-history/logs).

RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/spark-history/logs`

```python
get_spark_execution_logs(notebook_id: str, execution_id: str, start: int, end: int, spark_application_id: str, project_id: str | None = None, region_id: str | None = None, keyword: str | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `execution_id` | `str` | Yes |  |
| `start` | `int` | Yes |  |
| `end` | `int` | Yes |  |
| `spark_application_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `keyword` | `str \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

### `get_spark_execution_metrics`\{#notebooks-get_spark_execution_metrics}

Read per-pod Spark CPU cores or working-set memory bytes with current Notebook view permission (GET /v2/notebooks/\{notebookId\}/executions/\{executionId\}/spark-history/metrics).

RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/spark-history/metrics`

```python
get_spark_execution_metrics(notebook_id: str, execution_id: str, start: int, end: int, metric: str, spark_application_id: str, project_id: str | None = None, region_id: str | None = None, step_seconds: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `execution_id` | `str` | Yes |  |
| `start` | `int` | Yes |  |
| `end` | `int` | Yes |  |
| `metric` | `str` | Yes |  |
| `spark_application_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `step_seconds` | `int \| None` |  | `None` |

### `get_spark_execution_metrics_bundle`\{#notebooks-get_spark_execution_metrics_bundle}

Read multiple per-pod Spark resource metrics in one request (GET /v2/notebooks/\{notebookId\}/executions/\{executionId\}/spark-history/metrics/bundle).

RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/spark-history/metrics/bundle`

```python
get_spark_execution_metrics_bundle(notebook_id: str, execution_id: str, start: int, end: int, spark_application_id: str, project_id: str | None = None, region_id: str | None = None, metrics: list[str] | None = None, step_seconds: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `execution_id` | `str` | Yes |  |
| `start` | `int` | Yes |  |
| `end` | `int` | Yes |  |
| `spark_application_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `metrics` | `list[str] \| None` |  | `None` |
| `step_seconds` | `int \| None` |  | `None` |

### `get_spark_history_overview`\{#notebooks-get_spark_history_overview}

Read Spark application summary, executors, and environment in one request (GET /v2/notebooks/\{notebookId\}/executions/\{executionId\}/spark-history/overview).

RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/spark-history/overview`

```python
get_spark_history_overview(notebook_id: str, execution_id: str, cell_execution_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `execution_id` | `str` | Yes |  |
| `cell_execution_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `stream_notebook_execution`\{#notebooks-stream_notebook_execution}

Stream live cell output deltas and state transitions over Server-Sent Events (GET /v2/notebooks/\{notebookId\}/executions/\{executionId\}/stream).

RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/stream`

```python
stream_notebook_execution(notebook_id: str, execution_id: str, project_id: str | None = None, region_id: str | None = None, after_seq: int | None = None, last_event_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `execution_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `after_seq` | `int \| None` |  | `None` |
| `last_event_id` | `str \| None` |  | `None` |

### `move_notebook`\{#notebooks-move_notebook}

Move a Notebook to another folder or project root within the same project and region (POST /v2/notebooks/\{notebookId\}/move).

RESTful API operation: `POST /v2/notebooks/{notebookId}/move`

```python
move_notebook(notebook_id: str, project_id: str | None = None, region_id: str | None = None, folder_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `folder_id` | `str \| None` |  | `None` |

### `rename_notebook`\{#notebooks-rename_notebook}

Rename a Notebook (PATCH /v2/notebooks/\{notebookId\}/name).

RESTful API operation: `PATCH /v2/notebooks/{notebookId}/name`

```python
rename_notebook(notebook_id: str, project_id: str | None = None, region_id: str | None = None, name: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `name` | `str \| None` |  | `None` |

### `get_notebook_resources`\{#notebooks-get_notebook_resources}

Read live sandbox compute resources and runtime status for a Notebook (GET /v2/notebooks/\{notebookId\}/resources).

RESTful API operation: `GET /v2/notebooks/{notebookId}/resources`

```python
get_notebook_resources(notebook_id: str, project_id: str | None = None, region_id: str | None = None, sample: bool | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `sample` | `bool \| None` |  | `None` |

### `list_notebook_secret_bindings`\{#notebooks-list_notebook_secret_bindings}

List Secrets explicitly bound to a Notebook (metadata only) (GET /v2/notebooks/\{notebookId\}/secrets).

RESTful API operation: `GET /v2/notebooks/{notebookId}/secrets`

```python
list_notebook_secret_bindings(notebook_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `replace_notebook_secret_bindings`\{#notebooks-replace_notebook_secret_bindings}

Replace the explicit allowlist of Secrets bound to a Notebook (PUT /v2/notebooks/\{notebookId\}/secrets).

RESTful API operation: `PUT /v2/notebooks/{notebookId}/secrets`

```python
replace_notebook_secret_bindings(notebook_id: str, project_id: str | None = None, region_id: str | None = None, secret_ids: list[str] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `secret_ids` | `list[str] \| None` |  | `None` |

### `update_notebook_compute_spec`\{#notebooks-update_notebook_compute_spec}

Bind or switch a Notebook's compute spec (restarts an active idle session) (PATCH /v2/notebooks/\{notebookId\}/spec).

RESTful API operation: `PATCH /v2/notebooks/{notebookId}/spec`

```python
update_notebook_compute_spec(notebook_id: str, project_id: str | None = None, region_id: str | None = None, compute_spec_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `compute_spec_id` | `str \| None` |  | `None` |

### `list_notebook_versions`\{#notebooks-list_notebook_versions}

List saved HISTORY versions of a Notebook, newest first (GET /v2/notebooks/\{notebookId\}/versions).

RESTful API operation: `GET /v2/notebooks/{notebookId}/versions`

```python
list_notebook_versions(notebook_id: str, project_id: str | None = None, region_id: str | None = None, before_version_no: int | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `before_version_no` | `int \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

**Pagination:** Paged with mode `before_version`, page=`before_version_no`, size=`limit`, items=`records`, cursor=`nextBeforeVersionNo`

**Iteration:** `iter_notebook_versions(...)` walks every page of this operation — see [`iter_notebook_versions`](#notebooks-iter_notebook_versions).

### `iter_notebook_versions`\{#notebooks-iter_notebook_versions}

Iterate all items from list_notebook_versions across pages.

```python
iter_notebook_versions(notebook_id: str, project_id: str | None = None, region_id: str | None = None, before_version_no: int | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `before_version_no` | `int \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

### `save_notebook_version`\{#notebooks-save_notebook_version}

Save the Notebook document as an immutable HISTORY version (POST /v2/notebooks/\{notebookId\}/versions).

RESTful API operation: `POST /v2/notebooks/{notebookId}/versions`

```python
save_notebook_version(notebook_id: str, project_id: str | None = None, region_id: str | None = None, request_id: str | None = None, expected_edit_seq: int | None = None, description: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `request_id` | `str \| None` |  | `None` |
| `expected_edit_seq` | `int \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |

### `get_notebook_version`\{#notebooks-get_notebook_version}

Read a saved HISTORY version with its cells, locked environment and discovered parameters (GET /v2/notebooks/\{notebookId\}/versions/\{versionId\}).

RESTful API operation: `GET /v2/notebooks/{notebookId}/versions/{versionId}`

```python
get_notebook_version(notebook_id: str, version_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `version_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `restore_notebook_version`\{#notebooks-restore_notebook_version}

Restore the CURRENT draft cells and default environment binding from a saved HISTORY version (POST /v2/notebooks/\{notebookId\}/versions/\{versionId\}/restore).

RESTful API operation: `POST /v2/notebooks/{notebookId}/versions/{versionId}/restore`

```python
restore_notebook_version(notebook_id: str, version_id: str, project_id: str | None = None, region_id: str | None = None, request_id: str | None = None, expected_edit_seq: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `version_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `request_id` | `str \| None` |  | `None` |
| `expected_edit_seq` | `int \| None` |  | `None` |

### `list_ray_clusters`\{#notebooks-list_ray_clusters}

List Ray clusters visible to the caller in a project and region (GET /v2/ray/clusters).

RESTful API operation: `GET /v2/ray/clusters`

```python
list_ray_clusters(project_id: str | None = None, region_id: str | None = None, states: str | None = None, owner_type: str | None = None, notebook_id: str | None = None, search: str | None = None, submitted_by_me: bool | None = None, requested_after: str | None = None, requested_before: str | None = None, after_id: int | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `states` | `str \| None` |  | `None` |
| `owner_type` | `str \| None` |  | `None` |
| `notebook_id` | `str \| None` |  | `None` |
| `search` | `str \| None` |  | `None` |
| `submitted_by_me` | `bool \| None` |  | `None` |
| `requested_after` | `str \| None` |  | `None` |
| `requested_before` | `str \| None` |  | `None` |
| `after_id` | `int \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

**Pagination:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**Iteration:** `iter_ray_clusters(...)` walks every page of this operation — see [`iter_ray_clusters`](#notebooks-iter_ray_clusters).

### `iter_ray_clusters`\{#notebooks-iter_ray_clusters}

Iterate all items from list_ray_clusters across pages.

```python
iter_ray_clusters(project_id: str | None = None, region_id: str | None = None, states: str | None = None, owner_type: str | None = None, notebook_id: str | None = None, search: str | None = None, submitted_by_me: bool | None = None, requested_after: str | None = None, requested_before: str | None = None, after_id: int | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `states` | `str \| None` |  | `None` |
| `owner_type` | `str \| None` |  | `None` |
| `notebook_id` | `str \| None` |  | `None` |
| `search` | `str \| None` |  | `None` |
| `submitted_by_me` | `bool \| None` |  | `None` |
| `requested_after` | `str \| None` |  | `None` |
| `requested_before` | `str \| None` |  | `None` |
| `after_id` | `int \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

### `get_ray_cluster`\{#notebooks-get_ray_cluster}

Get summary metadata, job views, completeness, and diagnostics for a Ray cluster (GET /v2/ray/clusters/\{rayJobId\}).

RESTful API operation: `GET /v2/ray/clusters/{rayJobId}`

```python
get_ray_cluster(ray_job_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `ray_job_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `list_ray_cluster_actors`\{#notebooks-list_ray_cluster_actors}

List paginated Ray actors created within a Ray cluster (GET /v2/ray/clusters/\{rayJobId\}/ray-history/actors).

RESTful API operation: `GET /v2/ray/clusters/{rayJobId}/ray-history/actors`

```python
list_ray_cluster_actors(ray_job_id: str, project_id: str | None = None, region_id: str | None = None, job_id: str | None = None, state: str | None = None, cell_execution_id: str | None = None, search: str | None = None, after_id: int | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `ray_job_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `job_id` | `str \| None` |  | `None` |
| `state` | `str \| None` |  | `None` |
| `cell_execution_id` | `str \| None` |  | `None` |
| `search` | `str \| None` |  | `None` |
| `after_id` | `int \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

**Pagination:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**Iteration:** `iter_ray_cluster_actors(...)` walks every page of this operation — see [`iter_ray_cluster_actors`](#notebooks-iter_ray_cluster_actors).

### `iter_ray_cluster_actors`\{#notebooks-iter_ray_cluster_actors}

Iterate all items from list_ray_cluster_actors across pages.

```python
iter_ray_cluster_actors(ray_job_id: str, project_id: str | None = None, region_id: str | None = None, job_id: str | None = None, state: str | None = None, cell_execution_id: str | None = None, search: str | None = None, after_id: int | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `ray_job_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `job_id` | `str \| None` |  | `None` |
| `state` | `str \| None` |  | `None` |
| `cell_execution_id` | `str \| None` |  | `None` |
| `search` | `str \| None` |  | `None` |
| `after_id` | `int \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

### `get_ray_cluster_jobs`\{#notebooks-get_ray_cluster_jobs}

Read driver jobs, submission jobs, and per-function task progress for a Ray cluster (GET /v2/ray/clusters/\{rayJobId\}/ray-history/jobs).

RESTful API operation: `GET /v2/ray/clusters/{rayJobId}/ray-history/jobs`

```python
get_ray_cluster_jobs(ray_job_id: str, project_id: str | None = None, region_id: str | None = None, job_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `ray_job_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `job_id` | `str \| None` |  | `None` |

### `get_ray_cluster_logs`\{#notebooks-get_ray_cluster_logs}

Read Loki logs for a Ray cluster with system heartbeat noise filtered by default (GET /v2/ray/clusters/\{rayJobId\}/ray-history/logs).

RESTful API operation: `GET /v2/ray/clusters/{rayJobId}/ray-history/logs`

```python
get_ray_cluster_logs(ray_job_id: str, project_id: str | None = None, region_id: str | None = None, start: int | None = None, end: int | None = None, pod: str | None = None, node_id: str | None = None, worker_id: str | None = None, actor_id: str | None = None, role: str | None = None, include_system: bool | None = None, keyword: str | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `ray_job_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `start` | `int \| None` |  | `None` |
| `end` | `int \| None` |  | `None` |
| `pod` | `str \| None` |  | `None` |
| `node_id` | `str \| None` |  | `None` |
| `worker_id` | `str \| None` |  | `None` |
| `actor_id` | `str \| None` |  | `None` |
| `role` | `str \| None` |  | `None` |
| `include_system` | `bool \| None` |  | `None` |
| `keyword` | `str \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

### `get_ray_cluster_metrics`\{#notebooks-get_ray_cluster_metrics}

Read per-pod CPU, memory, Ray Object Store, or GPU metrics for a Ray cluster (GET /v2/ray/clusters/\{rayJobId\}/ray-history/metrics).

RESTful API operation: `GET /v2/ray/clusters/{rayJobId}/ray-history/metrics`

```python
get_ray_cluster_metrics(ray_job_id: str, metric: str, project_id: str | None = None, region_id: str | None = None, start: int | None = None, end: int | None = None, step_seconds: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `ray_job_id` | `str` | Yes |  |
| `metric` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `start` | `int \| None` |  | `None` |
| `end` | `int \| None` |  | `None` |
| `step_seconds` | `int \| None` |  | `None` |

### `get_ray_cluster_metrics_bundle`\{#notebooks-get_ray_cluster_metrics_bundle}

Read multiple per-pod Ray cluster telemetry series in one request (GET /v2/ray/clusters/\{rayJobId\}/ray-history/metrics/bundle).

RESTful API operation: `GET /v2/ray/clusters/{rayJobId}/ray-history/metrics/bundle`

```python
get_ray_cluster_metrics_bundle(ray_job_id: str, project_id: str | None = None, region_id: str | None = None, start: int | None = None, end: int | None = None, metrics: list[str] | None = None, step_seconds: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `ray_job_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `start` | `int \| None` |  | `None` |
| `end` | `int \| None` |  | `None` |
| `metrics` | `list[str] \| None` |  | `None` |
| `step_seconds` | `int \| None` |  | `None` |

### `list_ray_cluster_nodes`\{#notebooks-list_ray_cluster_nodes}

List Ray nodes belonging to a Ray cluster (GET /v2/ray/clusters/\{rayJobId\}/ray-history/nodes).

RESTful API operation: `GET /v2/ray/clusters/{rayJobId}/ray-history/nodes`

```python
list_ray_cluster_nodes(ray_job_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `ray_job_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `list_ray_cluster_placement_groups`\{#notebooks-list_ray_cluster_placement_groups}

List placement groups created within a Ray cluster (GET /v2/ray/clusters/\{rayJobId\}/ray-history/placement-groups).

RESTful API operation: `GET /v2/ray/clusters/{rayJobId}/ray-history/placement-groups`

```python
list_ray_cluster_placement_groups(ray_job_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `ray_job_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `list_ray_cluster_tasks`\{#notebooks-list_ray_cluster_tasks}

List paginated Ray tasks with parent_task_id hierarchy and log byte ranges (GET /v2/ray/clusters/\{rayJobId\}/ray-history/tasks).

RESTful API operation: `GET /v2/ray/clusters/{rayJobId}/ray-history/tasks`

```python
list_ray_cluster_tasks(ray_job_id: str, project_id: str | None = None, region_id: str | None = None, job_id: str | None = None, func_name: str | None = None, state: str | None = None, parent_task_id: str | None = None, actor_id: str | None = None, node_id: str | None = None, worker_id: str | None = None, cell_execution_id: str | None = None, after_id: int | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `ray_job_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `job_id` | `str \| None` |  | `None` |
| `func_name` | `str \| None` |  | `None` |
| `state` | `str \| None` |  | `None` |
| `parent_task_id` | `str \| None` |  | `None` |
| `actor_id` | `str \| None` |  | `None` |
| `node_id` | `str \| None` |  | `None` |
| `worker_id` | `str \| None` |  | `None` |
| `cell_execution_id` | `str \| None` |  | `None` |
| `after_id` | `int \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

**Pagination:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**Iteration:** `iter_ray_cluster_tasks(...)` walks every page of this operation — see [`iter_ray_cluster_tasks`](#notebooks-iter_ray_cluster_tasks).

### `iter_ray_cluster_tasks`\{#notebooks-iter_ray_cluster_tasks}

Iterate all items from list_ray_cluster_tasks across pages.

```python
iter_ray_cluster_tasks(ray_job_id: str, project_id: str | None = None, region_id: str | None = None, job_id: str | None = None, func_name: str | None = None, state: str | None = None, parent_task_id: str | None = None, actor_id: str | None = None, node_id: str | None = None, worker_id: str | None = None, cell_execution_id: str | None = None, after_id: int | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `ray_job_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `job_id` | `str \| None` |  | `None` |
| `func_name` | `str \| None` |  | `None` |
| `state` | `str \| None` |  | `None` |
| `parent_task_id` | `str \| None` |  | `None` |
| `actor_id` | `str \| None` |  | `None` |
| `node_id` | `str \| None` |  | `None` |
| `worker_id` | `str \| None` |  | `None` |
| `cell_execution_id` | `str \| None` |  | `None` |
| `after_id` | `int \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

### `list_ray_cluster_workers`\{#notebooks-list_ray_cluster_workers}

List paginated Ray worker processes belonging to a Ray cluster (GET /v2/ray/clusters/\{rayJobId\}/ray-history/workers).

RESTful API operation: `GET /v2/ray/clusters/{rayJobId}/ray-history/workers`

```python
list_ray_cluster_workers(ray_job_id: str, project_id: str | None = None, region_id: str | None = None, node_id: str | None = None, job_id: str | None = None, state: str | None = None, after_id: int | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `ray_job_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `node_id` | `str \| None` |  | `None` |
| `job_id` | `str \| None` |  | `None` |
| `state` | `str \| None` |  | `None` |
| `after_id` | `int \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

**Pagination:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**Iteration:** `iter_ray_cluster_workers(...)` walks every page of this operation — see [`iter_ray_cluster_workers`](#notebooks-iter_ray_cluster_workers).

### `iter_ray_cluster_workers`\{#notebooks-iter_ray_cluster_workers}

Iterate all items from list_ray_cluster_workers across pages.

```python
iter_ray_cluster_workers(ray_job_id: str, project_id: str | None = None, region_id: str | None = None, node_id: str | None = None, job_id: str | None = None, state: str | None = None, after_id: int | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `ray_job_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `node_id` | `str \| None` |  | `None` |
| `job_id` | `str \| None` |  | `None` |
| `state` | `str \| None` |  | `None` |
| `after_id` | `int \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

### `list_spark_applications`\{#notebooks-list_spark_applications}

List Spark applications visible to the caller in a project and region (GET /v2/spark/applications).

RESTful API operation: `GET /v2/spark/applications`

```python
list_spark_applications(project_id: str | None = None, region_id: str | None = None, states: str | None = None, owner_type: str | None = None, notebook_id: str | None = None, search: str | None = None, submitted_by_me: bool | None = None, requested_after: str | None = None, requested_before: str | None = None, after_id: int | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `states` | `str \| None` |  | `None` |
| `owner_type` | `str \| None` |  | `None` |
| `notebook_id` | `str \| None` |  | `None` |
| `search` | `str \| None` |  | `None` |
| `submitted_by_me` | `bool \| None` |  | `None` |
| `requested_after` | `str \| None` |  | `None` |
| `requested_before` | `str \| None` |  | `None` |
| `after_id` | `int \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

**Pagination:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**Iteration:** `iter_spark_applications(...)` walks every page of this operation — see [`iter_spark_applications`](#notebooks-iter_spark_applications).

### `iter_spark_applications`\{#notebooks-iter_spark_applications}

Iterate all items from list_spark_applications across pages.

```python
iter_spark_applications(project_id: str | None = None, region_id: str | None = None, states: str | None = None, owner_type: str | None = None, notebook_id: str | None = None, search: str | None = None, submitted_by_me: bool | None = None, requested_after: str | None = None, requested_before: str | None = None, after_id: int | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `states` | `str \| None` |  | `None` |
| `owner_type` | `str \| None` |  | `None` |
| `notebook_id` | `str \| None` |  | `None` |
| `search` | `str \| None` |  | `None` |
| `submitted_by_me` | `bool \| None` |  | `None` |
| `requested_after` | `str \| None` |  | `None` |
| `requested_before` | `str \| None` |  | `None` |
| `after_id` | `int \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

### `get_spark_application`\{#notebooks-get_spark_application}

Get summary metadata and diagnostics for a Spark application (GET /v2/spark/applications/\{applicationId\}).

RESTful API operation: `GET /v2/spark/applications/{applicationId}`

```python
get_spark_application(application_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `application_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `list_spark_application_history`\{#notebooks-list_spark_application_history}

Read paginated Spark Jobs, Stages, or Tasks for a Spark application (GET /v2/spark/applications/\{applicationId\}/spark-history).

RESTful API operation: `GET /v2/spark/applications/{applicationId}/spark-history`

```python
list_spark_application_history(application_id: str, kind: str, project_id: str | None = None, region_id: str | None = None, job_id: int | None = None, stage_id: int | None = None, stage_attempt: int | None = None, after_id: int | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `application_id` | `str` | Yes |  |
| `kind` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `job_id` | `int \| None` |  | `None` |
| `stage_id` | `int \| None` |  | `None` |
| `stage_attempt` | `int \| None` |  | `None` |
| `after_id` | `int \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

**Pagination:** Paged with mode `after_id`, page=`after_id`, size=`limit`, cursor=`nextAfterId`

### `get_spark_application_history_details`\{#notebooks-get_spark_application_history_details}

Read detailed Spark Job, Stage, SQL, DAG, Executor, or Environment records for a Spark application (GET /v2/spark/applications/\{applicationId\}/spark-history/details).

RESTful API operation: `GET /v2/spark/applications/{applicationId}/spark-history/details`

```python
get_spark_application_history_details(application_id: str, kind: str, project_id: str | None = None, region_id: str | None = None, object_key: str | None = None, after_id: int | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `application_id` | `str` | Yes |  |
| `kind` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `object_key` | `str \| None` |  | `None` |
| `after_id` | `int \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

**Pagination:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`details`, cursor=`nextAfterId`

**Iteration:** `iter_spark_application_history_details(...)` walks every page of this operation — see [`iter_spark_application_history_details`](#notebooks-iter_spark_application_history_details).

### `iter_spark_application_history_details`\{#notebooks-iter_spark_application_history_details}

Iterate all items from get_spark_application_history_details across pages.

```python
iter_spark_application_history_details(application_id: str, kind: str, project_id: str | None = None, region_id: str | None = None, object_key: str | None = None, after_id: int | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `application_id` | `str` | Yes |  |
| `kind` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `object_key` | `str \| None` |  | `None` |
| `after_id` | `int \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

### `get_spark_application_logs`\{#notebooks-get_spark_application_logs}

Read Spark Driver and Executor logs for an authorized Spark application (GET /v2/spark/applications/\{applicationId\}/spark-history/logs).

RESTful API operation: `GET /v2/spark/applications/{applicationId}/spark-history/logs`

```python
get_spark_application_logs(application_id: str, start: int, end: int, project_id: str | None = None, region_id: str | None = None, keyword: str | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `application_id` | `str` | Yes |  |
| `start` | `int` | Yes |  |
| `end` | `int` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `keyword` | `str \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

### `get_spark_application_metrics`\{#notebooks-get_spark_application_metrics}

Read per-pod Spark CPU cores or working-set memory bytes for a Spark application (GET /v2/spark/applications/\{applicationId\}/spark-history/metrics).

RESTful API operation: `GET /v2/spark/applications/{applicationId}/spark-history/metrics`

```python
get_spark_application_metrics(application_id: str, start: int, end: int, metric: str, project_id: str | None = None, region_id: str | None = None, step_seconds: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `application_id` | `str` | Yes |  |
| `start` | `int` | Yes |  |
| `end` | `int` | Yes |  |
| `metric` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `step_seconds` | `int \| None` |  | `None` |

### `get_spark_application_metrics_bundle`\{#notebooks-get_spark_application_metrics_bundle}

Read multiple per-pod Spark resource metrics in one request for a Spark application (GET /v2/spark/applications/\{applicationId\}/spark-history/metrics/bundle).

RESTful API operation: `GET /v2/spark/applications/{applicationId}/spark-history/metrics/bundle`

```python
get_spark_application_metrics_bundle(application_id: str, start: int, end: int, project_id: str | None = None, region_id: str | None = None, metrics: list[str] | None = None, step_seconds: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `application_id` | `str` | Yes |  |
| `start` | `int` | Yes |  |
| `end` | `int` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `metrics` | `list[str] \| None` |  | `None` |
| `step_seconds` | `int \| None` |  | `None` |

### `get_spark_application_history_overview`\{#notebooks-get_spark_application_history_overview}

Read Spark application summary, executors, and Spark properties in one request (GET /v2/spark/applications/\{applicationId\}/spark-history/overview).

RESTful API operation: `GET /v2/spark/applications/{applicationId}/spark-history/overview`

```python
get_spark_application_history_overview(application_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `application_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `get_spark_application_stage_summary`\{#notebooks-get_spark_application_stage_summary}

Read task 5-point quantile distribution and executor metrics for a Spark stage attempt (GET /v2/spark/applications/\{applicationId\}/spark-history/stages/\{stageId\}/attempts/\{stageAttempt\}/summary).

RESTful API operation: `GET /v2/spark/applications/{applicationId}/spark-history/stages/{stageId}/attempts/{stageAttempt}/summary`

```python
get_spark_application_stage_summary(application_id: str, stage_id: int, stage_attempt: int, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `application_id` | `str` | Yes |  |
| `stage_id` | `int` | Yes |  |
| `stage_attempt` | `int` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `list_specs`\{#notebooks-list_specs}

List active compute specs available for Notebooks (or paid-only Job specs when ``job_only=True``).

```python
list_specs(job_only: bool = False, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, timeout: float | tuple[float, float] | None = None) -> list[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `job_only` | `bool` |  | `False` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `set_spec`\{#notebooks-set_spec}

Bind or switch a Notebook's compute spec (pass ``None`` to reset to the free default tier).

```python
set_spec(notebook_id: str, compute_spec_id: str | None = None, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, timeout: float | tuple[float, float] | None = None) -> dict[str, Any]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `compute_spec_id` | `str \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `get_draft_dependencies`\{#notebooks-get_draft_dependencies}

Return the Notebook's declared Python dependencies and their locked versions.

```python
get_draft_dependencies(notebook_id: str) -> dict[str, Any]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |

### `clone`\{#notebooks-clone}

Clone an existing Notebook's cells, compute spec, and default environment into a new Notebook.

```python
clone(notebook_id: str, name: str, folder_id: str | None = None, to_root: bool = False, version_id: str | None = None, request_id: str | None = None, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, timeout: float | tuple[float, float] | None = None) -> dict[str, Any]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `name` | `str` | Yes |  |
| `folder_id` | `str \| None` |  | `None` |
| `to_root` | `bool` |  | `False` |
| `version_id` | `str \| None` |  | `None` |
| `request_id` | `str \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `add_cell`\{#notebooks-add_cell}

Insert a single cell into a Notebook via PATCH and return the created cellId (1-based position).

```python
add_cell(notebook_id: str, code: str, cell_type: str | int = 'code', name: str | None = None, position: int | None = None, expected_edit_seq: int | None = None, request_id: str | None = None, cell_id: str | None = None, project_id: str | None = None, region_id: str | None = None, extra_headers: Mapping[str, str] | None = None, timeout: float | tuple[float, float] | None = None) -> str
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `code` | `str` | Yes |  |
| `cell_type` | `str \| int` |  | `'code'` |
| `name` | `str \| None` |  | `None` |
| `position` | `int \| None` |  | `None` |
| `expected_edit_seq` | `int \| None` |  | `None` |
| `request_id` | `str \| None` |  | `None` |
| `cell_id` | `str \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `update_cell`\{#notebooks-update_cell}

Update an existing cell's source (and optionally cellType or name) via PATCH.

```python
update_cell(notebook_id: str, cell_id: str, code: str, cell_type: str | int | None = None, name: str | None = None, expected_content_version: int | None = None, expected_edit_seq: int | None = None, request_id: str | None = None, project_id: str | None = None, region_id: str | None = None, extra_headers: Mapping[str, str] | None = None, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `cell_id` | `str` | Yes |  |
| `code` | `str` | Yes |  |
| `cell_type` | `str \| int \| None` |  | `None` |
| `name` | `str \| None` |  | `None` |
| `expected_content_version` | `int \| None` |  | `None` |
| `expected_edit_seq` | `int \| None` |  | `None` |
| `request_id` | `str \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `delete_cell`\{#notebooks-delete_cell}

Delete a single cell from a Notebook via PATCH.

```python
delete_cell(notebook_id: str, cell_id: str, expected_content_version: int | None = None, expected_edit_seq: int | None = None, request_id: str | None = None, project_id: str | None = None, region_id: str | None = None, extra_headers: Mapping[str, str] | None = None, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `cell_id` | `str` | Yes |  |
| `expected_content_version` | `int \| None` |  | `None` |
| `expected_edit_seq` | `int \| None` |  | `None` |
| `request_id` | `str \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `move_cell`\{#notebooks-move_cell}

Move an existing cell to a 1-based position within a Notebook via PATCH.

```python
move_cell(notebook_id: str, cell_id: str, position: int, expected_edit_seq: int | None = None, request_id: str | None = None, project_id: str | None = None, region_id: str | None = None, extra_headers: Mapping[str, str] | None = None, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `cell_id` | `str` | Yes |  |
| `position` | `int` | Yes |  |
| `expected_edit_seq` | `int \| None` |  | `None` |
| `request_id` | `str \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `save_version`\{#notebooks-save_version}

Save the current Notebook draft as an immutable HISTORY version.

```python
save_version(notebook_id: str, description: str | None = None, expected_edit_seq: int | None = None, request_id: str | None = None, project_id: str | None = None, region_id: str | None = None, extra_headers: Mapping[str, str] | None = None, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `description` | `str \| None` |  | `None` |
| `expected_edit_seq` | `int \| None` |  | `None` |
| `request_id` | `str \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `restore_version`\{#notebooks-restore_version}

Restore the current Notebook draft from a saved immutable HISTORY version.

```python
restore_version(notebook_id: str, version_id: str, expected_edit_seq: int | None = None, request_id: str | None = None, project_id: str | None = None, region_id: str | None = None, extra_headers: Mapping[str, str] | None = None, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `version_id` | `str` | Yes |  |
| `expected_edit_seq` | `int \| None` |  | `None` |
| `request_id` | `str \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `run_cells`\{#notebooks-run_cells}

Submit a Notebook execution with optional runtime params and optionally poll to completion.

```python
run_cells(notebook_id: str, cell_ids: Sequence[str] | None = None, params: Mapping[str, str] | None = None, expected_edit_seq: int | None = None, request_id: str | None = None, poll_interval: float = 1, timeout: float | None = 300, wait: bool = True, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, request_timeout: float | tuple[float, float] | None = None) -> dict[str, Any]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `cell_ids` | `Sequence[str] \| None` |  | `None` |
| `params` | `Mapping[str, str] \| None` |  | `None` |
| `expected_edit_seq` | `int \| None` |  | `None` |
| `request_id` | `str \| None` |  | `None` |
| `wait` | `bool` |  | `True` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `request_timeout` | `float \| tuple[float, float] \| None` |  | `None` |

### `get_cell_output`\{#notebooks-get_cell_output}

Read the full structured output manifest of one cell execution.

RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/cells/{cellId}/output`

```python
get_cell_output(notebook_id: str, execution_id: str, cell_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `execution_id` | `str` | Yes |  |
| `cell_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `get_cell_artifact`\{#notebooks-get_cell_artifact}

Download a binary output artifact (such as a rendered PNG plot) for a cell execution.

RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/cells/{cellId}/artifacts/{artifactId}`

```python
get_cell_artifact(notebook_id: str, execution_id: str, cell_id: str, artifact_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, timeout: float | tuple[float, float] | None = None) -> bytes
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `execution_id` | `str` | Yes |  |
| `cell_id` | `str` | Yes |  |
| `artifact_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `stream_execution`\{#notebooks-stream_execution}

Stream live execution state and cell output deltas over SSE.

RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/stream`

```python
stream_execution(notebook_id: str, execution_id: str, after_seq: int | None = None, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, timeout: float | tuple[float, float] | None = (10, 310)) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `notebook_id` | `str` | Yes |  |
| `execution_id` | `str` | Yes |  |
| `after_seq` | `int \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
