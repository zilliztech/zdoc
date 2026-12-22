---
title: "KNN 検索 | Cloud"
slug: /knn-search
beta: ON REQUEST
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "KNN 検索ジョブは、コレクションスナップショットまたはボリュームファイルに対して厳密な Top-K 検索を実行し、グラウンドトゥルース結果を Zilliz Cloud ボリュームに書き込みます。KNN 検索ジョブを使用してオンライン検索のリコールを評価するには、本番環境で収集したクエリベクトルを保存し、保存済みのベースデータとともに REST API を介して送信し、オフラインで生成された厳密な近傍を、オンライン検索から返された結果と比較します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-knn-search
sidebar_label: "KNN 検索"
sidebar_position: 126
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/knn-search/source.md"
channel: next
sidebar_custom_props:
  channel: next

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# KNN 検索

<FeatureNote variant="region" titleHref="/docs/cloud-providers-and-regions">

この機能は、該当するすべての AWS リージョンでのみ利用できます。Google Cloud および Microsoft Azure では利用できません。有効にするには、[お問い合わせください](https://support.zilliz.com/hc/en-us)。

</FeatureNote>

KNN 検索ジョブは、コレクションスナップショットまたはボリュームファイルに対して厳密な Top-K 検索を実行し、グラウンドトゥルース結果を Zilliz Cloud ボリュームに書き込みます。KNN 検索ジョブを使用してオンライン検索のリコールを評価するには、本番環境で収集したクエリベクトルを保存し、保存済みのベースデータとともに REST API を介して送信し、オフラインで生成された厳密な近傍を、オンライン検索から返された結果と比較します。

## 概要\{#overview}

1 回のリクエストで、検索ベース、クエリベクトルセット、および出力場所を送信します。Zilliz Cloud はパラメーターと権限を検証し、非同期ジョブを作成して、jobId を返します。

このジョブは、既存の Spark Batch インフラストラクチャで実行されます。ベースデータとクエリファイルを読み取って検証し、すべてのクエリをすべての有効なベクトルと並列に比較し、ローカルの Top-K リストをグローバルの Top-K にマージします。結果ファイルとマニフェストは出力ボリュームに書き込まれ、Zilliz Cloud は完了レシートを検証した後、ジョブのステータスを SUCCEEDED に設定します。

Batch Jobs API を使用してジョブの照会またはキャンセルを行い、ジョブの成功後に結果を読み取ります。

以下の図に、KNN 検索ジョブの手順を示します。

![KNN 検索ジョブのワークフロー](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/a6931bc3836bf868af54242b9b4a25b576e17acc0826c6728da68858d07c86a2.jpg)

各クエリは、選択したベース内のすべての有効なベクトルを検索します。`resourceSize` はジョブの計算予算を制御し、`topK` はクエリごとの最大ヒット数を制御します。

### 検索ベースを選択する\{#choose-a-search-base}

検索ベースは、2つの相互に排他的なソースのいずれかです。選択したタイプのフィールドのみを指定します：

- **コレクション。** ジョブは、通常のコレクションの固定スナップショットを読み取ります。デフォルトでは、Zilliz Cloud はジョブの準備中にジョブ固有のスナップショットを作成し、再試行全体で再利用して、実行後に解放します。実験を再現するには、既存のスナップショットを名前で指定します。スナップショットが存在しない場合、ジョブは失敗します。このリリースでは、外部コレクションはサポートされていません。
- **ボリュームファイル。** ジョブはボリュームから Parquet または JSON Lines ファイルを直接読み取るため、ベースデータを Zilliz Cloud クラスターにインポートする必要はありません。ベースデータの主キーフィールドとベクトルフィールドを指定します。

<Admonition type="info" title="Notes">

このリリースでは、以下の制限があります：

- 検索ベースは、通常のコレクションの固定スナップショットまたはボリューム上のファイルです。
- ベクトルは Float32 です。
- サポートされるメトリクスは L2、IP、COSINE です。
- ファイル入力は Parquet および JSON Lines をサポートします。
- 結果は Parquet 形式です。
- すべての入力リソースと出力リソースは、同じプロジェクトおよびリージョンに存在する必要があります。

</Admonition>

## 事前準備\{#before-you-start}

KNN 検索ジョブを送信する前に、以下を満たしていることを確認してください。

- クエリベクトルが事前に生成され、Zilliz Cloud ボリューム上のデータファイルに保存されていること。
- 検索ベースがコレクションの場合、インスタンスがジョブと同じプロジェクトおよびリージョンに属し、Data Backfill に必要なインスタンスの読み取り・書き込み権限があること。
- 検索ベースがボリュームファイルの場合、ジョブとその再試行が完了するまでファイルがその場所に存在していること。Zilliz Cloud は読み取りの前後にコンテンツハッシュを検証し、入力が変更された場合、ジョブを失敗させます。
- 出力ボリュームが書き込みを許可し、出力ディレクトリがベースデータまたはクエリファイルのストレージパスと重複しないこと。

認証、サポートされるファイル形式、入力ファイル、出力動作など、バッチジョブを実行するための一般的な要件については、[バッチジョブ](./batch-jobs) を参照してください。

## KNN 検索ジョブを送信する\{#submit-a-knn-search-job}

ジョブは `POST /v2/projects/{projectId}/jobs/knnSearch` で送信します。送信に成功すると、`201` とジョブの概要が返されます。リクエスト本文は JSON です。

<Procedures>

1. 冪等性キーを準備します。

    ジョブ送信を再試行しても安全にするために、冪等性キーを使用します。このキーは重複したジョブ送信を防ぎ、同じジョブリクエストを再試行するときにクエリベクトルを節約します。同じ本文で同じキーを再送信すると、Zilliz Cloud は以前に作成されたジョブを返します。異なる本文で同じキーを再利用すると、リクエストは競合エラーで失敗します。詳細については、[冪等な送信](./batch-jobs#idempotent-submission) を参照してください。

1. リクエストペイロードを準備します。

    以下の例では、コレクションスナップショットを入力として使用します。

    ```bash
    export payload='{
      "description": "docs ground truth",
      "regionId": "aws-us-west-2",
      "input": {
        "type": "collection",
        "clusterId": "in-example",
        "dbName": "default",
        "collectionName": "docs",
        "vectorField": "embedding"
      },
      "query": {
        "volumeName": "queries",
        "paths": [
          "evaluation/queries-000.parquet",
          "evaluation/hour-01/"
        ],
        "format": "parquet",
        "primaryKeyField": "query_id",
        "vectorField": "embedding",
        "metric": "COSINE",
        "topK": 100
      },
      "output": {
        "type": "volume",
        "volumeName": "results",
        "path": "ground-truth/run-01/",
        "format": "parquet"
      },
      "resourceSize": "SMALL",
      "timeoutSeconds": 3600
    }'
    ```

    以下の例では、ボリュームベースを検索します。完全な例の `input` オブジェクトを以下に置き換えます：

    ```json
    {
      "input": {
        "type": "volume",
        "volumeName": "base",
        "paths": [
          "evaluation/base-00/",
          "evaluation/base-01/"
        ],
        "format": "parquet",
        "primaryKeyField": "id",
        "vectorField": "embedding"
      }
    }
    ```

    以下の表に、このジョブ固有のパラメーターを一覧表示します。

    **入力オブジェクト**

    | パラメーター | 必須 | 説明 |
    | --- | --- | --- |
    | `type` | はい | `collection` または `volume` です。2つのソースは相互に排他的です。選択したタイプのフィールドのみを指定してください。 |

    `type` が `collection` の場合：

    | パラメーター | 必須 | 説明 |
    | --- | --- | --- |
    | `clusterId` | はい | コレクションをホストするインスタンスの ID です。インスタンスはジョブと同じプロジェクトおよびリージョンに属している必要があります。権限は、Data Backfill で使用されるインスタンスの読み取り・書き込みチェックに従います。 |
    | `dbName` | はい | コレクションのデータベースです。デフォルトのデータベースには `default` を指定します。 |
    | `collectionName` | はい | 通常のコレクションの名前です。このリリースでは、外部コレクションはサポートされていません。 |
    | `snapshotName` | いいえ | 検索するスナップショットです。最大 256 UTF-8 バイトです。デフォルトでは、Zilliz Cloud はジョブの準備中にジョブ固有のスナップショットを作成します。実験を再現するには、既存のスナップショットを指定します。スナップショットが存在しない場合、ジョブは失敗します。 |

    `type` が `volume` の場合：

    | パラメーター | 必須 | 説明 |
    | --- | --- | --- |
    | `volumeName` | はい | ベースファイルを保存するボリュームの名前です。 |
    | `paths` | はい | 1–100 のボリューム相対ファイルパスまたはディレクトリプレフィックスです。ディレクトリは `/` で終わり、その直下のファイルのみが読み取られます。パスの規則は `query.paths` と同じです。 |
    | `format` | いいえ | `parquet` または `json` です。デフォルトは `parquet` です。`json` は、1 行に 1 オブジェクトを含む UTF-8 JSON Lines を意味します。ベースとクエリセットで異なる形式を使用できます。 |
    | `primaryKeyField` | はい | ベースデータの ID 列です。最大 256 UTF-8 バイトです。タイプは `int64` または `string` で、値は NULL にできません。コレクション入力ではこのフィールドを渡さないでください。スナップショットの主キーが使用されます。 |
    | `vectorField` | はい | ベースデータのベクトル列です。最大 256 UTF-8 バイトです。コレクションは FloatVector フィールドを使用し、Parquet は `array<float32>` を使用します。JSON の数値配列は float32 に変換されます。 |

    **クエリオブジェクト**

    | パラメーター | 必須 | 説明 |
    | --- | --- | --- |
    | `volumeName` | はい | クエリファイルを保存するボリュームの名前です。ボリュームは読み取りを許可する必要があります。 |
    | `paths` | はい | 1–100 のボリューム相対パスです。各パスは最大 2,048 UTF-8 バイトの文字列です。ディレクトリは `/` で終わり、その直下で `format` に一致するファイルのみを選択します。サブディレクトリは走査されず、ワイルドカードはサポートされていません。展開されたファイルリストは重複排除され、固定されます。 |
    | `format` | いいえ | `parquet` または `json` です。デフォルトは `parquet` です。すべてのパスで同じ形式を使用します。`json` は、1 行に 1 オブジェクトを含む UTF-8 JSON Lines を意味します。このリリースでは、ファイル全体が JSON 配列である形式はサポートされていません。 |
    | `primaryKeyField` | いいえ | クエリファイルの ID 列です。最大 256 UTF-8 バイトです。デフォルトは `query_id` です。値は、空でなく、グローバルに一意な文字列である必要があります。 |
    | `vectorField` | はい | クエリファイルのベクトル列です。最大 256 UTF-8 バイトです。次元は入力と一致する必要があります。Parquet では `array<float32>` を使用します。JSON では数値配列を使用し、float32 に変換して検証します。 |
    | `metric` | はい | `L2`、`IP`、`COSINE` のいずれかです。メトリクスはインデックスから推測されないため、明示的に指定します。 |
    | `topK` | いいえ | クエリごとの最大ヒット数で、1–1024 の範囲です。デフォルトは `100` です。JSON で数値を渡します。ベースの有効なベクトル数が K 未満の場合、すべてのベクトルが返されます。 |

    **出力オブジェクト**

    | パラメーター | 必須 | 説明 |
    | --- | --- | --- |
    | `type` | はい | `volume` です。 |
    | `volumeName` | はい | 結果ボリュームの名前です。ボリュームは書き込みを許可する必要があります。 |
    | `path` | はい | 未使用の単一ボリューム相対ディレクトリです。`/` で終わり、最大 2,048 UTF-8 バイトです。ベース入力またはクエリ入力のストレージパスと重複してはなりません。 |
    | `format` | いいえ | `parquet` のみがサポートされ、これがデフォルトでもあります。 |
    | `writeMode` | いいえ | `ERROR_IF_EXISTS` のみがサポートされ、これがデフォルトでもあります。既存のデータは上書きされません。 |

    両方の入力では、フィールド名がトップレベルの列名と完全に一致し、プラットフォームがアクセス認証情報を注入します。共通フィールド `description`、`regionId`、`resourceSize`、`timeoutSeconds` は、[バッチジョブ](./batch-jobs) のペイロードに従います。

1. ペイロードを送信します。

    ```bash
    export API_KEY="xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"

    curl --request POST \
        --url "https://api.cloud.zilliz.com/v2/projects/{projectId}/jobs/knnSearch" \
        --header "Authorization: Bearer ${API_KEY}" \
        --header "Idempotency-Key: batch-job-20260730-006" \
        --header "Content-Type: application/json" \
        --data "${payload}"
    ```

    ジョブが作成された後、リクエストが返されます。`201` レスポンスには、ジョブの進捗を監視するために使用できるジョブ ID が含まれます。成功時のレスポンスの例は以下の通りです：

    ```json
    {
      "code": 0,
      "data": {
        "jobId": "job-xxxxxxxx",
        "projectId": "proj-xxxxxxxx",
        "type": "SPARK",
        "description": "docs ground truth",
        "status": "PENDING",
        "regionId": "aws-us-west-2",
        "clusterId": "in-xxxxxxxx",
        "createdAt": null,
        "startedAt": null,
        "finishedAt": null,
        "durationSeconds": null
      }
    }
    ```

</Procedures>

## ジョブを監視する\{#monitor-the-job}

リクエストを送信した後、返されたジョブ ID を使用して、ジョブが終了状態に達するまで監視します。ジョブのステータスと詳細を表示したり、既存のジョブを一覧表示したり、キャンセル可能な状態にある間にジョブをキャンセルしたりできます。

ジョブが成功したら、リクエストで指定したパスに期待される出力があることを確認します。

手順、ジョブの状態、状態遷移については、[バッチジョブの管理](./manage-batch-jobs) を参照してください。

## 結果ファイル\{#result-files}

ジョブは出力ディレクトリに以下のファイルを書き込みます：

- `neighbors/*.parquet`: 各クエリの厳密な近傍を含むヒットテーブルです。
- `queries/*.parquet`: ヒットが 0 件のクエリを含むクエリ数テーブルです。
- `manifest.json`: 入力バージョン、検索パラメーター、およびファイルリストです。

Jobs API は結果の場所を返します。ファイルをダウンロードするには、結果ボリュームに対する別個の読み取り認可が必要です。`/v2/volumes/apply` によって発行された認証情報はアップロード用であり、ダウンロードには使用できません。

## 動作とセマンティクス\{#behavior-and-semantics}

- **認可。** ジョブを送信するには、既存の Spark バッチジョブと同様に、プロジェクトレベルの `observability:manage` 権限が必要です。コレクションベースは、Data Backfill インスタンスの読み取り・書き込み権限とストレージロールを再利用します。ボリュームベースとクエリセットには読み取り権限が必要で、出力には書き込み権限が必要です。各入力と出力は、それぞれ独自のアクセスアイデンティティをバインドします。
- **固定された入力。** スナップショットとファイルリストは実行前に固定され、再試行全体で再利用されます。マニフェストには実際のソースが記録されます。ボリュームファイルは読み取りの前後にコンテンツハッシュで検証され、入力が変更された場合、ジョブは失敗します。
- **スナップショット管理。** `snapshotName` を省略すると、Zilliz Cloud はジョブ固有のスナップショットを作成し、再試行全体で再利用して、実行後に解放します。名前で指定されたカスタマースナップショットは削除されません。結果には、スナップショットから参照できるデータが反映されます。
- **厳密な Top-K。** ヒットセットは、すべての有効なベクトルに対する厳密な比較によって生成されます。スコアはベクトル関数で再計算され、各ヒットに順位が割り当てられます。L2 は二乗距離を返し、値が小さいほど良好です。IP と COSINE は類似度を返し、値が大きいほど良好です。再計算されたスコアは、浮動小数点数の差異によりエンジンのスコアと異なる場合があります。結果には、クエリとそのクエリ自身との一致が含まれます。重複するベース ID は統合されず、同じスコアの順序は固定されません。
- **データ検証。** クエリ ID は、空でなく、グローバルに一意な文字列である必要があります。ベース ID は一貫したタイプである必要があります。すべてのベクトルは同じ次元である必要があります。空のクエリセット、不正な形式、NULL の ID またはベクトル、NaN または Inf の値、float32 オーバーフロー、COSINE のゼロベクトル、エンジン範囲を超える値のいずれかがある場合、ジョブは失敗します。空のベースは 0 件のヒットを返します。
- **完全な配信。** 各実行試行は独自のディレクトリに書き込みます。マニフェストはすべての結果が完了した後に生成され、Zilliz Cloud は成功参照と終了状態をアトミックに登録します。失敗、キャンセル、または遅延して報告された試行は、部分的な結果を公開しません。

## 次のステップ\{#next-steps}

- [バッチジョブの管理](./manage-batch-jobs)：ジョブのステータスを照会し、ジョブをキャンセルし、ジョブエラーを処理します。
- [バッチジョブ](./batch-jobs)：すべての組み込みジョブで共有されるペイロード構造です。
