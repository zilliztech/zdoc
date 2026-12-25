---
title: "upload() | Cloud"
slug: /cloud-sdk/services/volumes/upload
sidebar_label: "upload()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "将本地文件或目录上传到托管卷，支持分片传输和重试。 | Cloud"
sidebar_position: 494
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# upload()

将本地文件或目录上传到托管卷，支持分片传输和重试。

省略 ``exact_path`` 时，上传行为遵循 ``zilliz volume cp`` 和 ``s3 cp`` 的尾斜杠约定。如果将单个文件上传到非空且不以 ``/`` 结尾的目标（例如 ``"volume://vol/dir/file.parquet"`` 或 ``remote_path="dir/file.parquet"``），该文件会被直接写入该确切对象键。相反，空目标、以 ``/`` 结尾的目标（``"dir/"``）或目录源会将 ``remote_path`` 视为目录前缀。设置 ``exact_path=True`` 或 ``exact_path=False`` 可覆盖推断出的行为。

## 请求语法\{#request-syntax}

```python
upload(
    volume_name: str,
    source: str | os.PathLike[str],
    remote_path: str = '',
    exact_path: bool | None = None,
    concurrency: int = 5,
    part_size: int = 0,
    policy: str = 'skip-if-same-size',
    max_retries: int = 5,
    retry_interval: float = 5,
    on_bytes: Callable[[int], None] | None = None,
    options: UploadOptions | None = None,
    storage_endpoint_override: str | None = None,
    timeout: float | tuple[float, float] | None = None,
) -> dict[str, Any]
```

**参数:**

- **volume_name** (*str*) -

    **[REQUIRED]**

    接收上传内容的目标卷名称。
- **source** (*str | os.PathLike[str]*) -

    **[REQUIRED]**

    要上传的本地文件或目录的路径。
- **remote_path** (*str*) -

    本地文件或目录上传到目标卷中的路径。
- **exact_path** (*bool | None*) -

    设置后，为上传选择精确对象键语义（`True`）或目录前缀语义（`False`）。
- **concurrency** (*int*) -

    并发处理的上传分片的最大数量。
- **part_size** (*int*) -

    每个多部分上传分片的大小（字节）；值为 0 时使用默认值。
- **policy** (*str*) -

    上传的冲突处理策略，例如 `skip-if-same-size` 或 `overwrite`。
- **max_retries** (*int*) -

    限制上传操作的重试次数。
- **retry_interval** (*float*) -

    每次重试失败的上传尝试前的延迟（秒）。
- **on_bytes** (*Callable[[int], None] | None*) -

    可选回调，调用时传入已上传的字节数，用于报告进度。
- **options** (*UploadOptions | None*) -

    可选的 `UploadOptions` 配置包；提供后将优先于各个上传调优参数。
- **storage_endpoint_override** (*str | None*) -

    可选的存储端点，用于覆盖此次上传的默认端点。

**传输层参数:**

传输关键字参数未在上方参数列表中列出；方法签名显示了该方法接受哪些参数。

- **extra_query** (*Mapping[str, Any] | None*) -

    合并到请求查询中的额外查询字符串参数。对于区域平面操作，与客户端的 `project_id` 或 `region_id` 冲突的值会引发 `ContextMismatchError`。
- **extra_body** (*Mapping[str, Any] | None*) -

    在发送请求体的操作中，合并到请求体中的额外 JSON 体字段。
- **extra_headers** (*Mapping[str, str] | None*) -

    合并到请求头中的额外 HTTP 头。
- **return_raw** (*bool*) -

    返回完整响应信封（`code` 和 `data`），而不是解包后的 `data` 负载。`iter_*` 辅助方法不接受此参数。
- **timeout** (*float | tuple[float, float] | None*) -

    请求超时时间（秒）（`(connect, read)` 元组或单个值）；在连接辅助方法上，它会传递给底层客户端。`None` 使用客户端默认值（HTTP 为 `(10.0, 60.0)`；SSE 请求默认为 `(10.0, 310.0)`）。在同样接受 `poll_interval` 的轮询辅助方法上，`timeout` 限制总等待时间，而 `request_timeout` 限制每个 HTTP 请求。
- **max_pages** (*int*) -

    `iter_*` 辅助方法遍历的最大页数。
- **poll_interval** (*float*) -

    在等待终止状态的辅助方法上，状态轮询之间的延迟秒数。
- **stream** (*bool*) -

    在流式方法上请求流式响应。

HTTP `GET` 请求在超时、连接错误以及 HTTP `500`/`502`/`503`/`504` 时最多重试 3 次，采用指数退避（`0.5s`、`1.0s`）；其他方法不会自动重试。

**返回类型:**

*dict[str, Any]*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.volumes.upload(
        "incoming",
        "./local_datasets",
        remote_path="datasets/v1",
        policy="skip-if-same-size",
        concurrency=5,
    )
```
