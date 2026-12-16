---
title: "K-Means クラスタリング | Cloud"
slug: /k-means-clustering
beta: ON REQUEST
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "K-Means クラスタリングは、類似した埋め込みベクトルを持つレコードを指定した数のクラスターにグループ化します。このジョブは、ベクトルデータの分布を調べる場合、レコードを大まかなセマンティックグループに整理する場合、またはサンプリング、分析、その他の下流ワークフロー用にデータセットを準備する場合に使用します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-k-means-clustering
sidebar_label: "K-Means クラスタリング"
sidebar_position: 78
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/k-means-clustering/source.md"

---

import Procedures from '@site/src/components/Procedures';

# K-Means クラスタリング

<FeatureNote variant="region" titleHref="/docs/cloud-providers-and-regions">

この機能は、対象となるすべての AWS リージョンでのみ利用できます。Google Cloud および Microsoft Azure では利用できません。有効にするには、[お問い合わせください](https://support.zilliz.com/hc/en-us)。

</FeatureNote>

K-Means クラスタリングは、類似した埋め込みベクトルを持つレコードを指定した数のクラスターにグループ化します。このジョブは、ベクトルデータの分布を調べる場合、レコードを大まかなセマンティックグループに整理する場合、またはサンプリング、分析、その他の下流ワークフロー用にデータセットを準備する場合に使用します。

このジョブは、すべての入力レコードを保持し、各レコードに割り当てられたクラスターを示す `cluster_id` フィールドを追加します。

## 概要\{#overview}

次の図は、K-Means クラスタリングジョブがベクトルデータをどのように整理するかを示しています。ジョブは、指定されたベクトルフィールドを読み取り、各レコードを指定されたクラスターのいずれかに割り当て、元のレコードに `cluster_id` フィールドを追加して書き込みます。

同じ `cluster_id` が割り当てられたレコードは、同じクラスターに属します。現在、このジョブはクラスター重心を別個の出力ファイルとして書き込みません。

![PIGQwxa6th4dLWbYG6jcCCCSnxb](https://zdoc-images.s3.us-west-2.amazonaws.com/PIGQwxa6th4dLWbYG6jcCCCSnxb.png)

### クラスター数の選択\{#choose-the-number-of-clusters}

`numClusters` には、ジョブで生成するグループ数を設定します。値が小さいほど大まかなクラスターが作成され、値が大きいほど細かいクラスターが作成されます。

### 距離メトリクスの選択\{#choose-a-distance-metric}

距離メトリクスは、ベクトルがクラスターに割り当てられる方法を決定します。

| **メトリクス** | **類似性の解釈** | **使用する場合** |
| --- | --- | --- |
| `l2` | ユークリッド距離が小さいベクトルほど類似しています。 | 埋め込みモデルまたは既存のワークフローでユークリッド距離を使用している場合は、このメトリクスを使用します。 |
| `cosine` | コサイン類似度が大きいベクトルほど類似しています。 | ベクトルの大きさよりもベクトルの方向が重要な場合は、このメトリクスを使用します。 |

### 出力について\{#understand-the-output}

出力では、すべての入力列が保持され、各レコードに `cluster_id` フィールドが追加されます。

| **フィールド** | **説明** |
| --- | --- |
| `cluster_id` | レコードに割り当てられたクラスターです。同じ `cluster_id` を持つレコードは、同じ K-Means クラスターに属します。 |

このジョブは、有効なすべての入力ベクトルをいずれか 1 つのクラスターに割り当てます。クラスター ID は 1 回のジョブの出力内でグループを識別するものであり、個別の実行間で安定した識別子として扱わないでください。

## 事前準備\{#before-you-start}

K-Means クラスタリングジョブを作成する前に、以下の点を確認してください。

- すべての入力ファイルが互換性のあるスキーマを使用し、クラスタリング対象のベクトルフィールドを含んでいること。

- そのフィールド内のすべてのベクトルが同じ型と次元を使用し、同じ埋め込みモデルと前処理方法を使用して生成されていること。

認証、入力ファイル、出力動作など、バッチジョブの実行に関する一般的な要件については、[バッチジョブ](./batch-jobs) を参照してください。

## K-Means クラスタリングジョブを作成する\{#create-a-k-means-clustering-job}

入力と出力の場所、クラスタリング対象のベクトルフィールド、距離メトリクス、クラスター数を指定して、K-Means クラスタリングジョブを作成します。ジョブは非同期で実行され、ステータスの監視に使用できるジョブ ID を返します。ジョブが成功すると、出力ファイルは設定した出力パスで利用できるようになります。

<Procedures>

1. 冪等性キーを準備します。

    冪等性キーは、同じジョブリクエストを再試行するときに変わらない一意の文字列です。詳細については、[冪等な送信](./batch-jobs#idempotent-submission) を参照してください。

1. リクエストペイロードを準備します。

    ```bash
    export payload='{
      "description": "clustering product embeddings",
      "regionId": "aws-us-west-2",
      "input": {
        "type": "volume",
        "volumeName": "product-data",
        "path": "input/products.parquet",
        "format": "parquet"
      },
      "output": {
        "type": "volume",
        "volumeName": "product-data",
        "path": "output/products-clustered.parquet",
        "format": "parquet"
      },
      "primaryKeyField": "id",
      "vectorField": "embedding",
      "metric": "l2",
      "numClusters": 100,
      "resourceSize": "MEDIUM",
      "timeoutSeconds": 7200
    }'
    ```

    次の表に、ジョブ固有のパラメーターを示します。

    | **パラメーター** | **必須** | **説明** |
    | --- | --- | --- |
    | `primaryKeyField` | いいえ | 各レコードを識別し、割り当てられた `cluster_id` に関連付けるために使用される入力フィールドです。省略した場合、ジョブは出力内の各レコードの識別子を生成します。 |
    | `vectorField` | はい | クラスタリング対象のベクトルフィールドです。サポートされる表現には、`array<float>`、数値配列、ベクトル、カンマ区切り文字列が含まれます。 |
    | `metric` | はい | ベクトルの比較に使用するメトリクスです。指定できる値は `cosine` と `l2` です。 |
    | `numClusters` | はい | 作成するクラスター数です。値は正の整数である必要があります。 |

    すべてのバッチジョブで共通するパラメーターについては、[リクエストペイロード](./batch-jobs#request-payload) を参照してください。

1. ペイロードを送信します。

    ```bash
    export API_KEY="xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"

    curl --request POST \
        --url "https://api.cloud.zilliz.com/v2/projects/{projectId}/jobs/kmeans" \
        --header "Authorization: Bearer ${API_KEY}" \
        --header "Idempotency-Key: batch-job-20260730-003" \
        --header "Content-Type: application/json" \
        --data "${payload}"
    ```

    リクエストは、ジョブが作成された後に返されます。レスポンスには、進行状況の監視に使用できるジョブ ID が含まれます。次の例は、成功したレスポンスを示しています。

    ```json
    {
      "code": 0,
      "data": {
        "jobId": "job-xxxxxxxx",
        "projectId": "proj-xxxxxxxx",
        "type": "SPARK",
        "description": "clustering product embeddings",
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

リクエストを送信した後、返されたジョブ ID を使用して、ジョブが終了状態に達するまで監視します。ジョブのステータスと詳細を表示したり、既存のジョブを一覧表示したり、ジョブがまだキャンセル可能な状態にある間にキャンセルしたりできます。

ジョブが成功したら、リクエストで指定したパスで想定される出力が利用可能であることを確認してください。

手順、ジョブの状態、状態遷移については、[バッチジョブの管理](./manage-batch-jobs) を参照してください。

## 出力を検証する\{#validate-the-output}

ジョブが成功したら、次の点を確認してください。

- 出力ファイルが、設定済みのボリュームパスに存在します。

- すべての入力レコードと列が保持されています。

- 各レコードに有効な `cluster_id` が含まれています。

- 異なるクラスター ID の数が `numClusters` を超えていません。

- 同じクラスターからサンプリングしたレコードが、想定する用途に対して妥当な程度に類似しています。

## 次のステップ\{#next-steps}

生成された `cluster_id` 値を使用して、埋め込みベクトルの分布を分析したり、異なるセマンティックグループからレコードをサンプリングしたり、下流の処理用にレコードを整理したりします。これらのグループ内で意味的に冗長なレコードを識別するには、[ベクトル類似性重複排除](./vector-similarity-dedup) を使用します。より広範な分布に当てはまらない通常とは異なるレコードを見つけるには、[異常検出](./anomaly-detection) を使用します。
