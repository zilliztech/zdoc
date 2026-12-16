---
title: "慢查询日志参考 | Cloud"
slug: /slow-log-reference
sidebar_label: "慢查询日志参考"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "排查一次慢请求时，可以先看执行耗时和请求状态，再按操作、Collection 或追踪标识定位这次请求。要设置慢日志阈值和投递目录，请参阅配置慢查询日志。 | Cloud"
type: origin
token: zh-slow-log-reference
sidebar_position: 102
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/slow-log-reference/source.md"
displayed_sidebar: default

---

# 慢查询日志参考

排查一次慢请求时，可以先看执行耗时和请求状态，再按操作、Collection 或追踪标识定位这次请求。要设置慢日志阈值和投递目录，请参阅[配置慢查询日志](./configure-slow-logs)。

## 日志格式\{#log-formats}

慢日志采用 JSON Lines 格式，每行是一个独立的 JSON 对象，记录一次请求。读取下方示例时，可以从顶层的 `action` 和 `status` 查看操作和结果，再从 `params` 对象中读取执行耗时和请求参数。

## 日志字段\{#log-fields}

下表按用途列出示例中的字段。字段路径中的点号表示嵌套层级，例如 `params.execution_time` 表示 `params` 对象中的 `execution_time` 字段。

### 执行耗时与结果\{#execution-time-and-result}

| 字段路径 | JSON 类型 | 含义 |
| --- | --- | --- |
| `params.execution_time` | string | 请求的执行耗时，包含单位，例如 `1.802601ms`。与慢日志阈值比较时，先将两者换算为相同单位。 |
| `status` | string | 请求状态。执行成功的请求也可能达到慢日志阈值，此时状态仍为 `Success`。 |
| `error_code` | integer | 请求的结果码。示例中请求成功，结果码为 `0`。 |

### 请求上下文\{#request-context}

| 字段路径 | JSON 类型 | 含义 |
| --- | --- | --- |
| `action` | string | 请求执行的操作。慢日志支持 `Search`、`HybridSearch` 和 `Query`。 |
| `timestamp` | integer | 请求的 Unix 时间戳，单位为毫秒。 |
| `cluster_id` | string | 处理请求的集群 ID。 |
| `database` | string | 请求访问的 Database 名称。 |
| `log_type` | string | 日志类别。慢日志的值为 `SLOW`。 |
| `user` | string | 调用方的用户名或 API Key 标识。 |
| `interface` | string | 请求使用的接口。示例通过 REST API 发起，此处记录为 `Restful`。 |
| `ip` | string | 请求的来源 IP 地址。 |
| `trace_id` | string | 请求的追踪标识，可用于关联同一次请求的其他记录。 |

### 操作参数\{#operation-parameters}

| 字段路径 | JSON 类型 | 含义 |
| --- | --- | --- |
| `params.collection` | string | 请求访问的 Collection 名称。 |
| `params.nq` | integer | 搜索请求包含的查询向量数。示例使用一个向量。 |
| `params.output_fields` | array of strings | 调用方要求在响应中返回的 Entity 字段。例如，`["primary_key"]` 表示返回匹配 Entity 的主键。 |
| `params.consistency_level` | integer | 请求使用的一致性级别。示例记录的数值为 `2`。 |
| `params.partition` | 示例中为 null | 请求指定的 Partition。示例未指定 Partition，因此值为 `null`。 |

## 示例\{#examples}

### JSON 示例\{#json-example}

这次 `Search` 请求执行成功，耗时 `1.802601ms`。采集时阈值设为 **1 ms**，因此这次搜索出现在慢日志中。示例已替换身份标识，并添加换行和缩进以便阅读。

```json
{
  "action": "Search",
  "cluster_id": "in01-example",
  "database": "default",
  "error_code": 0,
  "interface": "Restful",
  "ip": "192.0.2.10",
  "log_type": "SLOW",
  "params": {
    "collection": "docs_log_sample_20261110",
    "consistency_level": 2,
    "execution_time": "1.802601ms",
    "nq": 1,
    "output_fields": [
      "primary_key"
    ],
    "partition": null
  },
  "status": "Success",
  "timestamp": 1794300563698,
  "trace_id": "0123456789abcdef0123456789abcdef",
  "user": "key-example"
}
```
