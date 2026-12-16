---
title: "ベクトル類似性による重複排除 | Cloud"
slug: /vector-similarity-dedup
beta: ON REQUEST
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "ベクトル類似性による重複排除は、類似度の高い埋め込みを持つレコードを識別し、それらを意味的な重複としてグループ化します。このジョブを使用して、言い換えられたテキスト、わずかに変更された画像、類似コンテンツの複数バージョンなど、意味的な冗長性を削減します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-vector-similarity-dedup
sidebar_label: "ベクトル類似性による重複排除"
sidebar_position: 58
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/vector-similarity-dedup/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# ベクトル類似性による重複排除

<FeatureNote variant="region" titleHref="/docs/cloud-providers-and-regions">

この機能は、該当するすべての AWS リージョンでのみ利用できます。Google Cloud と Microsoft Azure では利用できません。有効にするには、[お問い合わせください](https://support.zilliz.com/hc/en-us)。

</FeatureNote>

ベクトル類似性による重複排除は、類似度の高い埋め込みを持つレコードを識別し、それらを意味的な重複としてグループ化します。このジョブを使用して、言い換えられたテキスト、わずかに変更された画像、類似コンテンツの複数バージョンなど、意味的な冗長性を削減します。

[主キーによる重複排除](./primary-key-dedup) とベクトル類似性による重複排除は、異なる種類の重複を扱います。データクリーニングのワークフローでは、まず主キーが重複するレコードを削除し、その後、残りのデータに対してベクトル類似性による重複排除を実行できます。

## Overview\{#overview}

次の図は、ベクトル類似性による重複排除が重複グループを識別し、出力データセットを生成する方法を示しています。まず、ベクトルを K-Means クラスターに分割し、設定したメトリクスを使用して各クラスター内のレコードを比較します。設定した類似性または距離のしきい値を満たすレコードは接続され、重複グループにマージされます。

![AC9XwS0lVhbb80bYSmscw2LhnZb](https://zdoc-images.s3.us-west-2.amazonaws.com/AC9XwS0lVhbb80bYSmscw2LhnZb.png)

各重複グループでは、1 つのレコードが代表レコードとして選択されます。デフォルトでは、K-Means クラスターの重心に最も近いレコードが選択されます。代わりに `keepBy` を使用して、別のフィールドに基づいて代表レコードを選択できます。

出力モードに応じて、ジョブは重複グループのメタデータを含むすべてのレコードを保持するか、代表レコードと変更されていない単独レコードを含む重複排除済みデータセットを生成します。

### Decide what counts as a duplicate\{#decide-what-counts-as-a-duplicate}

前述のしきい値（`similarityThreshold`）の意味と有効範囲は、選択したメトリクスによって異なります。しきい値を直接設定するか、目標の重複排除率を指定できます。両方のパラメーターを未指定のままにすることはできません。

<table>
   <tr>
     <th><p>方法</p></th>
     <th><p>使用する場合</p></th>
     <th><p>動作</p></th>
   </tr>
   <tr>
     <td><p><code>targetDedupRate</code></p></td>
     <td><p>適切なしきい値がまだわからない場合。</p></td>
     <td><p>要求された重複排除率に近づけるため、入力データから <code>similarityThreshold</code> を導出します。</p></td>
   </tr>
   <tr>
     <td><p><code>similarityThreshold</code></p></td>
     <td><p>類似データに対してしきい値をすでに検証済みの場合。</p></td>
     <td><p>指定されたカットオフを直接使用します。</p><ul><li><p><code>cosine</code> の場合、<code>(0, 1]</code> の範囲の類似性値です。</p></li><li><p><code>l2</code> の場合、<code>0</code> より大きい距離値です。</p></li></ul></td>
   </tr>
</table>

`targetDedupRate` を指定すると、ジョブは、要求された重複排除率にほぼ一致する結果が得られることを見込んだ `similarityThreshold` を自動的に推定します。K-Means クラスタリングの後、ジョブは入力データの約 10% のサンプルに対して複数の候補しきい値を評価し、各しきい値の重複排除率を測定して、要求された率に対応するしきい値を線形補間で推定します。

これにより、適切な `similarityThreshold` を手動で決定する必要がなくなりますが、重複排除を開始する前に追加のパラメーター推定ステージが加わります。固定の `similarityThreshold` を使用する場合と比べて、このステージにより処理時間が約 10% 増加します。

`similarityThreshold` の意味は、選択したメトリクスによって異なります。

- `cosine` の場合、`(0, 1]` の範囲の類似性値です。

- `l2` の場合、`0` より大きい距離値です。

### Choose which record to keep\{#choose-which-record-to-keep}

デフォルトでは、ジョブは各重複グループの代表レコードとして、ベクトルがその K-Means クラスターの重心に最も近いレコードを選択します。

クラスター重心に最も近いレコードが、保持したいレコードでもある場合は、デフォルトの動作を使用します。重複レコードに異なるビジネス上の値が含まれている場合は、`keepBy` を使用して保持するレコードを定義します。`keepBy` は `<field-name>:<strategy>` の形式で設定します。たとえば、`timestamp:max` は `timestamp` フィールドの値が最大のレコードを保持します。これは通常、最新のレコードを表します。

```plaintext
| primary key | timestamp  | content         | vector       |
|-------------|------------|-----------------|--------------|
| doc-1       | 1710000000 | Earlier version | [0.12, 0.35] | <!-- Removed with timestamp:max -->
| doc-2       | 1720000000 | Latest version  | [0.18, 0.41] | <!-- Retained with timestamp:max -->
| doc-3       | 1715000000 | Similar version | [0.16, 0.39] | <!-- Removed with timestamp:max -->
```

この例では、3 つのレコードの埋め込みが十分に類似しているため、これらのレコードは同じ重複グループに配置されます。`keepBy` を指定しない場合、ジョブは K-Means クラスターの重心に最も近いレコードを保持します。`keepBy` を `timestamp:max` に設定すると、doc-2 の `timestamp` 値が最大であるため、ジョブは `doc-2` を保持します。

ジョブは選択されたレコード全体を保持します。重複グループ内の異なるレコードのフィールド値を結合しません。

### Choose a distance metric\{#choose-a-distance-metric}

距離メトリクスは、ベクトルがクラスターに割り当てられる方法を決定します。

| **メトリクス** | **類似性の解釈方法** | **使用する場合** |
| --- | --- | --- |
| `l2` | ユークリッド距離が小さいベクトルほど類似しています。 | 埋め込みモデルまたは既存のワークフローでユークリッド距離を使用している場合に、このメトリクスを使用します。 |
| `cosine` | コサイン類似度が大きいベクトルほど類似しています。 | ベクトルの大きさよりも方向が重要な場合に、このメトリクスを使用します。 |

### Choose an output mode\{#choose-an-output-mode}

重複排除の結果を確認するか、クリーニング済みデータセットを直接生成するかに応じて、出力モードを選択します。

| モード | 返される内容 | 使用する場合 |
| --- | --- | --- |
| `map` | すべての入力レコードを保持し、各レコードの重複グループへの割り当てと代表ステータスを示すために `parent_id` と `is_representative` を追加します。 | 重複グループを確認する場合、結果を監査する場合、または新しい `targetDedupRate` や `similarityThreshold` を評価する場合に、このモードを使用します。 |
| `deduped_rows` | 各重複グループの代表レコードを返し、単独レコードを変更せずに保持します。 | 重複排除設定を検証した後、ダウンストリームで使用するクリーニング済みデータセットを生成する場合に、このモードを使用します。 |

`outputMode` を省略した場合、そのデフォルト値は `primaryKeyField` が指定されているかどうかによって異なります。

- `primaryKeyField` を指定した場合、`outputMode` のデフォルトは `map` です。

- `primaryKeyField` を省略した場合、`outputMode` のデフォルトは `deduped_rows` です。

出力モードを明示的に `map` に設定するには、`primaryKeyField` も指定する必要があります。それ以外の場合、リクエストはパラメーターエラーを返します。

`map` モードでは、出力に次の追加フィールドが含まれます。

| フィールド | 説明 |
| --- | --- |
| `parent_id` | 選択された代表レコードの主キーです。同じ重複グループ内のレコードは同じ `parent_id` を共有します。単独レコードの場合、`parent_id` はそのレコード自身の主キーに設定されます。 |
| `is_representative` | レコードが代表レコードとして保持されているかどうかを示します。このフィールドは、各重複グループで選択された代表レコードと単独レコードでは `true` です。 |

初回実行では、`targetDedupRate` と `map` 出力を使用し、レコードを削除する前に重複グループを確認します。結果を検証した後は、`targetDedupRate` の使用を続けるか、再現可能な実行のために固定の `similarityThreshold` を設定します。

## Before you start\{#before-you-start}

ベクトル類似性による重複排除ジョブを作成する前に、以下を確認してください。

- すべての入力ファイルが互換性のあるスキーマを使用し、比較対象のベクトルフィールドを含んでいること。

- そのフィールド内のすべてのベクトルが同じ型と次元を使用し、同じ埋め込みモデルと前処理方法を使用して生成されていること。

- `map` モードを使用するには、入力に有効な主キーフィールドが含まれており、`primaryKeyField` を使用して指定する必要があること。

- `keepBy` を使用する場合、指定したフィールドがすべての入力ファイルに存在し、選択した戦略を使用して比較できる値を含んでいること。

認証、入力ファイル、出力の動作など、バッチジョブの実行に関する一般的な要件については、[バッチジョブ](./batch-jobs) を参照してください。

## Create a ベクトル similarity deduplication job\{#create-a-vector-similarity-deduplication-job}

入出力場所、比較するベクトルフィールド、重複検出手法、代表レコードの選択方法、出力モードを指定して、ベクトル類似性による重複排除ジョブを作成します。ジョブは非同期で実行され、ステータスの監視に使用できるジョブ ID を返します。ジョブが成功すると、結果は設定した出力パスで利用できます。

<Procedures>

1. 冪等キーを準備します。

    冪等キーは、同じジョブリクエストを再試行しても変わらない一意の文字列です。詳細については、[冪等な送信](./batch-jobs#idempotent-submission) を参照してください。

1. リクエストペイロードを準備します。

    ```bash
    export payload = '{
      "description": "deduplicate by product semantics",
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
        "path": "output/products-vector-dedup.parquet",
        "format": "parquet"
      },
      "primaryKeyField": "id",
      "vectorField": "embedding",
      "metric": "cosine",
      "similarityThreshold": 0.95,
      "outputMode": "map",
      "keepBy": "updated_at:max",
      "resourceSize": "MEDIUM",
      "timeoutSeconds": 7200
    }
    '
    ```

    以下の表は、ジョブ固有のパラメーターの一覧です。

    <table>
       <tr>
         <th><p>パラメーター</p></th>
         <th><p>必須</p></th>
         <th><p>説明</p></th>
       </tr>
       <tr>
         <td><p><code>primaryKeyField</code></p></td>
         <td><p>いいえ</p></td>
         <td><p>レコード識別子として使用されるフィールドです。<code>map</code> 出力の <code>parent_id</code> 値の生成にも使用されます。</p></td>
       </tr>
       <tr>
         <td><p><code>vectorField</code></p></td>
         <td><p>はい</p></td>
         <td><p>類似性比較に使用されるベクトルフィールドです。サポートされる値には、<code>array&lt;float&gt;</code>、数値配列、ベクトル、カンマ区切り文字列が含まれます。</p></td>
       </tr>
       <tr>
         <td><p><code>metric</code></p></td>
         <td><p>はい</p></td>
         <td><p>ベクトル比較に使用されるメトリクスです。指定できる値は <code>cosine</code> と <code>l2</code> です。</p></td>
       </tr>
       <tr>
         <td><p><code>similarityThreshold</code></p></td>
         <td><p>いいえ</p></td>
         <td><p>ほぼ重複するレコードを識別するために使用されるカットオフです。</p><ul><li><p><code>cosine</code> の場合、<code>(0, 1]</code> の範囲の類似性値を指定します。この値以上の類似性を持つレコードは、ほぼ重複として扱われます。</p></li><li><p><code>l2</code> の場合、<code>0</code> より大きい距離を指定します。この値以下の距離を持つレコードは、ほぼ重複として扱われます。</p></li></ul><p>このパラメーターは <code>targetDedupRate</code> と同時に指定しないでください。どちらも指定しない場合、ジョブは組み込みの重複検出デフォルトを使用します。</p></td>
       </tr>
       <tr>
         <td><p><code>outputMode</code></p></td>
         <td><p>いいえ</p></td>
         <td><p>出力モードです。指定できる値は <code>map</code> と <code>deduped_rows</code> です。省略した場合、このパラメーターは、<code>primaryKeyField</code> が指定されていれば <code>map</code> に、それ以外の場合は <code>deduped_rows</code> にデフォルト設定されます。<code>map</code> に設定するには、<code>primaryKeyField</code> が必要です。</p></td>
       </tr>
       <tr>
         <td><p><code>targetDedupRate</code></p></td>
         <td><p>いいえ</p></td>
         <td><p>重複として識別するレコードの目標割合です。有効範囲は <code>(0, 1)</code> です。ジョブは、この割合に近づけるためのしきい値を入力データから導出します。</p><p>このパラメーターは <code>similarityThreshold</code> と同時に指定しないでください。どちらも指定しない場合、ジョブは選択したメトリクスの組み込みの重複検出デフォルトを使用します。</p></td>
       </tr>
       <tr>
         <td><p><code>keepBy</code></p></td>
         <td><p>いいえ</p></td>
         <td><p>各重複グループから代表レコードを選択するためのルールです。<code>&lt;field-name&gt;:&lt;strategy&gt;</code> の形式を使用します。ここで、<code>strategy</code> は <code>max</code> または <code>min</code> です。たとえば、<code>timestamp:max</code> は <code>timestamp</code> 値が最大のレコードを保持します。省略した場合、K-Means クラスターの重心に最も近いレコードが選択されます。</p></td>
       </tr>
    </table>

    <Admonition type="info" title="Notes">

    `similarityThreshold` と `targetDedupRate` は相互に排他的です。両方を指定するか、どちらも指定しない場合、エラーになります。

    </Admonition>

    すべてのバッチジョブで共有されるパラメーターについては、[リクエストペイロード](./batch-jobs#request-payload) を参照してください。

1. ジョブを送信します。

    ```bash
    export API_KEY="xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"

    curl --request POST \
        --url "https://api.cloud.zilliz.com/v2/projects/{projectId}/jobs/dedup/vector" \
        --header "Authorization: Bearer ${API_KEY}" \
        --header "Idempotency-Key: batch-job-20260730-002" \
        --header "Content-Type: application/json" \
        --data "${payload}"
    ```

    リクエストは、ジョブが作成された後に戻ります。レスポンスには、進捗状況の監視に使用できるジョブ ID が含まれます。次の例は、成功したレスポンスを示しています。

    ```json
    {
      "code": 0,
      "data": {
        "jobId": "job-xxxxxxxx",
        "projectId": "proj-xxxxxxxx",
        "type": "SPARK",
        "description": "deduplicate by product semantics",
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

    送信時の動作の詳細については、[送信レスポンス](./batch-jobs#submission-response) を参照してください。

</Procedures>

## Monitor the job\{#monitor-the-job}

リクエストを送信した後、返されたジョブ ID を使用して、ジョブが終了状態に達するまで監視します。ジョブのステータスと詳細の表示、既存ジョブの一覧表示、またはキャンセル可能な状態にあるジョブのキャンセルができます。

ジョブが成功したら、リクエストで指定したパスに期待どおりの出力があることを確認します。

手順、ジョブの状態、状態遷移については、[バッチジョブの管理](./manage-batch-jobs) を参照してください。

## Validate the output\{#validate-the-output}

ジョブが成功したら、次の点を確認します。

- 出力ファイルが、設定されたボリュームパスに存在します。

- `map` 出力の場合:

    - すべての入力レコードが保持されています。

    - 同じ重複グループ内のレコードは、同じ `parent_id` を共有します。

    - 各重複グループには、`is_representative` が `true` に設定されたレコードがちょうど 1 つあります。

    - 単独レコードは、自身の主キーを `parent_id` として使用し、`is_representative` が `true` に設定されています。

- `deduped_rows` 出力の場合:

    - 各重複グループの代表レコードのみが保持されています。

    - 単独レコードは変更されていません。

- `keepBy` を指定した場合、サンプリングした各重複グループの代表レコードが、設定したフィールドと戦略に一致します。

- 生成された重複グループのサンプルに、実際にほぼ重複するレコードが含まれています。

## Next step\{#next-step}

まだ実行していない場合は、[主キーによる重複排除](./primary-key-dedup) を使用して、同じ主キー値を持つレコードを識別します。モデルトレーニングや大規模なデータ分析では、[K-Means クラスタリング](./k-means-clustering) を使用して埋め込み分布を調べ、[異常検知](./anomaly-detection) を使用して、さらに確認が必要な可能性がある異常なレコードを見つけます。
