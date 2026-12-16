---
title: "バッチジョブの管理 | Cloud"
slug: /manage-batch-jobs
beta: ON REQUEST
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "バッチジョブは非同期で実行され、送信から完了までに複数の状態を遷移します。このページでは、ジョブのライフサイクルを説明したうえで、ジョブの一覧表示、ジョブ詳細の取得、キャンセル可能な状態にあるジョブのキャンセル方法を説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-manage-batch-jobs
sidebar_label: "バッチジョブの管理"
sidebar_position: 126
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/manage-batch-jobs/source.md"

---

# バッチジョブの管理

<FeatureNote variant="region" titleHref="/docs/cloud-providers-and-regions">

この機能は、対象となるすべての AWS リージョンでのみ利用できます。Google Cloud と Microsoft Azure では利用できません。有効にするには、[お問い合わせください](https://support.zilliz.com/hc/en-us)。

</FeatureNote>

バッチジョブは非同期で実行され、送信から完了までに複数の状態を遷移します。このページでは、ジョブのライフサイクルを説明したうえで、ジョブの一覧表示、ジョブ詳細の取得、キャンセル可能な状態にあるジョブのキャンセル方法を説明します。

## ジョブの状態を理解する\{#understand-job-states}

次の図は、ジョブのライフサイクルとキャンセルフローを示しています。

![SWfawcEqhhLaP2bltqkcy9bUn8g](https://zdoc-images.s3.us-west-2.amazonaws.com/SWfawcEqhhLaP2bltqkcy9bUn8g.png)

ジョブは通常、`PENDING` から `PREPARING`、次に `RUNNING` へと進み、その後で終端状態に到達します。

`PENDING`、`PREPARING`、または `RUNNING` のジョブはキャンセルリクエストを受け付けますが、`SUCCEEDED`、`FAILED`、または `TIMEOUT` に到達したジョブはキャンセルできなくなります。すでにキャンセルフローにあるジョブへの繰り返しのキャンセルリクエストは、冪等に処理されます。

## リージョン内のバッチジョブを一覧表示する\{#list-batch-jobs-in-a-region}

特定のリージョン内のバッチジョブを一覧表示すると、アクセスできるプロジェクトにまたがって送信されたジョブを確認できます。リクエストにはリージョン ID と `type=SPARK` が必要です。省略可能なフィルターを組み合わせて、状態、ジョブ名のプレフィックス、作成時刻で結果を絞り込めます。

### リクエスト例\{#request-examples}

次の例では、`aws-us-west-2` 内でアクセスできるプロジェクトにまたがるすべてのバッチジョブを一覧表示します。

```bash
export API_KEY="xxxxxxxxxxxxxxxxxxxxxxxxxxxx"

curl --request GET \
  --url "https://api.cloud.zilliz.com/v2/jobs?type=SPARK&regionId=aws-us-west-2" \
  --header "Authorization: Bearer ${API_KEY}"
```

結果を絞り込むには、1 つ以上の省略可能なフィルターを追加します。次の例では、名前が **`pk-dedup`** で始まる **`aws-us-west-2`** 内の**実行中**のバッチジョブを一覧表示します。1 ページあたり最大 **50** 件のジョブを返します。

```bash
export API_KEY="xxxxxxxxxxxxxxxxxxxxxxxxxxxx"

curl --request GET \
  --url "https://api.cloud.zilliz.com/v2/jobs" \
  --get \
  --data-urlencode "type=SPARK" \
  --data-urlencode "regionId=aws-us-west-2" \
  --data-urlencode "status=RUNNING" \
  --data-urlencode "pageSize=50" \
  --header "Authorization: Bearer ${API_KEY}"
```

### 結果をフィルターする\{#filter-the-results}

ジョブ一覧リクエストに適用できるフィルターは次の表のとおりです。

| パラメーター | 必須 | 説明 |
| --- | --- | --- |
| `type` | はい | ジョブの種類です。このパラメーターには `SPARK` を指定します。 |
| `regionId` | はい | バッチジョブを一覧表示するリージョンの ID です。 |
| `status` | いいえ | 状態（`PENDING`、`RUNNING`、`SUCCEEDED` など）でジョブをフィルターします。 |
| `createdAfter` | いいえ | 指定した ISO 8601 タイムスタンプ（`2026-07-30T00:00:00Z` など）より後に作成されたジョブを返します。 |
| `createdBefore` | いいえ | 指定した ISO 8601 タイムスタンプより前に作成されたジョブを返します。 |
| `pageSize` | いいえ | 1 ページあたりに返すジョブ数です。デフォルトは `20` で、有効範囲は `1` から `100` です。 |
| `pageToken` | いいえ | 前回のレスポンスで `nextPageToken` として返されたページネーショントークンです。 |

省略可能なフィルターは、上記のリクエスト例に示すように、同じリクエスト内で組み合わせることができます。

### 結果をページネーションする\{#paginate-through-the-results}

レスポンスに `nextPageToken` が含まれている場合は、その値を次のリクエストの `pageToken` として渡します。`nextPageToken` が存在しないか空になるまで続けます。

```bash
export API_KEY="xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
export NEXT_PAGE_TOKEN="token-returned-by-the-previous-request"

curl --request GET \
  --url "https://api.cloud.zilliz.com/v2/jobs" \
  --get \
  --data-urlencode "type=SPARK" \
  --data-urlencode "regionId=aws-us-west-2" \
  --data-urlencode "pageSize=20" \
  --data-urlencode "pageToken=${NEXT_PAGE_TOKEN}" \
  --header "Authorization: Bearer ${API_KEY}"
```

### レスポンスを理解する\{#understand-the-response}

成功レスポンスでは、条件に一致するジョブの総数、現在のページのジョブ、さらに結果が残っている場合に次のページを取得するためのトークンが返されます。

```json
{
  "code": 0,
  "data": {
    "total": 2,
    "items": [
      {
        "jobId": "job-xxxxxxxx",
        "projectId": "proj-xxxxxxxx",
        "type": "SPARK",
        "description": "backfill product attributes",
        "status": "RUNNING",
        "regionId": "aws-us-west-2",
        "clusterId": "in-xxxxxxxx",
        "createdAt": "2026-08-21T02:00:00Z",
        "startedAt": "2026-08-21T02:01:00Z",
        "finishedAt": null,
        "durationSeconds": null
      }
    ],
    "nextPageToken": "opaque-token"
  }
}
```

レスポンスには次の項目が含まれます。

- `total`: リクエストのフィルターに一致するジョブの総数です。

- `items`: 現在のページで返されたバッチジョブです。

- `nextPageToken`: 次のページを取得するために使用するトークンです。これ以上結果がない場合、このフィールドは存在しないか空です。

レスポンスのパラメーターの詳細については、リファレンスページ [List batch jobs](/reference/restful/list-batch-jobs-v2) を参照してください。

## プロジェクト内のバッチジョブの詳細を表示する\{#view-a-batch-job-details-in-a-project}

バッチジョブの詳細は、ジョブ ID と、そのジョブが送信されたプロジェクトの ID を指定して取得できます。

### リクエスト例\{#request-example}

```bash
export PROJECT_ID="proj-xxxxxxxxxxxxxxxxxxxxxxx"
export JOB_ID="job-xxxxxxxxxxxxxxxxxxxxxxx"
export API_KEY="xxxxxxxxxxxxxxxxxxxxxxxxxxxx"

curl --request GET \
  --url "https://api.cloud.zilliz.com/v2/projects/${PROJECT_ID}/jobs/${JOB_ID}" \
  --header "Authorization: Bearer ${API_KEY}"
```

### レスポンスを理解する\{#understand-the-response-1}

次の例は、失敗した K-Means クラスタリングジョブに対する成功した API レスポンスを示しています。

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
      "message": "The Spark job failed.",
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

レスポンスには次の項目が含まれます。

- **ジョブの状態と識別情報**: `jobId`、`jobName`、`status`、`regionId`、およびアプリケーション識別子が含まれます。

- **診断情報**: `failureReason`、履歴リンク、および利用可能な場合はドライバーログ URI が含まれます。

- **出力コントラクト**: オペレーター、出力形式、書き込みモード、入力列が保持されるかどうか、およびジョブによって生成された列が含まれます。

- **タイミング情報**: ジョブの作成、キューイング、送信、実行、完了のタイムスタンプが含まれます。

失敗したジョブの場合は、まず `failureReason` を確認し、その後、より詳細なトラブルシューティングのために履歴リンクまたはドライバーログリンクを使用します。

### 出力コントラクトを理解する\{#understand-the-output-contract}

`outputContract` エンベロープ内のフィールドは次の表のとおりです。

| フィールド | 説明 |
| --- | --- |
| `operator` | バッチジョブによって実行される組み込みオペレーター（`kmeans`、`pk_deduplicate`、`vector_deduplicate`、`anomaly_detection` など）です。 |
| `outputFormat` | 生成された出力の実際の形式です。通常、ジョブリクエストの `output.format` と一致します。 |
| `writeMode` | 設定された出力パスがすでに存在する場合に使用される動作です。 |
| `preservesInputColumns` | 出力が入力データセットの元の列を保持するかどうかを示します。 |
| `generatedColumns` | ジョブによって追加された列です。たとえば、K-Means クラスタリングの場合は `cluster_id`、異常検出の場合は `outlier_score` です。 |

たとえば、`preservesInputColumns` が `true` に設定され、`generatedColumns` に `cluster_id` が含まれる K-Means ジョブは、元のデータセットにクラスター割り当て列を追加したものを生成します。

## バッチジョブをキャンセルする\{#cancel-a-batch-job}

`PENDING`、`PREPARING`、または `RUNNING` のジョブには、キャンセルリクエストを送信できます。

### リクエスト例\{#request-example-1}

```bash
export PROJECT_ID="proj-xxxxxxxxxxxxxxxxxxxxxxx"
export JOB_ID="job-xxxxxxxxxxxxxxxxxxxxxxx"
export API_KEY="xxxxxxxxxxxxxxxxxxxxxxxxxxxx"

curl --request POST \
  --url "https://api.cloud.zilliz.com/v2/projects/${PROJECT_ID}/jobs/${JOB_ID}/cancel" \
  --header "Authorization: Bearer ${API_KEY}"
```

### キャンセルリクエストの動作を理解する\{#understand-the-cancel-request-behaviors}

キャンセルの動作は、ジョブの現在の状態によって異なります。非終端状態のジョブはキャンセルリクエストを受け付けます。次の表は、ジョブの状態と、それらの状態でキャンセルリクエストを受信したときの対応する動作を示しています。

| 現在の状態 | キャンセルリクエストの動作 |
| --- | --- |
| `PENDING`、`PREPARING`、`RUNNING` | `202 Accepted` を返し、ジョブをキャンセルフローに移行します。 |
| `CANCELLING` | 既存のキャンセルプロセスを継続します。 |
| `CANCELED` | 別のキャンセル操作を開始せずに、現在のジョブを返します。 |
| `SUCCEEDED`、`FAILED`、`TIMEOUT` | 状態エラーでリクエストを拒否します。 |
