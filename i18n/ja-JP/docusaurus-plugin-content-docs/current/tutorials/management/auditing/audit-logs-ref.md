---
title: "VectorDB 監査ログリファレンス | Cloud"
slug: /audit-logs-ref
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このリファレンスでは、データベース操作を実行したユーザーの特定、記録された結果の確認、監査レコードの関連付けを行う方法を説明します。JSON、Elastic Common スキーマ（ECS）、OpenTelemetry（OTel）の出力を対象としています。設定手順については、VectorDB 監査ログを参照してください。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-audit-logs-ref
sidebar_label: "VectorDB 監査ログリファレンス"
sidebar_position: 40
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/audit-logs-ref/source.md"

---

# VectorDB 監査ログリファレンス

このリファレンスでは、データベース操作を実行したユーザーの特定、記録された結果の確認、監査レコードの関連付けを行う方法を説明します。**JSON**、Elastic Common スキーマ **（ECS）**、OpenTelemetry **（OTel）** の出力を対象としています。設定手順については、[VectorDB 監査ログ](./audit-logs) を参照してください。

## ログ形式\{#log-formats}

HTTPS 転送では、各リクエストボディに改行区切りの JSON（NDJSON）が含まれ、1 行につき 1 件の監査レコードが格納されます。各行を個別に解析し、選択した形式に従ってフィールドを読み取ります。

| 形式 | 監査フィールドの確認場所 |
| --- | --- |
| JSON | オブジェクトから `action` や `params.execution_time` などのフィールドを直接読み取ります。 |
| ECS | `event.action` や `event.duration` などの標準フィールドを使用します。元のレコード全体は `zilliz.original` のオブジェクトです。 |
| OTel | `timeUnixNano` と `attributes` を使用します。`body.stringValue` を JSON として解析し、元のレコードを読み取ります。 |

## ログフィールド\{#log-fields}

フィールドの表では、元の JSON レコード内のパスを使用しています。ECS では、各パスの先頭に `zilliz.original` とドットを付けます。OTel では、`body.stringValue` を解析してから読み取ります。フィールドは、操作、インターフェース、レコードの段階によって異なります。

### 共通フィールド\{#common-fields}

| フィールド | 型 | 意味 |
| --- | --- | --- |
| `action` | string | `ShowCollections` や `Query` などの操作名です。 |
| `user` | string | 操作に関連付けられたデータベースユーザーまたは API キーの識別子です。 |
| `cluster_id` | string | 操作が発生したクラスターの識別子です。 |
| `database` | string | 操作に関連付けられたデータベースです。 |
| `interface` | string | `Restful` や `Grpc` などのリクエストインターフェースです。 |
| `log_type` | string | VectorDB 監査レコードの場合は `AUDIT` です。 |
| `timestamp` | integer | レコードのタイムスタンプ（Unix ミリ秒）です。 |
| `trace_id` | string | リクエストのレコードを関連付けるために使用するトレース識別子です。 |
| `params` | object | 操作固有の詳細です。内容は操作とレコードの段階によって異なります。 |

`params` 内では、`collection`、`expr`（フィルター式）、`input_params` など、操作に関連する詳細を探します。ある操作に存在するフィールドが、別の操作には存在しない場合があります。

### 結果と実行時間のフィールド\{#result-and-execution-time-fields}

| フィールド | 解釈方法 |
| --- | --- |
| `result` | 操作の結果コードです。`0` は成功を示し、失敗した応答には 0 以外のコードが含まれる場合があります。HTTP ステータスコードではありません。 |
| `status` | `Success` や `Failed` などの記録された結果です。リクエストレコードではこのフィールドが省略される場合があります。 |
| `params.execution_time` | 単位付きの文字列で表される実行時間です（例：`3.568487ms`、`384.774µs`）。すべての値がミリ秒であると想定せず、単位を解析してください。 |

`result` または `status` が欠けているだけでは、成功または失敗を証明できません。結果を解釈する前に、対応する応答レコードを確認してください。これらのフィールドは監査ログによって記録された結果を表します。エラーを調査する際は、API 応答も確認してください。

たとえば、不完全なフィルター式を含む Query は、`result: 1100` と `status: Failed` を生成しました。その OTel `event.outcome` 属性は `failure` でした。

### 接続と SDK のフィールド\{#connection-and-sdk-fields}

gRPC レコードには、次の接続メタデータも含まれる場合があります。以下の REST の例には、これらのフィールドは含まれていません。

| フィールド | 型 | 意味 |
| --- | --- | --- |
| `connection_uid` | integer | クライアント接続の識別子です。 |
| `params.sdk` | string | 接続で記録された SDK 言語です（例：`Java`）。 |
| `params.sdk_version` | string | 接続で記録された SDK バージョンです。 |

### リクエストレコードと応答レコード\{#request-and-response-records}

1 つの操作から、別々のリクエストレコードと応答レコードが生成される場合があります。この JSON リクエストは操作と実行者を識別しますが、結果はまだ含まれていません。対応する応答は、以下の JSON の例に示します。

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

`trace_id` は、一意のレコード ID としてではなく、リクエストと応答を関連付けるために使用します。2 つのレコードは、同じリクエストの異なる段階を表します。`trace_id` のみで重複を排除すると、一方のレコードが破棄されます。ECS では `trace.id` を使用し、OTel ではキーが `trace.id` の属性を使用します。

## 形式マッピング\{#format-mappings}

これらのマッピングを使用して、一般的な監査フィールドを特定します。OTel 列では、`timeUnixNano` を除くすべての名前が `attributes` 配列のキーです。文字列属性では `value.stringValue` を使用します。

| フィールド | JSON | ECS | OTel |
| --- | --- | --- | --- |
| 時刻 | `timestamp` — Unix ミリ秒 | `@timestamp` — UTC 日時 | `timeUnixNano` — 文字列で表したナノ秒 |
| 操作 | `action` | `event.action` | `event.action` |
| 呼び出し元 | `user` | `user.name` | `user.name` |
| クラスター | `cluster_id` | `zilliz.original.cluster_id` | `zilliz.cluster.id` |
| ログタイプ | `log_type` = `AUDIT` | `event.dataset` = `zilliz.milvus.audit` | `zilliz.log.type` = `AUDIT` |
| トレース | `trace_id` | `trace.id` | `trace.id` |
| 実行時間 | `params.execution_time` — 単位付きの文字列 | `event.duration` — 数値で表したナノ秒 | `event.duration` — `value.intValue` 内のナノ秒（文字列） |
| 結果 | `status`（例：`Success`） | `event.outcome`（例：`success`） | `event.outcome`（例：`success`） |

リクエストレコードでは、実行時間と結果が省略される場合があります。操作パラメーターと数値の `result` コードは、元のレコードに残ります。マッピングされた結果は、記録された監査ステータスを表し、HTTP ステータスコードではありません。

## 例\{#examples}

これらの完全な応答レコードは、実際の HTTPS 配信から取得したものです。それぞれ、別々のリクエストによる成功した `ShowCollections` 操作を示しています。識別情報の値は置き換えられていますが、それ以外のフィールドと値は変更されていません。読みやすくするためにインデントが追加されています。

### JSON の例\{#json-example}

この応答はリクエストの `trace_id` を共有し、記録された結果と実行時間を追加しています。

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

この応答は ECS バージョン `8.11.0` を宣言し、完全な監査レコードを `zilliz.original` に保持しています。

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

元の監査レコードは、`body.stringValue` 内のエスケープされた JSON 文字列です。各 NDJSON 行には、`resourceLogs` エンベロープを含まない 1 件のログレコードが格納されます。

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

`timeUnixNano` と `value.intValue` を読み取る際は、整数の精度を維持してください。たとえば、JavaScript ではナノ秒のタイムスタンプに `BigInt` を使用します。
