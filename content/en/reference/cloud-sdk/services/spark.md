---
title: "spark | Cloud"
slug: /cloud-sdk/services/spark
sidebar_label: "spark"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Data-plane client for on-demand Spark Connect sessions via Compute Gateway. | Cloud"
sidebar_position: 24
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# spark

Data-plane client for on-demand Spark Connect sessions via Compute Gateway.

## Client\{#client}
- Client: `SparkDataClient` — `client.spark`
- Data plane

Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter tables.

## Methods\{#methods}

### `spark` — `SparkDataClient`\{#section-spark}

#### `channel_builder`\{#spark-channel_builder}

Build a Spark Connect ChannelBuilder wired to CoreClient dynamic credentials.

```python
channel_builder(target: str | None = None, insecure: bool | None = None, channel_options: Sequence[tuple[str, Any]] | None = None, root_certificates: bytes | None = None, user_id: str | None = None, session_id: str | None = None, params: Mapping[str, str] | None = None) -> _ChannelBuilderBase
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `target` | `str \| None` |  | `None` |
| `insecure` | `bool \| None` |  | `None` |
| `channel_options` | `Sequence[tuple[str, Any]] \| None` |  | `None` |
| `root_certificates` | `bytes \| None` |  | `None` |
| `user_id` | `str \| None` |  | `None` |
| `session_id` | `str \| None` |  | `None` |
| `params` | `Mapping[str, str] \| None` |  | `None` |

#### `prepare`\{#spark-prepare}

Call ComputeProxy/Prepare(ENGINE_SPARK) and poll until READY or failure.

```python
prepare(driver_cu: int | None = None, executor_cu: int | None = None, executor_count: int | None = None, client_engine_version: str | None = None, timeout: float = 900, poll_interval: float = 3, rpc_timeout: float = 30, max_transient_unavailable: int = 3, on_stage: Callable[[PrepareStatus], None] | None = None, target: str | None = None, insecure: bool | None = None, channel_options: Sequence[tuple[str, Any]] | None = None, root_certificates: bytes | None = None) -> PrepareStatus
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `driver_cu` | `int \| None` |  | `None` |
| `executor_cu` | `int \| None` |  | `None` |
| `executor_count` | `int \| None` |  | `None` |
| `client_engine_version` | `str \| None` |  | `None` |
| `rpc_timeout` | `float` |  | `30` |
| `max_transient_unavailable` | `int` |  | `3` |
| `on_stage` | `Callable[[PrepareStatus], None] \| None` |  | `None` |
| `target` | `str \| None` |  | `None` |
| `insecure` | `bool \| None` |  | `None` |
| `channel_options` | `Sequence[tuple[str, Any]] \| None` |  | `None` |
| `root_certificates` | `bytes \| None` |  | `None` |

#### `connect`\{#spark-connect}

Prepare the cluster via ComputeProxy/Prepare and return a connected SparkSession.

```python
connect(driver_cu: int | None = None, executor_cu: int | None = None, executor_count: int | None = None, timeout: float = 900, poll_interval: float = 3, rpc_timeout: float = 30, max_transient_unavailable: int = 3, on_stage: Callable[[PrepareStatus], None] | None = None, collect_row_limit: int | None = 100000, enable_row_cap: bool = True, enable_progress: bool = True, enable_cell_tags: bool = True, session_tags: Sequence[str] = (), max_retries: int | None = None, force_rebuild: bool = False, target: str | None = None, insecure: bool | None = None, channel_options: Sequence[tuple[str, Any]] | None = None, root_certificates: bytes | None = None, user_id: str | None = None, session_id: str | None = None, params: Mapping[str, str] | None = None, frame_output: Callable[[Any], dict[str, Any]] | None = None) -> SparkSession
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `driver_cu` | `int \| None` |  | `None` |
| `executor_cu` | `int \| None` |  | `None` |
| `executor_count` | `int \| None` |  | `None` |
| `rpc_timeout` | `float` |  | `30` |
| `max_transient_unavailable` | `int` |  | `3` |
| `on_stage` | `Callable[[PrepareStatus], None] \| None` |  | `None` |
| `collect_row_limit` | `int \| None` |  | `100000` |
| `enable_row_cap` | `bool` |  | `True` |
| `enable_progress` | `bool` |  | `True` |
| `enable_cell_tags` | `bool` |  | `True` |
| `session_tags` | `Sequence[str]` |  | `()` |
| `max_retries` | `int \| None` |  | `None` |
| `force_rebuild` | `bool` |  | `False` |
| `target` | `str \| None` |  | `None` |
| `insecure` | `bool \| None` |  | `None` |
| `channel_options` | `Sequence[tuple[str, Any]] \| None` |  | `None` |
| `root_certificates` | `bytes \| None` |  | `None` |
| `user_id` | `str \| None` |  | `None` |
| `session_id` | `str \| None` |  | `None` |
| `params` | `Mapping[str, str] \| None` |  | `None` |
| `frame_output` | `Callable[[Any], dict[str, Any]] \| None` |  | `None` |

#### `cluster`\{#spark-cluster}

Context manager that connects a SparkSession and calls stop() on exit.

```python
cluster(driver_cu: int | None = None, executor_cu: int | None = None, executor_count: int | None = None, timeout: float = 900, poll_interval: float = 3, rpc_timeout: float = 30, max_transient_unavailable: int = 3, on_stage: Callable[[PrepareStatus], None] | None = None, collect_row_limit: int | None = 100000, enable_row_cap: bool = True, enable_progress: bool = True, enable_cell_tags: bool = True, session_tags: Sequence[str] = (), max_retries: int | None = None, force_rebuild: bool = False, target: str | None = None, insecure: bool | None = None, channel_options: Sequence[tuple[str, Any]] | None = None, root_certificates: bytes | None = None, user_id: str | None = None, session_id: str | None = None, params: Mapping[str, str] | None = None, frame_output: Callable[[Any], dict[str, Any]] | None = None, interrupt: bool = True) -> Iterator[SparkSession]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `driver_cu` | `int \| None` |  | `None` |
| `executor_cu` | `int \| None` |  | `None` |
| `executor_count` | `int \| None` |  | `None` |
| `rpc_timeout` | `float` |  | `30` |
| `max_transient_unavailable` | `int` |  | `3` |
| `on_stage` | `Callable[[PrepareStatus], None] \| None` |  | `None` |
| `collect_row_limit` | `int \| None` |  | `100000` |
| `enable_row_cap` | `bool` |  | `True` |
| `enable_progress` | `bool` |  | `True` |
| `enable_cell_tags` | `bool` |  | `True` |
| `session_tags` | `Sequence[str]` |  | `()` |
| `max_retries` | `int \| None` |  | `None` |
| `force_rebuild` | `bool` |  | `False` |
| `target` | `str \| None` |  | `None` |
| `insecure` | `bool \| None` |  | `None` |
| `channel_options` | `Sequence[tuple[str, Any]] \| None` |  | `None` |
| `root_certificates` | `bytes \| None` |  | `None` |
| `user_id` | `str \| None` |  | `None` |
| `session_id` | `str \| None` |  | `None` |
| `params` | `Mapping[str, str] \| None` |  | `None` |
| `frame_output` | `Callable[[Any], dict[str, Any]] \| None` |  | `None` |
| `interrupt` | `bool` |  | `True` |

#### `close`\{#spark-close}

Close the local SparkSession without stopping the remote companion Spark cluster.

```python
close(interrupt: bool = True) -> None
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `interrupt` | `bool` |  | `True` |

#### `stop`\{#spark-stop}

Close the local SparkSession and stop the remote companion Spark cluster immediately.

```python
stop(interrupt: bool = True, rpc_timeout: float = 30, target: str | None = None, insecure: bool | None = None, channel_options: Sequence[tuple[str, Any]] | None = None, root_certificates: bytes | None = None) -> StopStatus
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `interrupt` | `bool` |  | `True` |
| `rpc_timeout` | `float` |  | `30` |
| `target` | `str \| None` |  | `None` |
| `insecure` | `bool \| None` |  | `None` |
| `channel_options` | `Sequence[tuple[str, Any]] \| None` |  | `None` |
| `root_certificates` | `bytes \| None` |  | `None` |

### `spark.jobs` — `SparkJobsClient`\{#section-spark-jobs}

#### `create_spark_anomaly_detection_job`\{#spark-jobs-create_spark_anomaly_detection_job}

Create Spark Anomaly Detection Job (POST /v2/projects/\{projectId\}/jobs/anomaly-detection).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/projects/{projectId}/jobs/anomaly-detection`

```python
create_spark_anomaly_detection_job(project_id: str, idempotency_key: str | None = None, description: str | None = None, region_id: str | None = None, input: Mapping[str, Any] | None = None, output: Mapping[str, Any] | None = None, resource_size: str | None = None, timeout_seconds: int | None = None, primary_key_field: str | None = None, vector_field: str | None = None, output_with_features: bool | None = None, top_k: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `idempotency_key` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `input` | `Mapping[str, Any] \| None` |  | `None` |
| `output` | `Mapping[str, Any] \| None` |  | `None` |
| `resource_size` | `str \| None` |  | `None` |
| `timeout_seconds` | `int \| None` |  | `None` |
| `primary_key_field` | `str \| None` |  | `None` |
| `vector_field` | `str \| None` |  | `None` |
| `output_with_features` | `bool \| None` |  | `None` |
| `top_k` | `int \| None` |  | `None` |

#### `create_spark_backfill_job`\{#spark-jobs-create_spark_backfill_job}

Create Spark Backfill Job (POST /v2/projects/\{projectId\}/jobs/backfill).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/projects/{projectId}/jobs/backfill`

```python
create_spark_backfill_job(project_id: str, idempotency_key: str | None = None, body: Mapping[str, Any] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `idempotency_key` | `str \| None` |  | `None` |
| `body` | `Mapping[str, Any] \| None` |  | `None` |

#### `create_spark_backfill_precheck_job`\{#spark-jobs-create_spark_backfill_precheck_job}

Create Spark Backfill Precheck Job (POST /v2/projects/\{projectId\}/jobs/backfill/precheck).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/projects/{projectId}/jobs/backfill/precheck`

```python
create_spark_backfill_precheck_job(project_id: str, idempotency_key: str | None = None, body: Mapping[str, Any] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `idempotency_key` | `str \| None` |  | `None` |
| `body` | `Mapping[str, Any] \| None` |  | `None` |

#### `create_spark_pk_deduplicate_job`\{#spark-jobs-create_spark_pk_deduplicate_job}

Create Spark PK Deduplicate Job (POST /v2/projects/\{projectId\}/jobs/dedup/pk).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/projects/{projectId}/jobs/dedup/pk`

```python
create_spark_pk_deduplicate_job(project_id: str, idempotency_key: str | None = None, description: str | None = None, region_id: str | None = None, input: Mapping[str, Any] | None = None, output: Mapping[str, Any] | None = None, resource_size: str | None = None, timeout_seconds: int | None = None, primary_key_field: str | None = None, keep_by: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `idempotency_key` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `input` | `Mapping[str, Any] \| None` |  | `None` |
| `output` | `Mapping[str, Any] \| None` |  | `None` |
| `resource_size` | `str \| None` |  | `None` |
| `timeout_seconds` | `int \| None` |  | `None` |
| `primary_key_field` | `str \| None` |  | `None` |
| `keep_by` | `str \| None` |  | `None` |

#### `create_spark_vector_deduplicate_job`\{#spark-jobs-create_spark_vector_deduplicate_job}

Create Spark Vector Deduplicate Job (POST /v2/projects/\{projectId\}/jobs/dedup/vector).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/projects/{projectId}/jobs/dedup/vector`

```python
create_spark_vector_deduplicate_job(project_id: str, idempotency_key: str | None = None, description: str | None = None, region_id: str | None = None, input: Mapping[str, Any] | None = None, output: Mapping[str, Any] | None = None, resource_size: str | None = None, timeout_seconds: int | None = None, primary_key_field: str | None = None, vector_field: str | None = None, keep_by: str | None = None, metric: str | None = None, similarity_threshold: float | None = None, output_mode: str | None = None, target_dedup_rate: float | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `idempotency_key` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `input` | `Mapping[str, Any] \| None` |  | `None` |
| `output` | `Mapping[str, Any] \| None` |  | `None` |
| `resource_size` | `str \| None` |  | `None` |
| `timeout_seconds` | `int \| None` |  | `None` |
| `primary_key_field` | `str \| None` |  | `None` |
| `vector_field` | `str \| None` |  | `None` |
| `keep_by` | `str \| None` |  | `None` |
| `metric` | `str \| None` |  | `None` |
| `similarity_threshold` | `float \| None` |  | `None` |
| `output_mode` | `str \| None` |  | `None` |
| `target_dedup_rate` | `float \| None` |  | `None` |

#### `create_exact_search_job`\{#spark-jobs-create_exact_search_job}

Create Exact Search Job (POST /v2/projects/\{projectId\}/jobs/exactSearch).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/projects/{projectId}/jobs/exactSearch`

```python
create_exact_search_job(project_id: str, region_id: str, input: Mapping[str, Any], output: Mapping[str, Any], query: Mapping[str, Any], idempotency_key: str | None = None, description: str | None = None, resource_size: str | None = None, timeout_seconds: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `region_id` | `str` | Yes |  |
| `input` | `Mapping[str, Any]` | Yes |  |
| `output` | `Mapping[str, Any]` | Yes |  |
| `query` | `Mapping[str, Any]` | Yes |  |
| `idempotency_key` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |
| `resource_size` | `str \| None` |  | `None` |
| `timeout_seconds` | `int \| None` |  | `None` |

#### `create_spark_jar_job`\{#spark-jobs-create_spark_jar_job}

Create Spark JAR Job (POST /v2/projects/\{projectId\}/jobs/jar).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/projects/{projectId}/jobs/jar`

```python
create_spark_jar_job(project_id: str, idempotency_key: str | None = None, description: str | None = None, region_id: str | None = None, input: Mapping[str, Any] | None = None, output: Mapping[str, Any] | None = None, resource_size: str | None = None, timeout_seconds: int | None = None, artifact: Mapping[str, Any] | None = None, main_class: str | None = None, arguments: list[str] | None = None, job_parameters: Mapping[str, Any] | None = None, spark_conf: Mapping[str, Any] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `idempotency_key` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `input` | `Mapping[str, Any] \| None` |  | `None` |
| `output` | `Mapping[str, Any] \| None` |  | `None` |
| `resource_size` | `str \| None` |  | `None` |
| `timeout_seconds` | `int \| None` |  | `None` |
| `artifact` | `Mapping[str, Any] \| None` |  | `None` |
| `main_class` | `str \| None` |  | `None` |
| `arguments` | `list[str] \| None` |  | `None` |
| `job_parameters` | `Mapping[str, Any] \| None` |  | `None` |
| `spark_conf` | `Mapping[str, Any] \| None` |  | `None` |

#### `create_spark_kmeans_job`\{#spark-jobs-create_spark_kmeans_job}

Create Spark KMeans Job (POST /v2/projects/\{projectId\}/jobs/kmeans).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/projects/{projectId}/jobs/kmeans`

```python
create_spark_kmeans_job(project_id: str, metric: str, num_clusters: int, idempotency_key: str | None = None, description: str | None = None, region_id: str | None = None, input: Mapping[str, Any] | None = None, output: Mapping[str, Any] | None = None, resource_size: str | None = None, timeout_seconds: int | None = None, primary_key_field: str | None = None, vector_field: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `metric` | `str` | Yes |  |
| `num_clusters` | `int` | Yes |  |
| `idempotency_key` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `input` | `Mapping[str, Any] \| None` |  | `None` |
| `output` | `Mapping[str, Any] \| None` |  | `None` |
| `resource_size` | `str \| None` |  | `None` |
| `timeout_seconds` | `int \| None` |  | `None` |
| `primary_key_field` | `str \| None` |  | `None` |
| `vector_field` | `str \| None` |  | `None` |

#### `create_spark_py_spark_job`\{#spark-jobs-create_spark_py_spark_job}

Create PySpark Job (POST /v2/projects/\{projectId\}/jobs/pyspark).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/projects/{projectId}/jobs/pyspark`

```python
create_spark_py_spark_job(project_id: str, idempotency_key: str | None = None, description: str | None = None, region_id: str | None = None, input: Mapping[str, Any] | None = None, output: Mapping[str, Any] | None = None, resource_size: str | None = None, timeout_seconds: int | None = None, artifact: Mapping[str, Any] | None = None, arguments: list[str] | None = None, job_parameters: Mapping[str, Any] | None = None, spark_conf: Mapping[str, Any] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `idempotency_key` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `input` | `Mapping[str, Any] \| None` |  | `None` |
| `output` | `Mapping[str, Any] \| None` |  | `None` |
| `resource_size` | `str \| None` |  | `None` |
| `timeout_seconds` | `int \| None` |  | `None` |
| `artifact` | `Mapping[str, Any] \| None` |  | `None` |
| `arguments` | `list[str] \| None` |  | `None` |
| `job_parameters` | `Mapping[str, Any] \| None` |  | `None` |
| `spark_conf` | `Mapping[str, Any] \| None` |  | `None` |

#### `describe_spark_job`\{#spark-jobs-describe_spark_job}

Describe Spark Job (GET /v2/projects/\{projectId\}/jobs/\{jobId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/projects/{projectId}/jobs/{jobId}`

```python
describe_spark_job(project_id: str, job_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `job_id` | `str` | Yes |  |

#### `cancel_spark_job`\{#spark-jobs-cancel_spark_job}

Cancel Spark Job (POST /v2/projects/\{projectId\}/jobs/\{jobId\}/cancel).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/projects/{projectId}/jobs/{jobId}/cancel`

```python
cancel_spark_job(project_id: str, job_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `job_id` | `str` | Yes |  |

#### `get_spark_job_logs`\{#spark-jobs-get_spark_job_logs}

Get Spark Job Logs (GET /v2/projects/\{projectId\}/jobs/\{jobId\}/logs).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/projects/{projectId}/jobs/{jobId}/logs`

```python
get_spark_job_logs(project_id: str, job_id: str, start: int | None = None, end: int | None = None, keyword: str | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `job_id` | `str` | Yes |  |
| `start` | `int \| None` |  | `None` |
| `end` | `int \| None` |  | `None` |
| `keyword` | `str \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

#### `submit_pyspark`\{#spark-jobs-submit_pyspark}

Submit a PySpark batch job from a ``volume://<volume>/<path>.py`` URI or artifact mapping.

```python
submit_pyspark(artifact: str | Mapping[str, Any], project_id: str | None = None, region_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `artifact` | `str \| Mapping[str, Any]` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

#### `submit_jar`\{#spark-jobs-submit_jar}

Submit a Spark JAR batch job from a ``volume://<volume>/<path>.jar`` URI or artifact mapping.

```python
submit_jar(artifact: str | Mapping[str, Any], main_class: str, project_id: str | None = None, region_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `artifact` | `str \| Mapping[str, Any]` | Yes |  |
| `main_class` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

#### `submit_dedup_pk`\{#spark-jobs-submit_dedup_pk}

Submit a managed Spark primary-key deduplication job.

```python
submit_dedup_pk(project_id: str | None = None, region_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

#### `submit_dedup_vector`\{#spark-jobs-submit_dedup_vector}

Submit a managed Spark vector deduplication job.

```python
submit_dedup_vector(project_id: str | None = None, region_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

#### `submit_kmeans`\{#spark-jobs-submit_kmeans}

Submit a managed Spark K-Means clustering job.

```python
submit_kmeans(metric: str, num_clusters: int, project_id: str | None = None, region_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `metric` | `str` | Yes |  |
| `num_clusters` | `int` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

#### `submit_anomaly_detection`\{#spark-jobs-submit_anomaly_detection}

Submit a managed Spark anomaly-detection job.

```python
submit_anomaly_detection(project_id: str | None = None, region_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

#### `submit_backfill`\{#spark-jobs-submit_backfill}

Submit a managed Spark backfill job.

```python
submit_backfill(project_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |

#### `submit_backfill_precheck`\{#spark-jobs-submit_backfill_precheck}

Submit a Spark backfill precheck job.

```python
submit_backfill_precheck(project_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |

#### `submit_exact_search`\{#spark-jobs-submit_exact_search}

Submit a managed Spark brute-force exact-search job.

```python
submit_exact_search(project_id: str | None = None, region_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

#### `list`\{#spark-jobs-list}

List Spark batch jobs in a region (`GET /v2/jobs?type=SPARK`).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/jobs`

```python
list(region_id: str | None = None, page_token: str | None = None, page_size: int | None = None, status: str | None = None, created_after: str | None = None, created_before: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `region_id` | `str \| None` |  | `None` |
| `page_token` | `str \| None` |  | `None` |
| `page_size` | `int \| None` |  | `None` |
| `status` | `str \| None` |  | `None` |
| `created_after` | `str \| None` |  | `None` |
| `created_before` | `str \| None` |  | `None` |

#### `iter`\{#spark-jobs-iter}

Iterate all Spark batch jobs across pages.

```python
iter(region_id: str | None = None, page_token: str | None = None, page_size: int | None = None, status: str | None = None, created_after: str | None = None, created_before: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `region_id` | `str \| None` |  | `None` |
| `page_token` | `str \| None` |  | `None` |
| `page_size` | `int \| None` |  | `None` |
| `status` | `str \| None` |  | `None` |
| `created_after` | `str \| None` |  | `None` |
| `created_before` | `str \| None` |  | `None` |

#### `get`\{#spark-jobs-get}

Describe a Spark batch job by ID.

```python
get(job_id: str, project_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `job_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |

#### `cancel`\{#spark-jobs-cancel}

Cancel a running Spark batch job by ID.

```python
cancel(job_id: str, project_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `job_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |

#### `logs`\{#spark-jobs-logs}

Read bounded driver/executor logs for a Spark batch job.

```python
logs(job_id: str, project_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `job_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
