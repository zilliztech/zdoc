---
title: "访问日志参考 | Cloud"
slug: /access-log-reference
sidebar_label: "访问日志参考"
beta: PUBLIC
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "要了解一次请求执行了什么操作、耗时多久、返回了哪些 Entity，可以分别查看 `action`、`params.executiontime` 和 `params.resultpks`。要启用转发或选择输出字段，请参阅配置访问日志。 | Cloud"
type: origin
token: zh-access-log-reference
sidebar_position: 101
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/access-log-reference/source.md"
displayed_sidebar: default

---

# 访问日志参考

要了解一次请求执行了什么操作、耗时多久、返回了哪些 Entity，可以分别查看 `action`、`params.execution_time` 和 `params.result_pks`。要启用转发或选择输出字段，请参阅[配置访问日志](./configure-access-logs)。

## 日志格式\{#log-formats}

启用 OSS 转发后，在存储桶的转发目录中查找访问日志。下方示例展示单次请求的 JSON 记录。要确认请求执行了什么操作、由谁发起，请查看顶层的 `action` 和 `user`。要查看访问的 Collection、执行耗时或返回结果，请展开 `params`。可用字段取决于记录的操作和配置的输出字段。

## 日志字段\{#log-fields}

每条记录固定包含 `cluster_id`、`log_type` 和 `user`。其余字段取决于您在**输出字段**中的选择，以及请求所执行的操作。控制台显示字段名，例如 `execution_time`；下表给出读取 JSON 时使用的完整路径，例如 `params.execution_time`。

### 通用字段\{#common-fields}

| 字段路径 | JSON 类型 | 含义 |
| --- | --- | --- |
| `cluster_id` | string | 处理请求的集群 ID。 |
| `log_type` | string | 日志类别。访问日志的值为 `ACCESS`。 |
| `user` | string | 调用方的用户名或 API Key 标识。 |
| `action` | string | 操作名称：`Search`（向量搜索）、`HybridSearch`（混合搜索）或 `Query`（标量查询）。 |
| `timestamp` | integer | 请求的 Unix 时间戳，单位为毫秒。 |
| `params` | object | 本次操作的请求参数、执行信息和结果。 |

### 请求与执行字段\{#request-and-execution-fields}

| 字段路径 | JSON 类型 | 含义 |
| --- | --- | --- |
| `params.collection` | string | 请求访问的 Collection 名称。 |
| `params.execution_time` | string | 服务端执行耗时，数值带有单位，例如 `23.543546ms` 或 `973.39µs`。比较请求耗时前，先换算成同一单位。 |
| `params.expr` | string 或 array | 过滤表达式。未指定过滤条件的 Search 可记录为空字符串。HybridSearch 可按子请求记录表达式数组。 |
| `params.nq` | integer | 查询向量的数量。下方 Search 示例使用了一个向量。 |
| `params.limit` | integer | 请求指定的最大返回数量。下方 Query 示例中为 `3`。 |
| `params.input_params` | object | 其他请求参数。Search 可包含 `anns_field`、`topk` 和 `offset`，Query 可包含 `limit`。对象中的数值参数可能以字符串记录。 |
| `params.topk` | integer | 搜索请求指定的结果数上限。 |
| `params.consistency_level` | integer | 请求使用的一致性级别。 |
| `params.output_fields` | array | 调用方请求返回的 Collection 字段。 |
| `params.partition` | string 或 null | 请求指定的 Partition。未指定时可为 `null`。 |

### 结果字段\{#result-fields}

| 字段路径 | JSON 类型 | 含义 |
| --- | --- | --- |
| `params.result_num` | integer | 实际返回的结果数。 |
| `params.result_pks` | array | 返回的 Entity 的主键。本文示例使用 INT64 主键，因此数组元素为数字。 |
| `params.result_scores` | array | Search 或 HybridSearch 返回的得分，与 `params.result_pks` 中的主键逐项对应。Query 没有相似度得分。 |

### 其他可选字段\{#additional-output-fields}

如需关联同一次请求的记录，可在**输出字段**中勾选 `trace_id`。以下字段也可按需选择。

| 字段路径 | JSON 类型 | 含义 |
| --- | --- | --- |
| `trace_id` | string | 请求的追踪标识。 |
| `database` | string | 请求访问的 Database 名称。 |
| `interface` | string | 请求使用的接口，例如 `Restful` 或 `Grpc`。 |
| `date` | string | 带时区的可读时间。 |
| `status` | string | 操作状态，例如 `Success`。 |
| `result` | integer | 操作结果码，`0` 表示成功。 |

控制台还提供 `connection_uid` 选项，可按需记录连接标识。

### Query 的字段差异\{#query-field-differences}

下面的 Query 按三个主键过滤并返回三个 Entity。它没有查询向量数或相似度得分。`params.limit` 是数字 `3`，而 `params.input_params.limit` 是字符串 `"3"`。

示例中的集群和调用方标识已替换。示例添加了换行和缩进，便于查看字段。

```json
{
  "action": "Query",
  "cluster_id": "in01-example",
  "log_type": "ACCESS",
  "params": {
    "collection": "docs_log_sample_20261110",
    "execution_time": "2.39537ms",
    "expr": "primary_key in [1,2,3]",
    "input_params": {
      "limit": "3"
    },
    "limit": 3,
    "result_num": 3,
    "result_pks": [
      1,
      2,
      3
    ]
  },
  "timestamp": 1794300445287,
  "user": "key-example"
}
```

## 示例\{#examples}

### JSON 示例\{#json-example}

这个 Search 请求用一个向量搜索，返回三个匹配结果。`params.input_params.topk` 中的 `"3"` 是请求指定的结果数，`params.result_num` 中的 `3` 是实际返回的数量。按数组下标即可找到每个 Entity 的主键和得分。

```json
{
  "action": "Search",
  "cluster_id": "in01-example",
  "log_type": "ACCESS",
  "params": {
    "collection": "docs_log_sample_20261110",
    "execution_time": "23.543546ms",
    "expr": "",
    "input_params": {
      "anns_field": "vector",
      "offset": "0",
      "params": "{}",
      "round_decimal": "-1",
      "topk": "3"
    },
    "nq": 1,
    "result_num": 3,
    "result_pks": [
      10,
      11,
      9
    ],
    "result_scores": [
      1,
      0.9988664,
      0.9986361
    ]
  },
  "timestamp": 1794300429632,
  "user": "key-example"
}
```
