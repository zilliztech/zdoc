---
title: "VectorDB 監査ログリファレンス | Cloud"
slug: /audit-logs-ref
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このリファレンスを使用して、データベース操作を実行したユーザーを特定し、記録された結果を確認し、監査レコードを関連付けます。JSON、Elastic Common Schema（ECS）スキーマ、OpenTelemetry（OTel）形式の出力について説明します。設定手順については、VectorDB 監査ログを参照してください。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-audit-logs-ref
sidebar_label: "VectorDB 監査ログリファレンス"
sidebar_position: 40
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/audit-logs-ref/source.md"

---

# VectorDB 監査ログリファレンス

このリファレンスを使用して、データベース操作を実行したユーザーを特定し、記録された結果を確認し、監査レコードを関連付けます。**JSON**、Elastic Common Schema **（ECS）** スキーマ、OpenTelemetry **（OTel）** 形式の出力を対象としています。設定手順については、[VectorDB 監査ログ](./audit-logs) を参照してください。

## ログ形式\{#log-formats}

HTTPS 転送では、各リクエスト本文に改行区切りの JSON（NDJSON）が含まれ、1 行につき 1 つの監査レコードが格納されます。各行を個別に解析し、選択した形式に従ってフィールドを読み取ります。

| 形式 | 監査フィールドの確認場所 |
| --- | --- |
| JSON | `action` や `params.execution_time` などのフィールドをオブジェクトから直接読み取ります。 |
| ECS | `event.action` や `event.duration` などの標準フィールドを使用します。元のレコード全体は `zilliz.original` にあるオブジェクトです。 |
| OTel | `timeUnixNano` と `attributes` を使用します。元のレコードを読み取るには、`body.stringValue` を JSON として解析します。 |

## ログフィールド\{#log-fields}

フィールドの表では、元の JSON レコード内のパスを使用します。ECS では、各パスの先頭に `zilliz.original` とドットを付けます。OTel では、`body.stringValue` を解析した後に読み取ります。フィールドは操作、インターフェース、レコードの段階によって異なります。

### 共通フィールド\{#common-fields}

| フィールド | 型 | 説明 |
| --- | --- | --- |
| `action` | string | 操作名（例: `ShowCollections`、`Query`）。 |
| `user` | string | 操作に関連付けられたデータベースユーザーまたは API キー識別子。 |
| `cluster_id` | string | 操作が行われたクラスターの識別子。 |
| `database` | string | 操作に関連付けられたデータベース。 |
| `interface` | string | リクエストインターフェース（例: `Restful`、`Grpc`）。 |
| `log_type` | string | VectorDB 監査レコードの場合は `AUDIT`。 |
| `timestamp` | integer | Unix ミリ秒単位のレコードタイムスタンプ。 |
| `trace_id` | string | リクエストのレコードを関連付けるために使用するトレース識別子。 |
| `params` | object | 操作固有の詳細。内容は操作とレコードの段階によって異なります。 |

`params` 内では、`collection`、`expr`（フィルター式）、`input_params` など、操作に関連する詳細を確認します。ある操作に存在するフィールドが、別の操作では存在しない場合があります。

### 結果と実行時間のフィールド\{#result-and-execution-time-fields}

| フィールド | 解釈方法 |
| --- | --- |
| `result` | 操作の結果コードです。`0` は成功を示し、失敗したレスポンスには 0 以外のコードが含まれる場合があります。これは HTTP ステータスコードではありません。 |
| `status` | 記録された結果です（例: `Success`、`Failed`）。リクエストレコードではこのフィールドが省略される場合があります。 |
| `params.execution_time` | 単位付きの文字列で表される実行時間です（例: `3.568487ms`、`384.774µs`）。すべての値がミリ秒単位であると仮定せず、単位を解析してください。 |

`result` または `status` が欠けていても、成功または失敗を証明できるわけではありません。結果を解釈する前に、対応するレスポンスレコードを特定してください。これらのフィールドは監査ログによって記録された結果を表します。エラーを調査する際は、API レスポンスも確認してください。

たとえば、不完全なフィルター式を含む Query では、`result: 1100` と `status: Failed` が生成されました。その OTel の `event.outcome` 属性は `failure` でした。

### 接続と SDK のフィールド\{#connection-and-sdk-fields}

gRPC レコードには、次の接続メタデータも含まれる場合があります。これらのフィールドは、後述の REST の例には含まれていません。

| フィールド | 型 | 説明 |
| --- | --- | --- |
| `connection_uid` | integer | クライアント接続の識別子。 |
| `params.sdk` | string | 接続について記録された SDK 言語（例: `Java`）。 |
| `params.sdk_version` | string | 接続について記録された SDK バージョン。 |

### リクエストとレスポンスのレコード\{#request-and-response-records}

1 つの操作から、個別のリクエストレコードとレスポンスレコードが生成される場合があります。この JSON リクエストは操作と実行者を識別しますが、まだ結果は含まれていません。対応するレスポンスは、後述の JSON の例に示されています。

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

`trace_id` は、一意のレコード ID としてではなく、リクエストとそのレスポンスを関連付けるために使用します。2つのレコードは同じリクエストの異なる段階を表します。`trace_id` のみで重複を排除すると、そのうち 1 つが破棄されます。ECS では `trace.id` を使用し、OTel ではキーが `trace.id` の属性を使用します。

## 形式のマッピング\{#format-mappings}

これらのマッピングを使用して、一般的な監査フィールドを特定します。OTel 列では、`timeUnixNano` を除くすべての名前が `attributes` 配列内のキーです。文字列属性は `value.stringValue` を使用します。

| フィールド | JSON | ECS | OTel |
| --- | --- | --- | --- |
| 時刻 | `timestamp` — Unix ミリ秒 | `@timestamp` — UTC 日時 | `timeUnixNano` — 文字列としてのナノ秒 |
| 操作 | `action` | `event.action` | `event.action` |
| 呼び出し元 | `user` | `user.name` | `user.name` |
| クラスター | `cluster_id` | `zilliz.original.cluster_id` | `zilliz.cluster.id` |
| ログタイプ | `log_type` = `AUDIT` | `event.dataset` = `zilliz.milvus.audit` | `zilliz.log.type` = `AUDIT` |
| トレース | `trace_id` | `trace.id` | `trace.id` |
| 期間 | `params.execution_time` — 単位付きの文字列 | `event.duration` — 数値としてのナノ秒 | `event.duration` — `value.intValue` 内のナノ秒（文字列） |
| 結果 | `status`（例: `Success`） | `event.outcome`（例: `success`） | `event.outcome`（例: `success`） |

リクエストレコードでは、期間と結果を省略できます。操作パラメーターと数値の `result` コードは元のレコードに残ります。マッピングされた結果は、HTTP ステータスコードではなく、記録された監査ステータスを表します。

## 例\{#examples}

これらの完全なレスポンスレコードは、実際の HTTPS 配信から取得したものです。それぞれ、別々のリクエストで成功した `ShowCollections` 操作を示しています。識別情報の値は置き換えられていますが、その他のフィールドと値は変更されていません。読みやすくするためにインデントが追加されています。

### JSON の例\{#json-example}

このレスポンスはリクエストの `trace_id` を共有し、記録された結果と実行時間を追加します。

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

### ECS の例\{#ecs-example}

このレスポンスは ECS バージョン `8.11.0` を宣言し、監査レコード全体を `zilliz.original` に保持します。

```json
{
  "@timestamp": "2026-11-11T02:09:55.737Z",
  "ecs": {
    "version": "8.11.0"
  },
  "event": {
    "action": "ShowCollections",
    "category": [
      "database"
    ],
    "dataset": "zilliz.milvus.audit",
    "duration": 7963611,
    "kind": "event",
    "outcome": "success",
    "type": [
      "access"
    ]
  },
  "trace": {
    "id": "0000000000000000000000000000000a"
  },
  "user": {
    "name": "key-example"
  },
  "zilliz": {
    "original": {
      "action": "ShowCollections",
      "cluster_id": "in01-example",
      "database": "default",
      "interface": "Restful",
      "log_type": "AUDIT",
      "params": {
        "execution_time": "7.963611ms"
      },
      "result": 0,
      "status": "Success",
      "timestamp": 1794362995737,
      "trace_id": "0000000000000000000000000000000a",
      "user": "key-example"
    }
  }
}
```

### OTel の例\{#otel-example}

元の監査レコードは、`body.stringValue` 内のエスケープされた JSON 文字列です。各 NDJSON 行には、`resourceLogs` エンベロープなしで 1 つのログレコードが含まれます。

```json
{
  "timeUnixNano": "1794363609012000000",
  "body": {
    "stringValue": "{\"action\":\"ShowCollections\",\"cluster_id\":\"in01-example\",\"database\":\"default\",\"interface\":\"Restful\",\"log_type\":\"AUDIT\",\"params\":{\"execution_time\":\"3.3319ms\"},\"result\":0,\"status\":\"Success\",\"timestamp\":1794363609012,\"trace_id\":\"00000000000000000000000000000020\",\"user\":\"key-example\"}"
  },
  "attributes": [
    {
      "key": "zilliz.cluster.id",
      "value": {
        "stringValue": "in01-example"
      }
    },
    {
      "key": "zilliz.log.type",
      "value": {
        "stringValue": "AUDIT"
      }
    },
    {
      "key": "user.name",
      "value": {
        "stringValue": "key-example"
      }
    },
    {
      "key": "event.action",
      "value": {
        "stringValue": "ShowCollections"
      }
    },
    {
      "key": "event.outcome",
      "value": {
        "stringValue": "success"
      }
    },
    {
      "key": "trace.id",
      "value": {
        "stringValue": "00000000000000000000000000000020"
      }
    },
    {
      "key": "event.duration",
      "value": {
        "intValue": "3331900"
      }
    }
  ]
}
```

`timeUnixNano` と `value.intValue` を読み取る際は、整数の精度を維持してください。たとえば、JavaScript でナノ秒のタイムスタンプには `BigInt` を使用します。
