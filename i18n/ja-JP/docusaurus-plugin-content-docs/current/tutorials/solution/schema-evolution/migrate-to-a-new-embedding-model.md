---
title: "新しい埋め込みモデルへの移行 | Cloud"
slug: /migrate-to-a-new-embedding-model
beta: ON REQUEST
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このランブックでは、既存のコレクションを、そのコレクションを再構築せずにある埋め込みモデルから別の埋め込みモデルへ移行する方法を説明します。新しい埋め込み表現用のベクトルフィールドを追加し、既存データと受信データをそこへ移行して、新しい表現を検証した後、本番検索を新しいフィールドに切り替えます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-migrate-to-a-new-embedding-model
sidebar_label: "新しい埋め込みモデルへの移行"
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/migrate-to-a-new-embedding-model/source.md"

---

import Procedures from '@site/src/components/Procedures';

# 新しい埋め込みモデルへの移行

このランブックでは、既存のコレクションを、そのコレクションを再構築せずにある埋め込みモデルから別の埋め込みモデルへ移行する方法を説明します。新しい埋め込み表現用のベクトルフィールドを追加し、既存データと受信データをそのフィールドへ移行します。その後、新しい表現を検証し、本番検索を新しいフィールドに切り替えます。

## このランブックを使用する場合\{#when-to-use-this-runbook}

コレクションとその既存データをそのまま維持しながら、既存コレクションの埋め込み表現を置き換える必要がある場合は、このランブックを使用します。例えば、次のような場合です：

- 新しい埋め込みモデルにアップグレードします。

- 埋め込みプロバイダーまたはモデルファミリーを切り替えます。

- 古いベクトルと新しいベクトルが互換性を持たないように埋め込み構成を変更します。

- 既存のコレクションを再構築せずに移行します。

既存の表現を置き換えずに、マルチモーダル検索用の画像埋め込みなど、追加の表現を追加する場合は、代わりにマルチモーダル検索のランブックに従ってください。

## 移行の仕組み\{#how-migration-works}

異なるモデルで生成された埋め込みは、通常、異なるベクトル空間に属するため、同じベクトルフィールド内で混在させないでください。現在のフィールドを上書きするのではなく、新しい表現用の NULL を許容するベクトルフィールドを追加し、移行中は両方のフィールドを使用可能な状態に保ちます。

履歴エンティティのバックフィルが完了する前に、新規エンティティと更新エンティティでは新しい表現の受信が始まります。本番検索は、新しい表現が完全に投入され、検証されるまで、既存のモデルとフィールドの使用を継続します。切り替え後は、ロールバック期間中、元の表現を使用可能な状態に保ちます。

```python
┌─────────────────────┐      ┌─────────────────────────┐      ┌─────────────────────┐
│ embedding_v1        │      │ embedding_v1            │      │ embedding_v1        │
│ serves production   │ ───▶ │ embedding_v2 being      │ ───▶ │ kept for rollback   │
│ search              │      │ populated               │      │ embedding_v2 serves │
│                     │      │                         │      │ production search   │
└─────────────────────┘      └─────────────────────────┘      └─────────────────────┘

        v1 only                  v1 + v2                         v2 primary
```

重要な原則は、新しい表現が完成し、検証され、本番トラフィックに対応できる状態になるまで、古い表現を使用可能な状態に保つことです。

## 事前準備\{#before-you-start}

移行を開始する前に、以下の条件を満たしていることを確認してください。

- 新しい埋め込みモデルを選択し、そのベクトル次元と類似度メトリックを確認していること。

- 既存エンティティの埋め込み生成に使用したソースコンテンツに引き続きアクセスできること。

- 各ソースレコードを、安定したプライマリキーを介して既存エンティティにマッピングできること。

- 移行の検証中に現在の検索パスと新しい検索パスを比較するための固定評価セットがあること。

- 本番トラフィックに許容できない影響を与えずに移行を完了するための、十分な埋め込み、書き込み、インデックス作成、ストレージ容量があること。

## ステップ 1: 移行データを準備する\{#step-1-prepare-the-migration-data}

コレクションまたは本番アプリケーションを変更する前に、新しい埋め込み表現用のクリーンで検証済みのデータセットを準備します。権威あるソースデータから新しい埋め込みを生成し、必要に応じて重複または異常なレコードをクリーンアップして、ステージ済みデータがバックフィルに使用できる状態であることを確認します。

<Procedures>

1. **ソースコンテンツを収集します。**

    ソースコンテンツが既存のコレクションに格納されている場合は、クエリイテレーターを使用してエンティティをバッチで読み取ります。プライマリキー、埋め込みの生成に使用したソースフィールド、および利用可能な場合はバージョン、タイムスタンプ、またはコンテンツハッシュを取得します。

    Milvus からデータをエクスポートするには、次のようにクエリイテレーターを使用します：

    ```python
    iterator = client.query_iterator(
        collection_name="documents",
        batch_size=1000,
        filter="",
        output_fields=["id", "text", "content_version"],
    )

    for batch in iterator:
        save(batch, "migration-source")
    ```

    準備したソースデータは次のようになります：

    ```plaintext
    id   | text                 | content_version
    1001 | "Example document A" | 42
    1002 | "Example document B" | 17
    ```

    続行する前に、プライマリキーが存在して一意であること、および対象範囲内のすべてのエンティティに新しい埋め込みモデルで必要なソースコンテンツがあることを確認してください。

1. **新しいモデルで埋め込みを生成します。**

    前の手順で適格性を確認したモデルと構成を使用して、準備したソースデータから `embedding_v2` を生成します。生成した各ベクトルには、プライマリキーとソースバージョンを保持します。

    次の疑似コードは、処理フローを示しています：

    ```python
    # Pseudocode
    source_records = read("migration-source.parquet")

    generated = []
    failed = []

    for record in source_records:
        try:
            generated.append({
                "id": record["id"],
                "embedding_v2": embed(
                    record["text"],
                    model="new-embedding-model",
                ),
                "content_version": record["content_version"],
            })
        except Exception as error:
            failed.append({
                "id": record["id"],
                "reason": str(error),
            })

    save(generated, "embedding-v2.parquet")
    save(failed, "embedding-v2-failures.json")
    ```

    失敗したプライマリキーとその失敗理由を保持し、暗黙的にスキップしないでください。

1. **必要に応じてステージ済みデータをクリーンアップします。**

    パイプラインの再試行、エクスポートの繰り返し、または失敗した処理実行により、ステージ済みデータセットに重複レコードや異常なレコードが混入する可能性があります。バックフィルの前にこれらの問題をクリーンアップします。

    同じエンティティが複数回出現する場合は、プライマリキーによる重複排除を使用します。近似重複または異常な埋め込みが疑われる場合は、ベクトル類似度による重複排除または異常検出を使用して、確認対象のレコードを特定します。詳細については、[プライマリキーによる重複排除](./primary-key-dedup)、[ベクトル類似度による重複排除](./vector-similarity-dedup)、および[異常検出](./anomaly-detection)を参照してください。

    続行する前に、説明のつかない重複プライマリキーや疑わしいレコードが残っていないことを確認してください。

1. **生成済みデータを検証します。**

    プライマリキーが存在して一意であること、ベクトルが期待される次元を持ち有効な数値であること、およびすべてのソースレコードが漏れなく計上されていることを確認します。

    次の疑似コードは、検証を示しています：

    ```python
    # Pseudocode
    source_records = read("migration-source.parquet")
    generated = read("embedding-v2.parquet")
    failed = read("embedding-v2-failures.json")

    EXPECTED_DIM = 1024

    source_ids = {record["id"] for record in source_records}
    generated_ids = {record["id"] for record in generated}
    failed_ids = {record["id"] for record in failed}

    assert len(generated_ids) == len(generated)

    for record in generated:
        vector = record["embedding_v2"]
        assert record["id"] is not None
        assert len(vector) == EXPECTED_DIM
        assert all(is_valid_number(value) for value in vector)

    unaccounted_ids = source_ids - generated_ids - failed_ids

    if unaccounted_ids:
        raise ValueError(
            f"{len(unaccounted_ids)} source records are unaccounted for"
        )
    ```

    続行する前に、説明できない欠落レコード、無効なベクトル、またはプライマリキーの競合がないことを確認してください。

1. **移行データをステージし、ベースラインを記録します。**

    検証済みの移行データセットを、Parquet、JSON、Lance、CSV などのサポート対象形式で保存します。ステージ済みデータを、バックフィルジョブからアクセス可能な外部ボリュームにアップロードします。外部ボリュームの作成方法については、[外部ボリューム](./external-volume)を参照してください。

    ソースウォーターマークまたはスナップショット時刻、埋め込みモデルとバージョン、ベクトル次元、ステージ済みデータセット、レコード数を記録します。このベースラインを移行アーティファクトとともに保持し、照合と最終検証に使用します。

    ```yaml
    migration_id: embedding-v2-2026-08
    source_watermark: 2026-08-25T02:00:00Z
    embedding_model: new-embedding-model
    vector_dimension: 1024
    source_records: 10000000
    generated_embeddings: 9999850
    failed_records: 150
    staged_dataset: embedding-v2.parquet
    ```

    すべてのソースレコードがステージ済みデータセットに含まれているか、失敗または除外として明示的に追跡されていれば、移行データセットの準備は完了です。

</Procedures>

## ステップ 2: 読み取り側と書き込み側を準備する\{#step-2-prepare-readers-and-writers}

本番トラフィックを変更する前に、アプリケーションが現在と新しい両方の埋め込み表現をサポートできるように準備します。読み取りと書き込みの切り替えを独立させておくことで、先に書き込みを移行し、新しい表現を検証してから、後で読み取りを切り替えられます。

読み取り用に、クエリ埋め込みモデルと対応するベクトルフィールドを常に組み合わせる 2 つの検索プロファイルを定義します：

```plaintext
v1 = old embedding model + embedding_v1
v2 = new embedding model + embedding_v2
```

1 つのモデルでクエリをエンコードし、別のモデルで生成されたベクトルフィールドを検索しないでください。

書き込み用に、エンティティに使用した同じソースコンテンツから `embedding_v2` を生成するよう、挿入パスと更新パスを準備します。新しい書き込みパスはまだ有効にしないでください。v2 フィールドとインデックスを追加した後で本番書き込みを切り替えます。

2 つの制御を別々に保ちます。例えば、次のとおりです：

```plaintext
write_profile = v1 | v1+v2
read_profile  = v1 | v2
```

この手順の最後では、本番の読み取りと書き込みは引き続き v1 を使用する必要がありますが、アプリケーションは後続の移行手順で v2 を個別に有効化できる状態になっている必要があります。

## ステップ 3: v2 フィールドを追加してインデックスを作成する\{#step-3-add-and-index-the-v2-field}

新しいモデルで生成された埋め込み用の NULL を許容するベクトルフィールドを追加します。その次元が新しい埋め込みモデルと一致するように設定します。

```python
from pymilvus import DataType

client.add_collection_field(
    collection_name="documents",
    field_name="embedding_v2",
    data_type=DataType.FLOAT_VECTOR,
    dim=1024,
    nullable=True,
)
```

既存エンティティでは、バックフィル中にフィールドを投入するまで、`embedding_v2` の値は `NULL` です。新しいエンティティは、次の手順で本番ライターを切り替えた後に `embedding_v2` の書き込みを開始できます。

新しいモデル用に選択した類似度メトリックを使用して、新しいベクトルフィールドにインデックスを作成します：

```python
index_params = client.prepare_index_params()

index_params.add_index(
    field_name="embedding_v2",
    index_type="AUTOINDEX",
    metric_type="COSINE",
)

client.create_index(
    collection_name="documents",
    index_params=index_params,
)
```

`embedding_v2` の値が NULL でないエンティティのみがインデックスに含まれ、新しいフィールドを介して検索できます。

続行する前に、`embedding_v2` がコレクションスキーマに存在し、その次元とインデックス構成が新しい埋め込みモデルと一致することを確認してください。次の手順でライターを切り替えるまで、本番の読み取りと書き込みは v1 を使用したままにしてください。

## ステップ 4: 本番書き込みを切り替える\{#step-4-switch-production-writes}

各新規または更新エンティティが `embedding_v1` と `embedding_v2` の両方を受け取るように、本番ライターを更新します。履歴バックフィルが進行中の間は、本番の読み取りを v1 のままにしてください。

同じソースコンテンツとバージョンから両方の埋め込みを生成します：

```python
# Pseudocode
source = get_latest_source(record_id)

write_entity({
    "id": source["id"],
    "text": source["text"],
    "content_version": source["content_version"],
    "embedding_v1": embed(source["text"], model="current-model"),
    "embedding_v2": embed(source["text"], model="new-model"),
})
```

もう一方の生成が失敗した場合に、一方の表現だけを書き込まないでください。移行中に両方のフィールドを最新の状態に保つため、失敗したエンティティを記録して再試行してください。

履歴バックフィルを開始する前に、本番検索が引き続き `embedding_v1` を使用している間に、新規および更新エンティティが両方のベクトルフィールドで有効な値を受け取ることを確認してください。

## ステップ 5: 既存エンティティをバックフィルする\{#step-5-backfill-existing-entities}

本番ライターを切り替える前に存在していたエンティティに対して `embedding_v2` をバックフィルします。以前に準備したステージ済みの移行データセットを使用し、各レコードをプライマリキーで既存エンティティに照合します。

ステージ済みの Parquet、JSON、Lance、または CSV データを外部ボリュームからバックフィルワークフローに送信します。プライマリキーと `embedding_v2` の列を既存のコレクションフィールドにマッピングします。

```bash
export API_KEY="xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"

curl --request POST \
    --url "https://api.cloud.zilliz.com/v2/projects/{projectId}/jobs/backfill" \
    --header "Authorization: Bearer ${API_KEY}" \
    --header "Idempotency-Key: migrate-to-new-embedding-model-001" \
    --header "Content-Type: application/json" \
  --data '{
    "collectionName": "documents",
    "fields": ["embedding_v2"],
    "input": {
      "type": "volume",
      "volumeId": "migration-data",
      "path": "embedding-v2/",
      "format": "parquet"
    },
    "columnMapping": {
      "id": "id",
      "embedding_v2": "embedding_v2"
    },
    "mode": "coalesce"
  }'
```

ステージ済み入力には、既存のエンティティごとに 1 行が含まれている必要があります：

```plaintext
id   | embedding_v2       | content_version
1001 | [0.12, 0.31, ...]  | 42
1002 | [0.18, 0.27, ...]  | 17
```

バックフィルの実行中は、本番のデュアル書き込みを有効にしたままにしてください。移行ベースラインの後に作成または更新されたレコードは本番ライターによって処理され、次の手順で照合されます。

続行する前に、バックフィルジョブが正常に完了したことを確認し、そのジョブ ID、入力データセット、ソースウォーターマーク、およびスキップまたは失敗したレコードを記録してください。ジョブの成功を、移行が本番の読み取りに対応できる準備ができた証拠と見なさないでください。後続の検証手順でカバレッジと正確性を検証します。

## ステップ 6: バックフィル後に行われた変更を照合する\{#step-6-reconcile-changes-made-after-the-backfill}

バックフィルの完了後、`embedding_v2` が最新のソースコンテンツを反映するように、移行ベースラインの後に作成または更新されたレコードを照合します。

以前に記録したソースウォーターマーク、スナップショット時刻、または `content_version` を使用して、影響を受けるエンティティを特定します。最新のソースバージョンから `embedding_v2` を再生成し、本番ライターを介して書き込みます。

```python
# Pseudocode
baseline = read("migration-baseline.json")

for record in source_store.changed_after(baseline["source_watermark"]):
    latest = source_store.read(record["id"])

    if latest is None or latest["deleted"]:
        continue

    write_embedding_v2(
        id=latest["id"],
        embedding=embed(
            latest["text"],
            model="new-embedding-model",
        ),
        content_version=latest["content_version"],
    )
```

古いソースバージョンから生成された埋め込みを再利用しないでください。埋め込みの生成中にソースが再び変更された場合は、最新バージョンで再試行してください。

続行する前に、移行ベースラインの後に行われたすべての変更が `embedding_v2` に適用されているか、再試行または確認用に明示的に記録されていることを確認してください。

## ステップ 7: 移行結果を検証する\{#step-7-validate-the-migration-results}

本番の読み取りを `embedding_v2` に移す前に、移行済みデータと新しい検索パスの両方を検証します。チェックを再現可能にするため、移行ベースラインと以前に準備した固定評価セットを使用します。

<Procedures>

1. **データカバレッジを確認します。**

    期待される移行対象数と、現在 `embedding_v2` を持つエンティティを比較します。対象範囲内のすべてのエンティティが、投入済みであるか、失敗または除外として明示的に追跡されている必要があります。

    ```plaintext
    expected:      10,000,000
    populated:      9,999,850
    excluded:             150
    unexplained:            0
    ```

1. **データの鮮度を確認します。**

    移行中に変更されたエンティティについて、`embedding_v2` が最新のソースバージョンを反映していることを確認します。保存されているバージョンまたはコンテンツハッシュが権威あるソースと一致しないレコードを調査します。

1. **検索品質を比較します。**

    両方の検索プロファイルに対して同じ評価セットを実行します：

    ```plaintext
    v1 = old embedding model + embedding_v1
    v2 = new embedding model + embedding_v2
    ```

    Recall@K、MRR、nDCG@K など、アプリケーションにとって重要な検索メトリックを比較します。

    ```plaintext
                     v1       v2
    Recall@10       0.82     0.87
    nDCG@10         0.71     0.76
    ```

    アプリケーションが類似度スコアのしきい値に依存している場合は、古い埋め込みモデルから導出されたしきい値を再利用するのではなく、v2 用に再調整してください。

1. **本番パフォーマンスを確認します。**

    代表的なトラフィックで v2 検索パスをテストし、クエリ埋め込みのレイテンシ、検索レイテンシ、エラー率、スループット、モデル容量を現在の本番パスと比較します。

</Procedures>

説明できないカバレッジまたは鮮度の不足がなくなり、v2 検索パスが移行用に定義された品質と運用の基準を満たすまで、本番の読み取りを切り替えないでください。

## ステップ 8: 本番の読み取りを切り替える\{#step-8-switch-production-reads}

移行が検証に合格した後、本番検索を v1 検索プロファイルから v2 に移します。クエリ埋め込みモデルとベクトルフィールドを同時に切り替え、新しいモデルで生成されたクエリが常に `embedding_v2` に対して検索されるようにします。

新しい読み取りパスは、すべてのトラフィックを一度に切り替えるのではなく、段階的にロールアウトします。本番トラフィックの一部から開始し、検索品質、レイテンシ、エラーを監視し、検証基準を満たし続ける限りトラフィックを増やします。

ロールアウト中は、デュアル書き込みを有効にし、v1 検索パスを使用可能な状態に保ってください。新しいパスでリグレッションが発生した場合は、バックフィルを取り消したり `embedding_v2` を削除したりせずに、読み取りを古い埋め込みモデルと古いベクトルフィールドに戻します。

すべての本番の読み取りが v2 検索プロファイルを使用し、定義したロールバック期間中サービスが安定し続けるまで、この作業を続けます。

## ステップ 9: 移行を完了する\{#step-9-complete-the-migration}

すべての本番の読み取りが v2 検索プロファイルを使用し、ロールバック期間が経過した後、新規および更新エンティティについて `embedding_v1` の生成を停止し、古い表現に依存するアプリケーションロジックを削除します。

コレクションが Milvus v3.0.x 以上と互換性がある場合は、コレクションから `embedding_v1` を削除します：

```python
client.drop_collection_field(
    collection_name="documents",
    field_name="embedding_v1",
)
```

フィールドを削除すると、関連付けられたインデックスも削除されます。`embedding_v1` がコレクションに残った最後のベクトルフィールドである場合、この操作は拒否されます。

その後、古いフィールドが存在しなくなったことを確認します：

```python
collection = client.describe_collection(
    collection_name="documents"
)

print(collection["fields"])
```

移行を終了する前に、本番の読み取りと書き込みが新しい埋め込みモデルと `embedding_v2` のみを使用していること、およびロールバックまたは照合ワークフローが古い表現に依存していないことを確認してください。

## 障害処理とロールバック\{#failure-handling-and-rollback}

移行が完了するまで、現在の v1 検索パスを使用可能な状態に保ってください。移行の手順が失敗した場合は、すでに正常に完了した変更を取り消すのではなく、その段階から復旧します。

| **失敗段階** | **復旧** |
| --- | --- |
| **移行データの準備** | コレクションを変更する前に、失敗したレコードを修正または再生成します。ステージ済みデータセットに説明できない欠落、重複、または無効なレコードがある間は、続行しないでください。 |
| **v2 フィールドまたはインデックスの追加** | 本番の読み取りと書き込みを v1 のままにします。ライターを切り替える前に、スキーマまたはインデックス構成を修正してください。 |
| **本番書き込みの切り替え** | 本番の読み取りを v1 のままにします。バックフィルを開始する前に、ライターを修正し、新規および更新エンティティが一貫して両方の表現を受け取ることを確認してください。 |
| **バックフィル** | デュアル書き込みを有効にし、本番の読み取りを v1 のままにします。可能な場合は、同じ移行データセットでバックフィルを再試行します。スナップショットまたはステージ済みデータが有効でなくなった場合は、新しいベースラインを準備し、影響を受ける部分を再実行します。 |
| **照合** | 読み取りを v1 のままにし、古い状態、失敗した、またはまだ変更中のレコードを再試行します。ソースと embedding_v2 の間に説明できない差異が残っている間は、続行しないでください。 |
| **検証** | 本番の読み取りを切り替えないでください。カバレッジ、鮮度、検索品質、またはパフォーマンスの問題を修正し、影響を受ける検証チェックを繰り返します。 |
| **読み取りのロールアウト** | 診断のために embedding_v2 とそのインデックスを維持したまま、読み取りを v1 検索プロファイルに戻します。v1 が有効なロールバックパスとして機能するよう、デュアル書き込みを有効に保ちます。 |
| **完全な切り替え後** | ロールバック期間中は、embedding_v1、そのインデックス、および古いモデル統合を保持します。v2 でリグレッションが発生した場合は、本番の読み取りを v1 に戻します。 |

ロールバック期間が終了するまで、`embedding_v1` を削除したり、そのメンテナンスを停止したりしないでください。古いフィールドとモデル統合を廃止した後は、ロールバックにはトラフィックの切り替えではなく新しい移行が必要になります。
