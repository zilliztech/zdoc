---
title: "Prometheus との連携 | BYOC"
slug: /prometheus-monitoring
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Prometheus は、設定されたターゲットから指定された間隔でメトリクスを収集し、ルール式を評価して結果を表示する監視システムであり、特定の条件に基づいてアラートをトリガーすることもできます。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-prometheus-monitoring
sidebar_label: "Prometheus"
sidebar_position: 31
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/prometheus-monitoring/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Prometheus との連携

[Prometheus](https://prometheus.io/) は、設定されたターゲットから指定された間隔でメトリクスを収集し、ルール式を評価して結果を表示する監視システムであり、特定の条件に基づいてアラートをトリガーすることもできます。

Zilliz Cloud と Prometheus を連携すると、Zilliz Cloud デプロイメントに関連するメトリクスを収集および監視できます。

Prometheus 連携では、Serving クラスターのメトリクスのみがエクスポートされます。Lake-Search データベースのメトリクスはエクスポートされません。


## Zilliz Cloud メトリクスをスクレイプするように Prometheus を構成する\{#configure-prometheus-to-scrape-zilliz-cloud-metrics}

Prometheus を使用して Zilliz Cloud クラスターを監視するには、次の手順に従ってください。



<Procedures>

1. Prometheus サーバー上の `Prometheus.yml` 構成ファイルにアクセスします。詳細については、[Configuration](https://prometheus.io/docs/prometheus/latest/configuration/configuration/#configuration) を参照してください。

1. `Prometheus.yml` ファイルの `scrape_configs` セクションに、次のスニペットを追加します。プレースホルダーは適切な値に置き換えてください：

    - `{{apiKey}}`: クラスターメトリクスにアクセスするための Zilliz Cloud API キーです。

    - `{{clusterId}}`: 監視する Zilliz Cloud クラスターの ID です。

    ```yaml
    scrape_configs:
      - job_name: {{clusterId}}
        scheme: https
        metrics_path: /v2/clusters/{{clusterId}}/metrics/export
        scrape_interval: 60s
        scrape_timeout: 30s
        authorization:
          type: Bearer
          credentials: {{apiKey}}

        static_configs:
            - targets: ["YOUR-PROMETHEUS-TARGET"]
    ```

    <Admonition type="info" title="Notes">

    クラスターに含めることができるコレクションは 10,000 個以下です。この上限を超えるクラスターでは、メトリクスのエクスポートが不完全になるか、劣化する可能性があります。

    </Admonition>

    | パラメーター | 説明 |
    | --- | --- |
    | `job_name` | スクレイプされたメトリクスに割り当てられる人間が判読できるラベルです。 |
    | `scheme` | Zilliz Cloud エンドポイントからメトリクスをスクレイプするために使用するプロトコルスキームで、`https` に設定されています。 |
    | `metrics_path` | メトリクスデータを提供するターゲットサービス上のパスです。 |
    | `scrape_interval` | ターゲットをスクレイプする頻度です。サポートされる最小値は `60s` です。これより小さい値はエンドポイントによって受け入れられません。 |
    | `authorization.type` | Zilliz Cloud メトリクスへのアクセスに使用する認証タイプです。値は `Bearer` に設定します。 |
    | `authorization.credentials` | Zilliz Cloud メトリクスエンドポイントへのアクセスを認可するために使用する API キーです。 |
    | `static_configs.targets` | Prometheus がスクレイプする静的ターゲットです。リクエストに応じて Zilliz Cloud が設定します。詳細については、[Zilliz Technical Support](https://support.zilliz.com/hc/en-us) にお問い合わせください。 |

1. `Prometheus.yml` ファイルへの変更を保存します。

</Procedures>


詳細については、[Prometheus 公式ドキュメント](https://prometheus.io/docs/prometheus/latest/configuration/configuration/#scrape_config) を参照してください。

## スクレイプされたメトリクスの例\{#example-scraped-metrics}

以下は、Zilliz Cloud の `/metrics/export` エンドポイントからスクレイプされた Prometheus メトリクスの例です。コレクション単位のメトリクスには `collection_name` と `db_name` ラベルが含まれますが、クラスター専用のメトリクスは変更されません。

```yaml
# HELP zilliz_entities Total number of entities stored
# TYPE zilliz_entities gauge
zilliz_entities{cluster_id="in01-xxx", collection_name="prod_embedding", db_name="default"} 5000000
zilliz_entities{cluster_id="in01-xxx", collection_name="user_profile", db_name="default"} 120000
# HELP zilliz_loaded_entities Number of entities loaded in memory
# TYPE zilliz_loaded_entities gauge
zilliz_loaded_entities{cluster_id="in01-xxx", collection_name="prod_embedding", db_name="default"} 3000000
zilliz_loaded_entities{cluster_id="in01-xxx", collection_name="user_profile", db_name="default"} 80000

# HELP zilliz_requests_total Total number of requests processed
# TYPE zilliz_requests_total counter
zilliz_requests_total{cluster_id="in01-xxx", request_type="search", status="success", collection_name="prod_embedding", db_name="default"} 30000
zilliz_requests_total{cluster_id="in01-xxx", request_type="search", status="success", collection_name="user_profile", db_name="default"} 12850
# HELP zilliz_request_duration_seconds_bucket Latency distribution of requests
# TYPE zilliz_request_duration_seconds_bucket histogram
zilliz_request_duration_seconds_bucket{cluster_id="in01-xxx", request_type="search", le="0.1", collection_name="prod_embedding", db_name="default"} 28000
zilliz_request_duration_seconds_bucket{cluster_id="in01-xxx", request_type="search", le="0.1", collection_name="user_profile", db_name="default"} 10000
# HELP zilliz_request_vectors_total Total number of vectors in requests
# TYPE zilliz_request_vectors_total counter
zilliz_request_vectors_total{cluster_id="in01-xxx", request_type="search", collection_name="prod_embedding", db_name="default"} 50000
zilliz_request_vectors_total{cluster_id="in01-xxx", request_type="insert", collection_name="prod_embedding", db_name="default"} 10000

# --- Cluster-only metrics ---
# HELP zilliz_cluster_capacity Cluster capacity ratio
# TYPE zilliz_cluster_capacity gauge
zilliz_cluster_capacity 0.88
# HELP zilliz_cluster_computation Cluster computation ratio
# TYPE zilliz_cluster_computation gauge
zilliz_cluster_computation 0.1
# HELP zilliz_storage_bytes Cluster storage usage
# TYPE zilliz_storage_bytes gauge
zilliz_storage_bytes 8.9342782E7
```

## Zilliz Cloud メトリクスのラベル\{#zilliz-cloud-metric-labels}

Zilliz Cloud が公開するメトリクスには、次の識別子がラベルとして付けられています。

| ラベル名 | 説明 | 値 |
| --- | --- | --- |
| `cluster_id` | メトリクスの取得元である Zilliz Cloud クラスターの ID です。 | - |
| `org_id` | Zilliz Cloud クラスターを所有する組織の ID です。 | - |
| `project_id` | クラスターが属する組織内のプロジェクトの ID です。 | - |
| `collection_name` | コレクションの名前です。リクエストメトリクス（`zilliz_requests_total`、`zilliz_request_vectors_total`、`zilliz_request_duration_seconds_bucket`）やデータメトリクス（`zilliz_entities`、`zilliz_loaded_entities`）など、すべてのコレクション単位のメトリクスに含まれます。 | - |
| `db_name` | コレクションが属するデータベースの名前です。`collection_name` とともに、すべてのコレクション単位のメトリクスに含まれます。このラベルを使用して、異なるデータベース間で同じ名前のコレクションを区別します。 | デフォルトは `default` です |
| `request_type` | データに対して実行される操作のタイプです。 | `insert`, `upsert`, `delete`, `bulk_insert`, `flush`, `search`, `query` |
| `status` | データ操作の結果です。 | `success`, `fail` |

## 利用可能なメトリクス\{#available-metrics}

次の表に、Zilliz Cloud で利用可能なメトリクスと、そのタイプ、説明、関連するラベルを示します。コレクション単位のメトリクスは `collection_name` および `db_name` ラベルとともに返され、コレクションごとに個別の時系列が生成されます。クラスター専用のメトリクスは、クラスターごとに 1 つの系列として返されます。

| メトリクス名 | タイプ | 説明 | ラベル |
| --- | --- | --- | --- |
| `zilliz_cluster_computation` | Gauge | 現在の計算容量の使用率です。 | `cluster_id`, `org_id`, `project_id` |
| `zilliz_cluster_capacity` | Gauge | 現在のストレージ容量の使用率です。 | `cluster_id`, `org_id`, `project_id` |
| `zilliz_storage_bytes` | Gauge | 使用されている合計ストレージ容量です。 | `cluster_id`, `org_id`, `project_id` |
| `zilliz_cluster_write_capacity` | Gauge | 現在の書き込みスループットです。 | `cluster_id`, `org_id`, `project_id` |
| `zilliz_requests_total` | Counter | 処理されたリクエストの総数です。 | `cluster_id`, `org_id`, `project_id`, `request_type`, `status`, `collection_name`, `db_name` |
| `zilliz_request_vectors_total` | Counter | すべてのリクエストで操作されたベクトルの総数です。 | `cluster_id`, `org_id`, `project_id`, `request_type`, `collection_name`, `db_name` |
| `zilliz_request_duration_seconds_bucket` | Histogram | 処理されたリクエストのレイテンシ分布です。 | `cluster_id`, `org_id`, `project_id`, `request_type`, `collection_name`, `db_name` |
| `zilliz_slow_queries_total` | Counter | レイテンシしきい値を超えたクエリの数です。 | `cluster_id`, `org_id`, `project_id` |
| `zilliz_entities` | Gauge | 保存されているエンティティの総数です。 | `cluster_id`, `org_id`, `project_id`, `collection_name`, `db_name` |
| `zilliz_loaded_entities` | Gauge | 現在メモリにロードされているエンティティの数です。 | `cluster_id`, `org_id`, `project_id`, `collection_name`, `db_name` |
| `zilliz_collections` | Gauge | コレクションの総数です。 | `cluster_id`, `org_id`, `project_id` |
| `zilliz_unloaded_collections` | Gauge | アンロードされたコレクションの数です。 | `cluster_id`, `org_id`, `project_id` |

## Prometheus クエリの例\{#example-prometheus-queries}

Prometheus を使用して Zilliz Cloud メトリクスを分析するためのクエリ例を次に示します。

- 挿入 QPS を計算する

    ```plaintext
    rate(zilliz_requests_total{cluster_id='in01-xxxxx',request_type='insert'}[$__rate_interval])
    ```

- 挿入 VPS を計算する

    ```plaintext
    rate(zilliz_request_vectors_total{cluster_id='in01-xxxxx',request_type='insert'}[$__rate_interval])
    ```

- 挿入レイテンシの 70 パーセンタイルを計算する

    ```plaintext
    histogram_quantile(
        0.70,
        sum(
            rate(zilliz_request_duration_seconds_bucket{cluster_id='in01-xxxxx',request_type='insert'}[$__rate_interval])
        ) by (le)
    )
    ```

- 挿入リクエストの失敗率を計算する

    ```plaintext
    rate(zilliz_requests_total{cluster_id=?,status!='success'}[$__rate_interval])
    /
    rate(zilliz_requests_total{cluster_id=?}[$__rate_interval])
    ```

- 1 分あたりのスロークエリ数を計算する

    ```plaintext
    sum(increase(zilliz_slow_queries_total{cluster_id=?}[1m]))
    ```

- 5 分あたりのスロークエリ数を計算する

    ```plaintext
    sum(increase(zilliz_slow_queries_total{cluster_id=?}[5m]))
    ```
