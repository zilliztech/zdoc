---
title: "リリースノート（2024年9月4日） | Cloud"
slug: /release-notes-2100
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "今回のリリースでは、Zilliz Cloud にいくつかの重要なアップデートが加えられています。まず、自動スケーリングを提供し、最大 50 倍のコスト削減を可能にする Zilliz Cloud Serverless が GA となりました。Milvus 2.4 の機能が GA となり、スパースベクトル、マルチベクトルのハイブリッド検索、ファジーマッチング対応の転置インデックスなどの機能が導入されました。今回のリリースには、パブリックプレビュー版のマルチレプリカ機能も含まれており、複数のアベイラビリティゾーン（AZ）のレプリカにワークロードを分散することで、クエリのスループットと可用性を向上できます。さらに、Zilliz Cloud の新しい Migration Service は、オープンソース Milvus、pgvector、Elasticsearch からの移行をサポートし、Zilliz Cloud 内での組織内および組織間のデータ移行を可能にします。バックアップ、リストア、移行、ジョブ管理用に拡張された RESTful API により、ユーザーは自動化された運用ワークフローを構築できます。その他の機能強化には、Project Read-only Role のサポートと、クラスターおよびスナップショットの名前変更機能が含まれています。 | Cloud"
type: origin
displayed_sidebar: releasesSidebar
token: cloud-release-notes-2100
sidebar_label: "2024年9月4日"
sidebar_position: 24
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/release-notes-2100/source.md"

---

# リリースノート（2024年9月4日）

今回のリリースでは、Zilliz Cloud にいくつかの重要なアップデートが加えられています。まず、**Zilliz Cloud Serverless の GA** により、自動スケーリングを提供し、最大 50 倍のコスト削減が可能になりました。**Milvus 2.4 の機能**が GA となり、スパースベクトル、マルチベクトルのハイブリッド検索、ファジーマッチング対応の転置インデックスなどの機能が導入されました。今回のリリースには、パブリックプレビュー版の**マルチレプリカ機能**も含まれており、複数のアベイラビリティゾーン（AZ）のレプリカにワークロードを分散することで、クエリのスループットと可用性を向上できます。さらに、Zilliz Cloud の新しい **Migration Service** は、オープンソース Milvus、pgvector、Elasticsearch からの移行をサポートし、Zilliz Cloud 内での組織内および組織間のデータ移行を可能にします。バックアップ、リストア、移行、ジョブ管理用に拡張された **RESTful API** により、ユーザーは自動化された運用ワークフローを構築できます。その他の機能強化として、Project Read-only ロールのサポートと、クラスターおよびスナップショットの名前変更機能が含まれています。

### Milvus 互換性\{#milvus-compatibility}

このリリースは **Milvus 2.4.x** と互換性があります。

### Serverless の GA\{#serverless-ga}

1 年間の改善を経て、Zilliz Cloud Serverless が一般提供されるようになりました。GenAI アプリケーション向けの手間のかからない Serverless ベクトルデータベースとして設計された Zilliz Cloud Serverless は、アプリの需要に応じて自動的にスケーリングし、最大 50 倍のコスト削減を実現します。そのコスト効率は、DRAM、SSD、オブジェクトストレージ間でデータ配置を最適化する階層型ストレージシステムによって実現され、アクティブなデータへの迅速なアクセスを確保しながら、使用頻度の低いデータのコストを削減します。これらはすべて、手動による介入なしで行われます。

Dedicated クラスターとは異なり、Serverless サービスでは使用した分だけ料金が発生するため、アイドル状態のサーバーのコストを排除できます。便利な移行機能により、オープンソース Milvus から Zilliz Cloud Serverless へ、または Serverless から Dedicated クラスターへと、変化するニーズに合わせてデータを簡単に移行できます。

[詳細を確認するか、無料トライアルをお試しください。](https://zilliz.com/serverless)

### Zilliz Cloud における Milvus 2.4.x 新機能の GA\{#milvus-24x-new-features-ga-on-zilliz-cloud}

Milvus 2.4 には、RAG やマルチモーダルデータ検索に役立つ実用的な機能が多数用意されています。これらの新機能を試す場合は、クラスターを Public Preview に更新できます。Milvus 2.4 はまだ安定版に達していないため、本番環境で Milvus 2.4 の機能を採用する際は注意してください。

#### スパースベクトル\{#sparse-vector}

スパースベクトルは、非ゼロの次元がごく少数である一方、次元数が密ベクトルより数桁多くなる傾向がある点で、密ベクトルとは異なります。この機能は、用語ベースの性質により解釈性が向上し、特定の分野ではより効果を発揮する可能性があります。SPLADEv2/BGE-M3 などの学習済みスパースモデルは、一般的な第 1 段階のランキングタスクに非常に有用であることが確認されています。この新機能の主なユースケースは、SPLADEv2/BGE-M3 などのニューラルモデルや BM25 アルゴリズムなどの統計モデルによって生成されたスパースベクトルに対して、効率的な近似セマンティック最近傍検索を可能にすることです。Zilliz Cloud は現在、スパースベクトルの効果的かつ高性能なストレージ、インデックス作成、検索（MIPS、Maximum Inner Product Search）をサポートしています。

サンプルコードは [hello_sparse.py](https://github.com/milvus-io/pymilvus/blob/2.4/examples/hello_sparse.py) にあります。

#### マルチベクトルとハイブリッド検索\{#multi-vector-and-hybrid-search}

マルチベクトルのサポートは、マルチモデルのデータ処理や、密ベクトルとスパースベクトルの組み合わせを必要とするアプリケーションの基盤となります。マルチベクトルのサポートにより、次のことができるようになりました。

- 複数のモデルから生成された、非構造化テキスト、画像、音声サンプルのベクトル埋め込みを保存できます。

- 各エンティティが持つ複数のベクトルを含む ANN 検索を実行できます。

- 異なる埋め込みモデルに重みを割り当てて、検索戦略をカスタマイズできます。

- さまざまな埋め込みモデルを試して、最適なモデルの組み合わせを見つけることができます。

マルチベクトルのサポートにより、コレクション内の FLOAT_VECTOR や SPARSE_FLOAT_VECTOR など、異なる型の複数のベクトルフィールドに対して、保存、インデックス作成、再ランキング戦略の適用が可能になります。現在、**Reciprocal Rank Fusion（RRF）** と **Average Weighted Scoring** という2つの再ランキング戦略を利用できます。どちらの戦略も、異なるベクトルフィールドからの検索結果を1つの結果セットに統合します。RRF は元のランキングにおける項目の位置を考慮し、複数のリストで上位にランクされる項目をより重要視するとともに、異なるベクトルフィールドに一貫して出現するエンティティを優先します。Average Weighted Scoring は、各ベクトルフィールドの検索結果に重みを割り当て、最終的な結果セットにおける重要度を決定します。

サンプルコードは [hybrid_search.py](https://github.com/milvus-io/pymilvus/blob/2.4/examples/hybrid_search.py) にあります。

#### メタデータフィルタリングと部分文字列マッチングの改善\{#improved-metadata-filtering-and-substring-matching}

今回のリリースでは、メタデータフィルタリングに 2 つの重要な改善を加えました。まず、新しいスカラー転置インデックスを導入することで、スカラーデータ型のフィルタリング性能を向上させました。次に、メタデータフィルタリング時の部分文字列マッチングのサポートを拡張しました。

以前の Milvus リリースでは、メタデータフィルタリングはメモリベースのバイナリ検索インデックスと Marisa Trie インデックスで実装されていました。これらの方式はメモリを大量に消費します。Zilliz Cloud の最新リリースでは、すべての数値型と文字列型に適用できる Tantivy ベースの転置インデックスを採用しています。この新しいインデックスは、文字列に対するスカラークエリの性能を 10 倍に向上させます。また、内部インデックス構造にデータ圧縮とメモリマップドストレージ（MMap）メカニズムを適用することで、メモリ使用量も削減します。サンプルコードは [inverted_index_example.py](https://github.com/milvus-io/pymilvus/blob/2.4/examples/inverted_index_example.py) にあります。

このリリースでは、プレフィックス、インフィックス、ポストフィックス、ワイルドカードパターンなど、より柔軟な文字列マッチングのサポートも追加されています。

#### グループ化検索\{#grouping-search}

特定のスカラーフィールドの値で検索結果を集計できるようになりました。これは、ドキュメントのチャンクを取得したり、検索クエリに関連する一意のドキュメント ID を返したりする RAG で役立ちます。各ドキュメントが複数のチャンクに分割され、各チャンクがベクトル埋め込みで表されるドキュメントのコレクションを想定すると、`search()` 操作で `group_by_field` 引数を使用して結果をドキュメント ID でグループ化できるため、意味的に関連するチャンクを検索しながら、関連ドキュメントのリストを見つけることができます。

サンプルコードは [example_group_by.py](https://github.com/milvus-io/pymilvus/blob/2.4/examples/example_group_by.py) にあります。

#### Float16 および BFloat ベクトルデータ型\{#float16-and-bfloat-vector-datatype}

機械学習やニューラルネットワークでは、Float16 や BFloat などの半精度データ型がよく使用されます。これらのデータ型は、精度の低下と引き換えに、クエリ効率を向上させ、メモリ使用量を削減できます。今回のリリースにより、Zilliz Cloud はベクトルフィールドでこれらのデータ型をサポートするようになりました。

サンプルコードは [float16_example.py](https://github.com/milvus-io/pymilvus/blob/2.4/examples/float16_example.py) および [bfloat16_example.py](https://github.com/milvus-io/pymilvus/blob/2.4/examples/bfloat16_example.py) にあります。

### マルチレプリカ\{#multi-replica}

Zilliz Cloud でマルチレプリカを利用できるようになり、クラスターレベルでのレプリケーションによってクエリのスループットと可用性の両方を向上できます。

- **クエリパフォーマンスの向上**: 高い 1 秒あたりのクエリ数（QPS）を必要とするユーザーの場合、マルチレプリカによってクエリワークロードをレプリカ間で分散できます。この並列処理により、全体的なスループットが向上し、レイテンシが削減され、クエリ負荷の高いアプリケーションの効率が改善されます。ほとんどの場合、レプリカを追加するにつれて、全体的な QPS を線形に向上させることができます。

- **可用性の強化**: マルチレプリカは、複数のアベイラビリティゾーン（AZ）にレプリカを分散することで可用性を強化します。この構成により、AZ に障害が発生した場合でもデータへの継続的なアクセスが確保され、ミッションクリティカルなアプリケーションの信頼性が向上します。

現在、マルチレプリカ機能はパブリックプレビュー中であり、Enterprise プランで利用できます。詳細は、[クラスタースケーリングの計画](/docs/plan-cluster-scaling) を参照してください。

### Migration Service\{#migration-service}

Zilliz Cloud は、包括的な Migration Service を提供するようになり、ユーザーは移行タスクを簡単に完了できます。現在、次の 3 種類の移行をサポートしています。

- オープンソース Milvus から Zilliz Cloud へ移行します。移行先には、Free プランのインスタンス、Serverless インスタンス、Dedicated クラスターを指定できます。詳細は、[Milvus から Zilliz Cloud への移行](/docs/migrate-from-milvus) を参照してください。

- 他のオープンソースデータベースから Zilliz Cloud へ移行します。現在は pgvector および Elasticsearch からの移行をサポートしています。移行先には、Free プランのインスタンス、Serverless インスタンス、Dedicated クラスターを指定できます。詳細は、[Elasticsearch から Zilliz Cloud への移行](/docs/migrate-from-elasticsearch) および [pgvector から Zilliz Cloud への移行](/docs/migrate-from-pgvector) を参照してください。

- Zilliz Cloud 内のデータを移行します。組織内および組織間のデータ移行をサポートしています。詳細は、[クラスター間の移行](/docs/offline-migration) を参照してください。

### バックアップ/Restore/Migration/Jobs RESTful API\{#backuprestoremigrationjobs-restful-api}

このアップデートにより、Zilliz Cloud はコントロールプレーン API を拡張し、バックアップ、リストア、移行、ジョブ管理をサポートする新機能を導入しました。

これらの RESTful API により、ユーザーは独自の自動化された運用ワークフローを構築でき、データ管理とメンテナンスのプロセスに対する柔軟性と制御を高めることができます。

[API の詳細をご確認ください。](/reference/restful)

### その他の機能強化\{#other-enhancements}

このリリースには、一連の機能強化も含まれています。

- [Project Read-only Role](/docs/manage-platform-roles) のサポート

- クラスターとスナップショットの名前変更のサポート
