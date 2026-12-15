---
title: "VectorDB 审计日志参考 | Cloud"
slug: /audit-logs-ref
sidebar_label: "VectorDB 审计日志参考"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "要确认谁执行了一次数据库操作，先查看 `user` 和 `action`。要确认操作是否成功，再用 `traceid` 找到对应的响应记录，查看其中的 `status` 和 `result`。有关转发设置，请参阅VectorDB 审计日志。 | Cloud"
type: origin
token: zh-audit-logs-ref
sidebar_position: 95
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/audit-logs-ref/source.md"
displayed_sidebar: default

---

# VectorDB 审计日志参考

要确认谁执行了一次数据库操作，先查看 `user` 和 `action`。要确认操作是否成功，再用 `trace_id` 找到对应的响应记录，查看其中的 `status` 和 `result`。有关转发设置，请参阅[VectorDB 审计日志](./audit-logs)。

## 日志格式\{#log-formats}

以下示例采用 JSON Lines 格式，每行是一个独立的 JSON 对象。同一次操作可以产生多条记录。解析时逐行读取，并保留请求和响应两个阶段的记录。

## 日志字段\{#log-fields}

字段因操作、调用接口和记录阶段而异。下表使用原始 JSON 中的字段路径，例如 `params.execution_time` 指 `params` 对象中的 `execution_time`。

### 通用字段\{#common-fields}

| 字段 | JSON 类型 | 含义 |
| --- | --- | --- |
| `action` | string | 操作名称，例如 `ShowCollections`（列出 Collection）或 `Query`（查询数据）。 |
| `user` | string | 发起操作的数据库用户名或 API Key 标识。 |
| `cluster_id` | string | 执行操作的集群 ID。 |
| `database` | string | 操作涉及的 Database 名称。 |
| `interface` | string | 请求使用的接口，例如 `Restful` 或 `Grpc`。 |
| `log_type` | string | 日志类别。VectorDB 审计日志的值为 `AUDIT`。 |
| `timestamp` | integer | 这条记录的 Unix 时间戳，单位为毫秒。 |
| `trace_id` | string | 关联同一次请求各条记录的追踪标识。 |
| `params` | object | 与操作有关的详细信息。根据操作和记录阶段，可能包含 `collection`（Collection 名称）、`expr`（过滤表达式）或 `input_params`（输入参数）等字段。 |

### 操作结果与执行耗时\{#result-and-execution-time-fields}

| 字段 | JSON 类型 | 含义 |
| --- | --- | --- |
| `result` | integer | 数据库操作的结果码，与 HTTP 状态码含义不同。`0` 表示成功，失败的响应可能包含非零结果码。 |
| `status` | string | 审计日志记录的操作结果，例如 `Success` 或 `Failed`。请求阶段可能省略此字段。 |
| `params.execution_time` | string | 执行耗时，数值带有单位，例如 `3.568487ms` 或 `384.774µs`。比较耗时前先换算成同一单位。 |

如果一条记录缺少 `result` 或 `status`，请先找到同一次请求的响应记录。排查报错时，还应核对调用方收到的 API 响应。例如，一次使用不完整过滤表达式的 `Query` 在审计日志中记录为 `status: Failed`、`result: 1100`。

### 连接与 SDK 字段\{#connection-and-sdk-fields}

使用 gRPC 时，日志还可能包含以下连接信息。下方 REST 请求和响应示例均省略了这些字段。

| 字段 | JSON 类型 | 含义 |
| --- | --- | --- |
| `connection_uid` | integer | 客户端连接的标识。 |
| `params.sdk` | string | 该连接使用的 SDK 语言，例如 `Java`。 |
| `params.sdk_version` | string | 该连接使用的 SDK 版本。 |

### 请求与响应记录\{#request-and-response-records}

下面是一条 `ShowCollections` 请求记录。它显示了谁在哪个集群上列出 Collection，此时还没有操作结果。

```json
{
  "action": "ShowCollections",
  "cluster_id": "<cluster-id>",
  "database": "default",
  "interface": "Restful",
  "log_type": "AUDIT",
  "timestamp": 1793876926440,
  "trace_id": "<same-trace-id>",
  "user": "<database-user>"
}
```

查找具有相同 `trace_id` 的响应记录，分别保留两条记录。只按 `trace_id` 去重会丢失其中一个阶段。下节给出了这次请求的完整响应记录。

## 示例\{#examples}

### JSON 示例\{#json-example}

这条响应记录与上面的请求具有相同的 `trace_id`。其中 `status` 为 `Success`，`result` 为 `0`，执行耗时为 `3.568487ms`。两条示例中的身份标识均已替换，并添加了换行和缩进以便阅读。

```json
{
  "action": "ShowCollections",
  "cluster_id": "<cluster-id>",
  "database": "default",
  "interface": "Restful",
  "log_type": "AUDIT",
  "timestamp": 1793876926443,
  "trace_id": "<same-trace-id>",
  "user": "<database-user>",
  "params": {
    "execution_time": "3.568487ms"
  },
  "result": 0,
  "status": "Success"
}
```
