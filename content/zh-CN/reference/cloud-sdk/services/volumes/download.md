---
title: "download() | Cloud"
slug: /cloud-sdk/services/volumes/download
sidebar_label: "download()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "将单个文件或目录前缀从 Volume 递归下载到本地磁盘。 | Cloud"
sidebar_position: 483
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# download()

将单个文件或目录前缀从 Volume 递归下载到本地磁盘。

支持两种调用形式：``download(volume_name, remote_path, dest)`` 和 ``download("volume://<volume_name>/<path>", dest)``。

## 请求语法\{#request-syntax}

```python
download(
    volume_name: str,
    remote_path: str | os.PathLike[str],
    dest: str | os.PathLike[str] | None = None,
    recursive: bool = False,
    overwrite: bool = True,
    chunk_size: int = 65536,
    expire_seconds: int | None = None,
    timeout: float | tuple[float, float] | None = None,
) -> Path | list[Path]
```

**参数:**

- **volume_name** (*str*) -

    **[REQUIRED]**

    要从中下载的卷名称。
- **remote_path** (*str | os.PathLike[str]*) -

    **[REQUIRED]**

    卷内要获取的远程路径。
- **dest** (*str | os.PathLike[str] | None*) -

    存放下载内容的本地路径。
- **recursive** (*bool*) -

    下载时是否包含子目录。
- **overwrite** (*bool*) -

    下载过程中是否替换已存在的本地文件。
- **chunk_size** (*int*) -

    下载时每个分块的字节大小。
- **expire_seconds** (*int | None*) -

    预签名 URL 的有效期（秒）；有效值范围为 1 到 43200。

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

*Path | list[Path]*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.volumes.download(
        "incoming",
        "samples/records.parquet",
        "./records.parquet",
        overwrite=True,
    )
```
