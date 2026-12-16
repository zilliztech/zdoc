---
title: "データバックフィル | Cloud"
slug: /data-backfill
beta: ON REQUEST
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "データバックフィルを使用すると、Zilliz Cloud ボリューム上の Parquet ファイルに保存されたデータを使って、Zilliz Cloud コレクション内の既存エンティティの選択したフィールドを更新できます。バックフィルジョブは、プライマリキーによって入力レコードを既存エンティティと照合し、指定したフィールド値をコレクションに書き戻します。新しく追加したフィールドの値を設定する場合、欠損値を補完する場合、既存のフィールド値を大規模に置き換える場合に利用できます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-data-backfill
sidebar_label: "データバックフィル "
sidebar_position: 115
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/data-backfill/source.md"

---

import Procedures from '@site/src/components/Procedures';

# データバックフィル

<FeatureNote variant="region" titleHref="/docs/cloud-providers-and-regions">

この機能は、該当するすべての AWS リージョンでのみ利用できます。Google Cloud および Microsoft Azure では利用できません。有効にするには、[お問い合わせください](https://support.zilliz.com/hc/en-us)。

</FeatureNote>

データバックフィルを使用すると、Zilliz Cloud ボリューム上の Parquet ファイルに保存されたデータを使って、Zilliz Cloud コレクション内の既存エンティティの選択したフィールドを更新できます。バックフィルジョブは、プライマリキーによって入力レコードを既存エンティティと照合し、指定したフィールド値をコレクションに書き戻します。新しく追加したフィールドの値を設定する場合、欠損値を補完する場合、既存のフィールド値を大規模に置き換える場合に使用できます。

ライブコレクションのスキーマを進化させる完全なワークフロー（書き込みの切り替え、スナップショットの作成、履歴エンティティのバックフィル、バックフィルのコミットを含む）については、[スキーマの進化](./schema-evolution) を参照してください。

## 概要\{#overview}

次の図は、データバックフィルの事前チェックとデータバックフィルという、連鎖可能な 2 つの別個の API エンドポイントの手順を示しています。前者は、コレクションデータが変更される前に、入力データとバックフィル構成を検証することを目的とし、後者は対象コレクションに対して実際のバックフィルを実行します。

![Eup8wertXhAZVFbM5CncoJP7ndb](https://zdoc-images.s3.us-west-2.amazonaws.com/Eup8wertXhAZVFbM5CncoJP7ndb.png)

### ソースレコードを既存エンティティと照合する\{#match-source-records-to-existing-entities}

入力データファイルには、Zilliz Cloud がソースレコードを対象コレクション内の既存エンティティと照合するために使用する `pk` 列を含める必要があります。バックフィルするフィールドは、対象コレクションのフィールドと同じ名前を使用することも、`columnMapping` で明示的にマッピングすることもできます。バックフィルは、リクエストで指定されたフィールドのみを更新し、新しいエンティティを挿入しません。

### バックフィル前に検証する\{#validate-before-backfill}

バックフィルを実行する前に、同じ入力とフィールド構成を使用して事前チェックを実行できます。事前チェックは、コレクションデータを変更せずに、入力スキーマ、必要なソース列、列マッピング、および入力行のサンプルを検証します。事前チェックジョブが成功したからといって、それだけで入力が検証に合格したわけではありません。バックフィルを進める前に、`precheckReport.passed` が `true` であることを確認してください。

### バックフィルモードを選択する\{#choose-a-backfill-mode}

バックフィルジョブを作成するときは、`mode` を使用して、入力が対象フィールドに適用される方法を制御します：

| **モード** | **動作** |
| --- | --- |
| `coalesce` | 一致したエンティティの NULL の対象フィールドのみをバックフィルします。既存の非 NULL 値は変更されません。<br/>これがデフォルトのモードです。 |
| `overwrite` | 一致したすべてのエンティティの対象フィールドをバックフィルします。一致しないエンティティは変更されません。 |
| `replace` | 一致したすべてのエンティティの対象フィールドをバックフィルします。一致しないエンティティについては、対象フィールドが NULL に設定されます。 |

既に書き込まれている値を変更せずに欠損値を補完する場合は、`coalesce` を使用します。入力が一致したエンティティより優先される場合は、`overwrite` を使用します。一致しないエンティティの対象フィールドがクリアされるため、入力が選択したフィールドについて実現したい完全なデータ集合を表す場合にのみ、`replace` を使用します。

## 事前準備\{#before-you-start}

データバックフィルの事前チェックを実施し、データをバックフィルする前に、次の条件を満たしていることを確認してください。

- 対象コレクションと、バックフィルするフィールドが既に存在していること。

- ソースデータが、Zilliz Cloud ボリューム内のデータファイルに保存されていること。

- 各入力レコードに、既存のエンティティとの照合に使用する `pk` 列が含まれていること。

- ソース列名が対象フィールド名と異なる場合は、`columnMapping` を用意していること。

- 対象クラスターと入力ボリュームが同じプロジェクトおよびリージョンにあること。

認証、サポートされるファイル形式、入力ファイル、出力動作など、バッチジョブを実行するための一般的な要件については、[バッチジョブ](./batch-jobs) を参照してください。

## 事前チェック付きのデータバックフィルジョブを作成する\{#create-a-data-backfill-job-with-prechecks}

対象コレクションのプライマリキーに対応する列を含むように入力データファイルを準備します。ソース列名が対象コレクションの対応するフィールド名と異なる場合は、`columnMapping` を使用して、プライマリキーとバックフィルジョブに含まれるすべてのフィールドの完全なマッピングを指定します。

<Procedures>

1. 冪等キーを準備します。

    冪等キーは、同じジョブリクエストを再試行するときに変更されない一意の文字列です。詳細については、[冪等な送信](./batch-jobs#idempotent-submission) を参照してください。

    事前チェックジョブとバックフィルジョブでは、競合の可能性を避けるために異なる冪等キーを使用します。

1. オプションで事前チェックを実行します。

    バックフィルを開始する前に、対象コレクションを変更せずに入力データと構成を検証するために、事前チェックを実行できます。オプションですが、事前チェックを実行することをお勧めします。

    事前チェックのリクエストペイロードは以下の通りです。

    ```bash
    export precheck_payload='{
      "description": "validate backfill data",
      "clusterId": "in-xxxxxxxx",
      "dbName": "default",
      "collectionName": "products",
      "fields": ["title", "price", "embedding"],
      "input": {
        "type": "volume",
        "volumeName": "product-data",
        "path": "backfill/products.parquet",
        "format": "parquet"
      },
      "columnMapping": {
        "source_id": "id",
        "source_title": "title",
        "source_price": "price",
        "source_embedding": "embedding"
      },
      "resourceSize": "SMALL",
      "timeoutSeconds": 3600
    }'
    ```

    次の表に、ジョブ固有のパラメーターを示します。

    | パラメーター | 必須 | 説明 |
    | --- | --- | --- |
    | `clusterId` | Y | Zilliz Cloud クラスターの ID です。<br/>値は 256 文字以下の文字列です。 |
    | `dbName` | N | 指定したクラスター内のデータベースの名前です。<br/>値は 256 文字以下の文字列です。 |
    | `collectionName` | Y | 指定したクラスターおよびデータベース内のコレクションの名前です。<br/>値は 256 文字以下の文字列です。 |
    | `fields` | Y | バックフィルする対象コレクション内のフィールドです。<br/>Zilliz Cloud は、この名前を使用してバックフィルタスクの対象フィールドを特定します。値は文字列の配列リストです。 |
    | `input` | Y | バックフィルの入力データです。Zilliz Cloud ボリュームに保存されているデータファイルを指します。詳細については、一般的な[リクエストペイロード](./batch-jobs#request-payload) を参照してください。 |
    | `columnMapping` | N | 名前が異なる場合に、入力データのソース列を対象コレクションのフィールドにマッピングします。<br/>ソースデータの列名が対象コレクションのフィールド名と異なる場合は、`columnMapping` を使用します。指定する場合、`columnMapping` にはプライマリキーとバックフィルタスクに関係するすべてのフィールドのマッピングを含める必要があります。 |

    `columnMapping` を省略する場合、プライマリキー列を含むソース列の名前は、対象コレクション内の対応するフィールドと同じである必要があります。

    その後、次のようにして事前チェックを送信できます：

    ```bash
    export API_KEY="xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"

    curl --request POST \
        --url "https://api.cloud.zilliz.com/v2/projects/{projectId}/jobs/backfill/precheck" \
        --header "Authorization: Bearer ${API_KEY}" \
        --header "Idempotency-Key: batch-job-20260730-005" \
        --header "Content-Type: application/json" \
        --data "${precheck_payload}"
    ```

    リクエストはジョブ ID を返します。返されたジョブ ID を使用して、進行状況と事前チェックレポートを取得します。

    <details>

    <summary>考えられる事前チェックレスポンスを表示するには、ここをクリックしてください。</summary>

    ```json
    {
      "passed": false,
      "dbName": "default",
      "collectionName": "products",
      "input": "volume://product-data/backfill/products.parquet",
      "fields": ["title", "price", "embedding"],
      "columnMapping": {
        "source_id": "id",
        "source_title": "title",
        "source_price": "price",
        "source_embedding": "embedding"
      },
      "requiredSourceColumns": [
        "source_id",
        "source_title",
        "source_price",
        "source_embedding"
      ],
      "errors": [
        {
          "code": "SOURCE_COLUMN_MISSING",
          "sourceColumn": "source_embedding",
          "targetField": "embedding",
          "expectedType": "FloatVector",
          "message": "source column is missing: source_embedding"
        }
      ],
      "checkedRows": 0
    }
    ```

    </details>

    **事前チェックの結果を確認します。** 事前チェックジョブが正常に完了したからといって、入力が検証に合格したとは限りません。`passed` を確認し、`false` の場合は、`errors` を確認して、バックフィルを実行する前に入力または構成を修正してください。

    次の表に、発生する可能性がある検証エラーを示します。

    | エラーコード | 説明 |
    | --- | --- |
    | `SOURCE_COLUMN_MISSING` | 指定した列がソースデータファイルに存在しないことを示します。 |
    | `SOURCE_COLUMN_TYPE_MISMATCH` | 指定した列のデータ型が、対象コレクション内の対応する列のデータ型と異なることを示します。 |

1. バックフィルを送信します。

    バックフィルリクエストでは、事前チェックリクエストと同じ入力およびフィールド構成を使用します。さらに、入力値を対象コレクションに適用する方法を制御するために `mode` を設定します。`coalesce` がデフォルトのモードです。詳細については、[バックフィルモードを選択する](./data-backfill#choose-a-backfill-mode) を参照してください。

    ```bash
    export backfill_payload='{
      "description": "backfill product data",
      "clusterId": "in-xxxxxxxx",
      "dbName": "default",
      "collectionName": "products",
      "fields": ["title", "price", "embedding"],
      "input": {
        "type": "volume",
        "volumeName": "product-data",
        "path": "backfill/products.parquet",
        "format": "parquet"
      },
      "columnMapping": {
        "source_id": "id",
        "source_title": "title",
        "source_price": "price",
        "source_embedding": "embedding"
      },
      "mode": "coalesce",
      "resourceSize": "SMALL",
      "timeoutSeconds": 3600
    }'
    ```

    バックフィルモードを選択したら、次のようにしてバックフィルリクエストを送信します：

    ```bash
    export API_KEY="xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"

    curl --request POST \
        --url "https://api.cloud.zilliz.com/v2/projects/{projectId}/jobs/backfill" \
        --header "Authorization: Bearer ${API_KEY}" \
        --header "Idempotency-Key: batch-job-20260730-006" \
        --header "Content-Type: application/json" \
        --data "${backfill_payload}"
    ```

    <details>

    <summary>考えられるバックフィルジョブのレスポンスを表示するには、ここをクリックしてください。</summary>

    ```json
    {
      "code": 0,
      "data": {
        "jobId": "job-xxxxxxxx",
        "projectId": "proj-xxxxxxxx",
        "type": "SPARK",
        "description": "backfill product attributes",
        "status": "FAILED",
        "regionId": "aws-us-west-2",
        "clusterId": "in-xxxxxxxx",
        "artifact": null,
        "details": {
          "dbName": "default",
          "collectionName": "products",
          "input": {
            "type": "volume",
            "volumeName": "product-data",
            "path": "backfill/products.parquet",
            "format": "parquet"
          },
          "fields": ["title", "price", "embedding"],
          "columnMapping": {
            "source_id": "id",
            "source_title": "title",
            "source_price": "price",
            "source_embedding": "embedding"
          },
          "mode": "coalesce",
          "resourceSize": "SMALL"
        },
        "precheckReport": null,
        "failureReason": {
          "code": "SPARK_EXECUTION_FAILED",
          "message": "The batch job failed.",
          "retryable": false
        },
        "createdAt": "2026-08-21T02:00:00Z",
        "submittedAt": "2026-08-21T02:00:30Z",
        "startedAt": "2026-08-21T02:01:00Z",
        "finishedAt": "2026-08-21T02:10:00Z",
        "durationSeconds": 540
      }
    }
    ```

    </details>

    リクエストはジョブ ID を返します。これを使用してバックフィルジョブを監視します。ジョブの詳細には、対象コレクション、入力データ、列マッピング、割り当てられたリソースに関する情報が含まれます。

</Procedures>

## ジョブの監視\{#monitor-the-job}

リクエストを送信した後、返されたジョブ ID を使用して、ジョブが終了状態に達するまで監視します。ジョブのステータスと詳細を表示したり、既存のジョブを一覧表示したり、キャンセル可能な状態の間はジョブをキャンセルしたりできます。

ジョブが成功したら、リクエストで指定したパスに期待される出力が存在することを確認します。

手順、ジョブの状態、状態遷移については、[バッチジョブの管理](./manage-batch-jobs) を参照してください。

## 結果を検証する\{#validate-the-results}

バックフィルジョブが成功したら、対象フィールドが期待どおりに更新されたことを確認します。代表的なエンティティのサンプルをクエリし、バックフィルされた値とソースデータ内の対応するレコードを比較します。

また、選択したバックフィルモードが正しく適用されたことを確認します。`coalesce` の場合、既存の非 NULL 値は変更されないはずです。`overwrite` の場合、一致しないエンティティは変更されないはずです。`replace` の場合、一致しないエンティティの対象フィールドは NULL であるはずです。

大規模なバックフィルの場合は、バックフィルしたデータを本番環境で使用する前に、更新されたフィールドのカバレッジを確認して、欠損値や予期しない値を特定することを検討してください。

## 次のステップ\{#next-step}

バックフィルしたデータを検証した後、アプリケーションで更新されたフィールドの使用を開始するか、バックフィルが必要だったワークフローを続行できます。

たとえば、スキーマ変更の一環としてデータをバックフィルする場合は、完全な移行ワークフローについて[スキーマの進化](./schema-evolution) を参照してください。
