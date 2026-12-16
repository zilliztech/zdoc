---
title: "バッチジョブ | Cloud"
slug: /batch-jobs
beta: ON REQUEST
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "バッチジョブでは、Zilliz Cloud で管理されている大規模なデータセットに対して、分散型のオフライン処理を実行できます。組み込みジョブを使用して、ベクトルデータの重複排除、クラスター化、検査を行えます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-batch-jobs
sidebar_label: "バッチジョブ"
sidebar_position: 155
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/batch-jobs/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';
import DocCardList from '@theme/DocCardList';

# バッチジョブ

<FeatureNote variant="region" titleHref="/docs/cloud-providers-and-regions">

この機能は、該当するすべての AWS リージョンでのみ利用できます。Google Cloud および Microsoft Azure では利用できません。有効にするには、[お問い合わせ](https://support.zilliz.com/hc/en-us) ください。

</FeatureNote>

バッチジョブでは、Zilliz Cloud で管理されている大規模なデータセットに対して、分散型のオフライン処理を実行できます。組み込みジョブを使用すると、ベクトルデータの重複排除、クラスター化、検査を行えます。

バッチジョブは、長時間実行されるデータ処理タスク向けに設計されています。低レイテンシのオンラインリクエストやレコード単位の変換を目的としたものではありません。

## 遭遇する可能性のある問題\{#problems-you-may-encounter}

ベクトルデータセットが大規模になると、単純な挿入や検索操作だけでは対応できない場合があります。取り込みの繰り返しによって重複が生じたり、大規模な埋め込みコレクションの全体像を把握しにくくなったり、前処理パイプラインの失敗によって疑わしいレコードが残ったりする可能性があります。

### 重複したベクトル埋め込み\{#duplicate-vector-embeddings}

再試行、インポートの繰り返し、重複するデータソース、同じテキストや画像をわずかに変更したバージョンなどにより、エンティティ間で重複したベクトル埋め込みが作成される可能性があります。同じ主キーを共有するエンティティもあれば、主キーは異なるものの内容がほぼ同一のエンティティもあり、ストレージ、インデックス作成、下流の処理のコストが増加します。

バッチジョブでは、大規模なデータセット全体で重複を特定して削除できます。**主キーによる重複排除ジョブ**を使用して同じ ID のレコードを整理するか、**ベクトル類似性による重複排除ジョブ**を使用して、ID は異なるものの内容がほぼ同一のレコードを見つけます。

### 不明確な埋め込み分布\{#unclear-embedding-distributions}

コレクションが大規模になると、埋め込み分布全体を把握することが難しくなります。データセットでどのパターンが支配的か、ロングテールデータがどこに現れるか、新しくインポートされたデータが既存のレコードと異なるかどうかを把握できない場合があります。

**K-Means クラスタリングジョブ**は、類似した埋め込みを大まかなクラスターにグループ化し、各レコードにクラスター ID を割り当てます。結果を使用すると、データ分布の分析、データソースの比較、代表的なサンプルの作成、類似性ベースの処理の小規模なグループへの分割を行えます。

### 埋め込みデータ内の隠れた異常\{#hidden-anomalies-in-embedding-data}

埋め込みパイプラインでは、有効に見えてもデータセットの他の部分と一致しないレコードが生成される場合があります。前処理の失敗、不正確なモデル、解析ノイズ、破損したソースコンテンツ、予期しないデータバッチなどにより、手動の検査では発見しにくい異常な埋め込みが作成される可能性があります。

**異常検出ジョブ**は、埋め込み分布をスキャンし、一般的なパターンと大きく異なるレコードを特定します。結果を使用すると、再埋め込み、クリーンアップ、追加のレビューが必要になる可能性があるデータを見つけられます。異常は必ずしも無効とは限らないため、フラグが付けられたレコードは自動的に削除するのではなく、レビューする必要があります。

## ジョブタイプを選択する\{#choose-a-job-type}

次の表に、目的別の推奨ジョブタイプを示します。

| **目的** | **推奨ジョブ** |
| --- | --- |
| 同じ主キーを共有するレコードを削除する | [Primary-Key Deduplication](./primary-key-dedup) |
| ベクトル表現が非常に類似したレコードを見つける | [ベクトル Similarity Deduplication](./vector-similarity-dedup) |
| ベクトルデータを事前定義された数のグループに分割する | [K-Means Clustering](./k-means-clustering) |
| 主要なデータ分布と大きく異なるレコードを見つける | [Anomaly Detection](./anomaly-detection) |

## バッチジョブの仕組み\{#how-batch-jobs-work}

バッチジョブは、長時間実行される分散型のオフライン処理ジョブであり、ジョブ作成リクエストを受信すると直ちにジョブ ID を返します。ジョブ ID をハンドラーとして使用し、その進行状況を監視してライフサイクルを管理できます。

### 事前準備\{#before-you-start}

バッチジョブを送信するには、以下を満たしていることを確認してください。

- 十分な権限を持つ有効な Zilliz Cloud API キーがあること。

- 入力データが、サポートされている形式で Zilliz Cloud ボリューム内に用意されていること。

    - サポートされているデータファイル形式は `parquet`、`lance`、`json`、`csv` です。

- 各 External Volume に関連付けられたストレージロールに、ジョブに必要な権限があること。

    - 入力 External Volume には、入力場所への読み取りアクセス権が必要です。

    - 出力 External Volume には、出力場所への読み取りおよび書き込みアクセス権が必要です。これには、ジョブ実行中に作成された一時オブジェクトまたは不完全なオブジェクトを削除する権限が含まれます。

    - 入力 External Volume と出力 External Volume には、異なるストレージロールを使用できます。

### External Volume の権限を設定する\{#configure-external-volume-permissions}

バッチジョブは、External Volume から入力データを読み取り、結果を External Volume に書き込みます。ジョブを送信する前に、各 Volume に関連付けられたオブジェクトストレージロールに、想定される用途に必要な権限があることを確認してください。

入力 Volume と出力 Volume には、異なるストレージロールを使用できます。各ロールには、対応するバケットとプレフィックスに必要な権限のみを付与してください。

#### 入力 Volume\{#input-volume}

入力 Volume には、入力データへの読み取りアクセス権が必要です。Volume で使用される Integration に必要な読み取り権限がすでに付与されている場合は、追加の権限は必要ありません。

Amazon S3 では、ロールに次の権限が必要です。

- 入力プレフィックス配下のオブジェクトに対する `s3:GetObject`。

- 入力プレフィックス配下のオブジェクトを一覧表示するための `s3:ListBucket`。

- バケットに対する `s3:GetBucketLocation`。

<details>

<summary>ここをクリックして例を表示します。</summary>

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ListInput",
      "Effect": "Allow",
      "Action": [
        "s3:ListBucket",
        "s3:GetBucketLocation"
      ],
      "Resource": "arn:aws:s3:::<bucket>",
      "Condition": {
        "StringLike": {
          "s3:prefix": [
            "<input-prefix>",
            "<input-prefix>/*"
          ]
        }
      }
    },
    {
      "Sid": "ReadInput",
      "Effect": "Allow",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::<bucket>/<input-prefix>/*"
    }
  ]
}
```

</details>

#### 出力 Volume\{#output-volume}

出力 Volume には、ジョブ結果を書き込む権限が必要です。Zilliz Cloud は、一時オブジェクトや、失敗またはキャンセルされた書き込みによって残されたオブジェクトを削除する場合もあります。

Amazon S3 では、ロールに次の権限が必要です。

- 出力場所にアクセスするための `s3:GetObject`、`s3:ListBucket`、`s3:GetBucketLocation`。

- 結果を書き込むための `s3:PutObject`。

- 一時オブジェクトまたは不完全な出力オブジェクトをクリーンアップするための `s3:DeleteObject`。

`s3:PutObject` と `s3:DeleteObject` のスコープは、バケット全体ではなく出力プレフィックスに限定してください。

<details>

<summary>ここをクリックして例を表示します。</summary>

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ListOutput",
      "Effect": "Allow",
      "Action": [
        "s3:ListBucket",
        "s3:GetBucketLocation"
      ],
      "Resource": "arn:aws:s3:::<bucket>",
      "Condition": {
        "StringLike": {
          "s3:prefix": [
            "<output-prefix>",
            "<output-prefix>/*"
          ]
        }
      }
    },
    {
      "Sid": "ReadWriteOutput",
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:PutObject",
        "s3:DeleteObject"
      ],
      "Resource": "arn:aws:s3:::<bucket>/<output-prefix>/*"
    }
  ]
}
```

</details>

### バッチジョブを送信して実行する\{#submit-and-run-a-batch-job}

API キーを取得し、必要なファイルを Zilliz Cloud ボリュームにアップロードしたら、バッチジョブを送信して実行する準備が整います。

<Procedures>

1. 冪等性キーを生成します。

    冪等性キーは、同じジョブリクエストを再試行するときに変更されない一意の文字列です。詳細については、[Idempotent submission](./primary-key-dedup) を参照してください。

1. リクエストヘッダーを準備します。

    バッチジョブを作成するときは、前の手順で生成した冪等性キーをリクエストヘッダーに含めます。

    ```http
    Authorization: Bearer <api-key>
    Idempotency-Key: batch-job-20260730-001
    Content-Type: application/json
    ```

1. リクエストペイロードを準備します。

    すべてのバッチジョブは共通のペイロード構造を共有していますが、ジョブの目的に応じて変化するジョブ固有のパラメーターもあります。

    共通のペイロード構造については、[Request payload](./primary-key-dedup) を参照してください。ジョブ固有のパラメーターについては、次のページを参照してください。

    - [Primary-Key Deduplication](./primary-key-dedup)

    - [ベクトル Similarity Deduplication](./vector-similarity-dedup)

    - [K-Means Clustering](./k-means-clustering)

    - [Outlier Detection](./anomaly-detection)

</Procedures>

#### 冪等な送信\{#idempotent-submission}

冪等性キーを使用すると、ジョブの送信を安全に再試行できます。Zilliz Cloud はキーとリクエスト本文の両方を確認し、既存のジョブを返すか、競合としてリクエストを拒否するかを判断します。次の表に、一致時の動作をまとめます。

| ケース | 動作 |
| --- | --- |
| 同じ冪等性キーと同じリクエスト本文 | 以前に作成されたバッチジョブを返し、重複するジョブは作成しません。 |
| 同じ冪等性キーと異なるリクエスト本文 | 競合エラーを返します。 |

冪等性キーは、特定の組織、ユーザー、リージョン、プロジェクトにスコープされます。Zilliz Cloud は、ジョブの最大タイムアウト時間に基づいて、キーを約 **25 時間**保持します。保持期間が終了すると、同じキーを新しい送信に再利用できます。

#### リクエストペイロード\{#request-payload}

すべてのバッチジョブは、次の共通ペイロード構造を共有しています。

```json
{
  "description": "optional description",
  "regionId": "aws-us-west-2",
  "input": {...},
  "output": {...},
  "resourceSize": "SMALL",
  "timeoutSeconds": 3600
}
```

次の表に、これらのパラメーターの説明を示します。

| パラメーター | 必須 | 説明 |
| --- | --- | --- |
| `description` | いいえ | ジョブのオプションの説明です。<br/>値は 1,024 文字以内の文字列です。 |
| `regionId` | はい | ジョブが実行される Zilliz Cloud リージョンの ID です。サポートされているリージョンについては、[Cloud Providers & Regions](./cloud-providers-and-regions) を参照してください。 |
| `input` | いいえ | ジョブの入力です。これは組み込みジョブにのみ必須です。詳細については、次の表を参照してください。 |
| `output` | いいえ | ジョブの出力です。これは組み込みジョブに必須です。詳細については、次の表を参照してください。 |
| `resourceSize` | いいえ | ジョブに必要な Spark クラスターのサイズです。指定可能な値は `SMALL`、`MEDIUM`、`LARGE`、`XLARGE`、`2XLARGE`、`3XLARGE` です。 |
| `timeoutSeconds` | いいえ | 現在のジョブのタイムアウト時間（秒）です。値は `300` から `86400` までの正の整数です。 |

上記の表の `input` パラメーターと `output` パラメーターは、次のような同様の構造を共有しています。

<table>
   <tr>
     <th><p>パラメーター</p></th>
     <th><p>必須</p></th>
     <th><p>説明</p></th>
   </tr>
   <tr>
     <td><p><code>type</code></p></td>
     <td><p>はい</p></td>
     <td><p>バッチジョブの種類です。これは <code>input</code> と <code>output</code> の両方に適用されます。指定可能な値は次のとおりです。</p><ul><li><code>volume</code></li></ul></td>
   </tr>
   <tr>
     <td><p><code>volumeName</code></p></td>
     <td><p>いいえ</p></td>
     <td><p>Zilliz Cloud ボリュームの名前です。<code>type</code> を <code>volume</code> に設定する場合に必須です。これは <code>input</code> と <code>output</code> の両方に適用されます。</p></td>
   </tr>
   <tr>
     <td><p><code>path</code></p></td>
     <td><p>いいえ</p></td>
     <td><p>指定された Zilliz Cloud ボリュームのルートを基準とする input/output ファイルのパスです。<code>type</code> を <code>volume</code> に設定する場合に必須です。これは <code>input</code> と <code>output</code> の両方に適用されます。</p><p><code>volume://path/to/data.parquet</code> にあるファイルの場合、<code>path</code> を <code>path/to/data.parquet</code> に設定します。</p></td>
   </tr>
   <tr>
     <td><p><code>format</code></p></td>
     <td><p>いいえ</p></td>
     <td><p>入力ファイルまたは出力ファイルの形式です。これは <code>input</code> と <code>output</code> の両方に適用されます。このパラメーターのデフォルトは <code>parquet</code> です。指定可能な値は <code>parquet</code>、<code>lance</code>、<code>json</code>、<code>csv</code> です。</p></td>
   </tr>
   <tr>
     <td><p><code>writeMode</code></p></td>
     <td><p>いいえ</p></td>
     <td><p>出力ファイルの書き込みモードです。これは <code>output</code> にのみ適用されます。指定可能な値は次のとおりです。</p><ul><li><p><code>ERROR_IF_EXIST</code></p><p>指定された出力ファイルがすでに存在する場合にエラーを返します。これがデフォルトのオプションです。</p></li><li><p><code>OVERWRITE</code></p><p>指定されたファイルを上書きします。</p></li></ul></td>
   </tr>
</table>

<Admonition type="info" title="Notes">

`input` の場合、`format` によって使用されるデータソースリーダーが決まります。このパラメーターを省略すると、ジョブはデフォルトで Parquet リーダーを使用し、指定されたパス配下の Parquet ファイルのみを処理します。JSON や CSV など、他の形式のファイルは無視されます。

処理するファイルが Parquet でない場合は、`input.format` を対応する形式に明示的に設定してください。ジョブは、異なる形式のファイルを自動的に検出して結合しません。

</Admonition>

#### 送信レスポンス\{#submission-response}

成功したジョブリクエストへのレスポンスでは、異なる HTTP コードが返される場合があります。次の表に、レスポンスに含まれる該当する HTTP コードを示します。

| ケース | HTTP コード | 説明 |
| --- | --- | --- |
| ジョブの作成 | `201 CREATED` | ジョブが作成中であることを示します。<br/>ジョブの作成は非同期であり、レスポンスに含まれるジョブ ID を使用して進行状況を確認し、ライフサイクルを管理できます。 |
| ジョブのキャンセル | `202 ACCEPTED` | キャンセルが受け付けられ、進行中であることを示します。<br/>ジョブのキャンセルは非同期であり、レスポンスに含まれるジョブ ID を使用して進行状況を確認できます。 |
| ジョブの説明 | `200 OK` | 要求されたレスポンスが返されたことを示します。<br/>これは同期的であり、レスポンスにはリクエストが処理された時点のジョブステータスが常に含まれます。 |

HTTP コードは異なりますが、次の共通ペイロード構造を共有しています。

```json
{
  "code": 0,
  "data": {
    "jobId": "job-xxxxxxxx",
    "projectId": "proj-xxxxxxxx",
    "type": "SPARK",
    "description": "backfill product attributes",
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

レスポンスには、ジョブの監視に使用できるジョブ ID が含まれます。ジョブの状態を表示する、ジョブの詳細を取得する、実行中のジョブをキャンセルするには、[Understand job states](./manage-batch-jobs#understand-job-states) を参照してください。

エラーが発生した場合、レスポンスは次のようになります。

```json
{
  "code": 10001,
  "message": "projectId is required",
  "details": {
    "errorCode": "INVALID_PARAMETER"
  }
}
```

エラーは、`details.errorCode` と、エラーレスポンスに含まれる HTTP コードから判別できます。次の表に、該当する HTTP コードとその意味を示します。

| HTTP コード | 説明 |
| --- | --- |
| `400 BAD REQUEST` | リクエストに含まれるパラメーターが正しくないことを示します。 |
| `403 FORBIDDEN` | API キーに十分な権限がないか、指定されたプロジェクトでリソースを利用できないことを示します。 |
| `404 NOT FOUND` | 指定されたリソース（ジョブ ID、Zilliz Cloud ボリュームなど）が存在しないことを示します。 |
| `409 CONFLICT` | 冪等性キーがリクエストペイロードと一致しないことを示します。 |
| `500 INTERNAL SERVER ERROR` | サーバーがリクエストの処理に失敗したことを示します。 |

## 次のステップ\{#next-steps}

目的に合ったバッチジョブを作成する場合、または既存のジョブを監視および管理する場合は、次のガイドを使用してください。


<DocCardList />
