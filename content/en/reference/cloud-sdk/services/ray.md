---
title: "ray | Cloud"
slug: /cloud-sdk/services/ray
sidebar_label: "ray"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Data-plane client for on-demand Ray clusters via Compute Gateway. | Cloud"
sidebar_position: 23
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# ray

Data-plane client for on-demand Ray clusters via Compute Gateway.

## Client\{#client}
- Client: `RayDataClient` — `client.ray`
- Data plane

Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter tables.

## Methods\{#methods}

### `runtime_info`\{#ray-runtime_info}

Read the active Ray cluster Python and Ray runtime versions in this region (`GET /v2/environments/ray-runtime`).

```python
runtime_info(project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `prepare`\{#ray-prepare}

Call ComputeProxy/Prepare(ENGINE_RAY) with version pre-flight checks and poll until READY.

```python
prepare(head_cu: int | None = None, worker_cu: int | None = None, worker_count: int | None = None, client_python_version: str | None = None, client_engine_version: str | None = None, timeout: float = 900, poll_interval: float = 3, rpc_timeout: float = 30, max_transient_unavailable: int = 3, on_stage: Callable[[PrepareStatus], None] | None = None, target: str | None = None, insecure: bool | None = None, channel_options: Sequence[tuple[str, Any]] | None = None, root_certificates: bytes | None = None) -> PrepareStatus
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `head_cu` | `int \| None` |  | `None` |
| `worker_cu` | `int \| None` |  | `None` |
| `worker_count` | `int \| None` |  | `None` |
| `client_python_version` | `str \| None` |  | `None` |
| `client_engine_version` | `str \| None` |  | `None` |
| `rpc_timeout` | `float` |  | `30` |
| `max_transient_unavailable` | `int` |  | `3` |
| `on_stage` | `Callable[[PrepareStatus], None] \| None` |  | `None` |
| `target` | `str \| None` |  | `None` |
| `insecure` | `bool \| None` |  | `None` |
| `channel_options` | `Sequence[tuple[str, Any]] \| None` |  | `None` |
| `root_certificates` | `bytes \| None` |  | `None` |

### `connect`\{#ray-connect}

Prepare the Ray cluster via ComputeProxy/Prepare (with 50ms version pre-flight) and connect via ray.init().

```python
connect(head_cu: int | None = None, worker_cu: int | None = None, worker_count: int | None = None, timeout: float = 900, poll_interval: float = 3, rpc_timeout: float = 30, max_transient_unavailable: int = 3, on_stage: Callable[[PrepareStatus], None] | None = None, reconnect_grace_period: int | None = None, force_rebuild: bool = False, target: str | None = None, insecure: bool | None = None, channel_options: Sequence[tuple[str, Any]] | None = None, root_certificates: bytes | None = None, _metadata: Sequence[tuple[str, str]] | None = None) -> ClientContext
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `head_cu` | `int \| None` |  | `None` |
| `worker_cu` | `int \| None` |  | `None` |
| `worker_count` | `int \| None` |  | `None` |
| `rpc_timeout` | `float` |  | `30` |
| `max_transient_unavailable` | `int` |  | `3` |
| `on_stage` | `Callable[[PrepareStatus], None] \| None` |  | `None` |
| `reconnect_grace_period` | `int \| None` |  | `None` |
| `force_rebuild` | `bool` |  | `False` |
| `target` | `str \| None` |  | `None` |
| `insecure` | `bool \| None` |  | `None` |
| `channel_options` | `Sequence[tuple[str, Any]] \| None` |  | `None` |
| `root_certificates` | `bytes \| None` |  | `None` |
| `_metadata` | `Sequence[tuple[str, str]] \| None` |  | `None` |

### `cluster`\{#ray-cluster}

Context manager that connects to Ray and calls stop() on exit.

```python
cluster(head_cu: int | None = None, worker_cu: int | None = None, worker_count: int | None = None, timeout: float = 900, poll_interval: float = 3, rpc_timeout: float = 30, max_transient_unavailable: int = 3, on_stage: Callable[[PrepareStatus], None] | None = None, reconnect_grace_period: int | None = None, force_rebuild: bool = False, target: str | None = None, insecure: bool | None = None, channel_options: Sequence[tuple[str, Any]] | None = None, root_certificates: bytes | None = None, _metadata: Sequence[tuple[str, str]] | None = None) -> Iterator[ClientContext]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `head_cu` | `int \| None` |  | `None` |
| `worker_cu` | `int \| None` |  | `None` |
| `worker_count` | `int \| None` |  | `None` |
| `rpc_timeout` | `float` |  | `30` |
| `max_transient_unavailable` | `int` |  | `3` |
| `on_stage` | `Callable[[PrepareStatus], None] \| None` |  | `None` |
| `reconnect_grace_period` | `int \| None` |  | `None` |
| `force_rebuild` | `bool` |  | `False` |
| `target` | `str \| None` |  | `None` |
| `insecure` | `bool \| None` |  | `None` |
| `channel_options` | `Sequence[tuple[str, Any]] \| None` |  | `None` |
| `root_certificates` | `bytes \| None` |  | `None` |
| `_metadata` | `Sequence[tuple[str, str]] \| None` |  | `None` |

### `run`\{#ray-run}

Execute a Python function as a cluster-side Ray driver task (default num_cpus=0 on Ray head).

```python
run(fn: Callable[..., _R], num_cpus: float = 0) -> _R
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `fn` | `Callable[..., _R]` | Yes |  |
| `num_cpus` | `float` |  | `0` |

### `close`\{#ray-close}

Shut down the local Ray Client session without stopping the remote companion Ray cluster.

```python
close() -> None
```

### `stop`\{#ray-stop}

Close the local Ray Client session and stop the remote companion Ray cluster immediately.

```python
stop(rpc_timeout: float = 30, target: str | None = None, insecure: bool | None = None, channel_options: Sequence[tuple[str, Any]] | None = None, root_certificates: bytes | None = None) -> StopStatus
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `rpc_timeout` | `float` |  | `30` |
| `target` | `str \| None` |  | `None` |
| `insecure` | `bool \| None` |  | `None` |
| `channel_options` | `Sequence[tuple[str, Any]] \| None` |  | `None` |
| `root_certificates` | `bytes \| None` |  | `None` |
