---
title: "server_version() | Rust"
slug: /rust/rust/Management-server_version
sidebar_label: "server_version()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Returns the connected Milvus server version and optional build details. | Rust"
type: origin
token: shared-Management-server_version
displayed_sidebar: rustSidebar

---

# server_version()

Returns the connected Milvus server version and optional build details.

```rust
pub async fn server_version(&self, request: GetServerVersionRequest) -> Result<GetServerVersionResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = GetServerVersionRequest::builder()
    .build()?;
```

**REQUEST FIELDS:**

- `detail: bool`

    Whether the response includes build details such as the git commit, Go version, and deploy mode. When `false`, only the version string is returned.

**RETURN TYPE:**

*Result\<GetServerVersionResponse\>*

**RETURNS:**

A **GetServerVersionResponse** containing the server version and optional build details. Returns an `Error` if the operation fails.

```rust
GetServerVersionResponse
    version() // -> &str
    build_time() // -> Option<&str>
    git_commit() // -> Option<&str>
    go_version() // -> Option<&str>
    deploy_mode() // -> Option<&str>
```

**METHODS:**

<NextChannel action="exclude">

- `version()` (*&str*) -

    The server version string.

- `build_time()` (*Option&lt;&str&gt;*) -

    The server build time, when reported.

- `git_commit()` (*Option&lt;&str&gt;*) -

    The git commit of the server build, when reported.

- `go_version()` (*Option&lt;&str&gt;*) -

    The Go version used to build the server, when reported.

- `deploy_mode()` (*Option&lt;&str&gt;*) -

    The server deploy mode, when reported.

</NextChannel>

<NextChannel action="include">

- `version()` (*&str*)

    The server version string.

- `build_time()` (*Option&lt;&str&gt;*)

    The server build time, when reported.

- `git_commit()` (*Option&lt;&str&gt;*)

    The git commit of the server build, when reported.

- `go_version()` (*Option&lt;&str&gt;*)

    The Go version used to build the server, when reported.

- `deploy_mode()` (*Option&lt;&str&gt;*)

    The server deploy mode, when reported.

</NextChannel>

## Example\{#example}

```rust
let request = GetServerVersionRequest::builder()
    .detail(true)
    .build()?;
let resp = client.server_version(request).await?;
println!("server: {}", resp.version());
```
