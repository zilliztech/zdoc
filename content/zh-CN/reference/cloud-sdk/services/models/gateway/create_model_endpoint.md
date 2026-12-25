---
title: "create_model_endpoint() | Cloud"
slug: /cloud-sdk/services/models/gateway/create_model_endpoint
sidebar_label: "create_model_endpoint()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "使用 `POST /v2/models/endpoints` 在 `OWN_KEY` 或 `OWN_MODEL` 模式下为项目和区域创建模型端点。 | Cloud"
sidebar_position: 405
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_model_endpoint()

使用 `POST /v2/models/endpoints` 在 `OWN_KEY` 或 `OWN_MODEL` 模式下为项目和区域创建模型端点。

## 请求语法\{#request-syntax}

```python
create_model_endpoint(
    project_id: str | None = None,
    region_id: str | None = None,
    model_name: str | None = None,
    mode: str | None = None,
    capability: str | None = None,
    provider: str | None = None,
    upstream_model: str | None = None,
    credential_id: str | None = None,
    endpoint_url: str | None = None,
    vendor_region: str | None = None,
    exposure: str | None = None,
    rpm_limit: int | None = None,
    tpm_limit: int | None = None,
    tags: list[str] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API 操作: `POST /v2/models/endpoints`

**参数:**

- **project_id** (*str | None*) -

    拥有该端点的 Zilliz Cloud 项目标识符。
- **region_id** (*str | None*) -

    新端点的云区域标识符，例如 `aws-us-west-2`。
- **model_name** (*str | None*) -

    分配给该模型端点的名称。
- **mode** (*str | None*) -

    模型端点的创建模式：`OWN_KEY`、`ZILLIZ_PROXY`、`OWN_MODEL` 或 `ZILLIZ_HOSTED`。
- **capability** (*str | None*) -

    模型端点的能力：`EMBEDDING`、`RERANK` 或 `LLM`。
- **provider** (*str | None*) -

    提供该模型服务的提供商标识符。
- **upstream_model** (*str | None*) -

    提供商侧的模型标识符。
- **credential_id** (*str | None*) -

    与该端点关联的模型凭证标识符。
- **endpoint_url** (*str | None*) -

    上游提供商端点的 URL。
- **vendor_region** (*str | None*) -

    提供商侧区域，例如 `us-east-1`。
- **exposure** (*str | None*) -

    为模型端点配置的暴露模式。
- **rpm_limit** (*int | None*) -

    模型端点的请求速率限制，单位为每分钟请求数。
- **tpm_limit** (*int | None*) -

    模型端点的 Token 速率限制，单位为每分钟 Token 数。
- **tags** (*list[str] | None*) -

    要与该模型端点关联的标签。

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

*Any*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.models.gateway.create_model_endpoint(
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        region_id="aws-us-west-2",
        model_name="my-embedding-endpoint",
        mode="OWN_KEY",
        capability="EMBEDDING",
        provider="openai",
        upstream_model="text-embedding-3-small",
        credential_id="cred-xxxxxxxx",
    )
```
