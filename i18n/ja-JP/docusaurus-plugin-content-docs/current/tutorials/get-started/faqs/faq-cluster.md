---
title: "FAQ: クラスター | Cloud"
slug: /faq-cluster
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このトピックでは、Zilliz Cloud クラスターの使用中に発生する可能性がある問題と、その解決策について説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-faq-cluster
sidebar_label: "FAQ: クラスター"
sidebar_position: 4
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/faq-cluster/source.md"

---

# FAQ: クラスター

このトピックでは、Zilliz Cloud クラスターの使用中に発生する可能性がある問題と、その解決策について説明します。

## 目次\{#contents}


- [無料クラスターの容量はどれくらいですか？](#what-is-the-capacity-of-a-free-cluster)
- [エラー「quota exceeded\[reason=disk quota exceeded, please allocate more resources」が表示された場合はどうすればよいですか？](#what-can-i-do-if-i-receive-the-error-quota-exceededreasondisk-quota-exceeded-please-allocate-more-resources)
- [Dedicated クラスターの作成後にクラスタータイプを変更できますか？](#can-i-change-the-cluster-type-after-my-dedicated-cluster-is-created)
- [プロジェクトの作成後にクラウドリージョンを変更できますか？](#can-i-change-the-cloud-region-of-my-project-after-it-is-created)
- [ベクトルデータベースのクエリ CU をスケールダウンするにはどうすればよいですか？](#how-can-i-scale-down-the-query-cus-of-my-vector-database)
- [Zilliz Cloud への接続時に接続タイムアウトエラーが発生した場合はどう対処すればよいですか？](#how-can-i-deal-with-a-connection-timeout-error-when-i-attempt-to-connect-to-zilliz-cloud)
- [クラスターの作成後にクラスターに接続できないのはなぜですか？](#why-cant-i-connect-to-the-cluster-after-the-cluster-is-created)
- [Node.js SDK で Zilliz Cloud に接続できない場合はどうすればよいですか？](#what-can-i-do-if-i-cannot-connect-to-zilliz-cloud-with-nodejs-sdk)
- [非アクティブなクラスターはどうなりますか？](#what-happens-to-my-inactive-clusters)
- [クラスターを一時停止すると料金が発生しますか？](#will-i-be-charged-if-i-suspend-my-cluster)
- [接続エンドポイントを取得するにはどうすればよいですか？](#how-to-obtain-a-connection-endpoint)
- [Zilliz Cloud を Attu に接続できますか？](#can-i-connect-zilliz-cloud-to-attu)



## FAQ\{#faqs}


### 無料クラスターの容量はどれくらいですか？\{#what-is-the-capacity-of-a-free-cluster}

一般的に、無料クラスターは 100 万個の 768 次元ベクトルを処理できます。ただし、実際の容量はスキーマによって異なります。

データが無料クラスターの最大容量を超える場合は、Serverless または Dedicated のデプロイオプションに[アップグレード](/docs/select-zilliz-cloud-service-plans)して新しいクラスターを作成し、そこへ[データを移行](/docs/offline-migration)してください。クラスターの容量の詳細については、[適切な CU の選択](/docs/cu-types-explained) を参照してください。


### エラー「quota exceeded\[reason=disk quota exceeded, please allocate more resources」が表示された場合はどうすればよいですか？\{#what-can-i-do-if-i-receive-the-error-quota-exceededreasondisk-quota-exceeded-please-allocate-more-resources}


データの挿入またはアップサート時に、データがベクトルデータベースの CU 容量を超えているため、このエラーが表示されます。無料クラスターは 100 万個の 768 次元ベクトルを処理できます。Dedicated クラスターの容量は、[クラスタータイプと CU サイズ](/docs/cu-types-explained) によって異なります。



この問題を解決するには、以下の手順に従ってください。


- 無料クラスターを使用している場合は、Serverless または Dedicated のデプロイオプションに[アップグレード](/docs/manage-cluster)してください。

- Dedicated クラスターを使用している場合は、CU サイズを増やして[クラスターをスケールアップ](/docs/auto-scaling)してください。

### Dedicated クラスターの作成後にクラスタータイプを変更できますか？\{#can-i-change-the-cluster-type-after-my-dedicated-cluster-is-created}

はい。クラスタータイプを変更するには、以下の手順に従ってください。

1. 目的のクラスタータイプを指定して新しいベクトルデータベースを作成します。[計算ツール](https://zilliz.com/pricing#calculator) を使用して、この新しいベクトルデータベースのクエリ CU を決定します。

1. 現在のベクトルデータベースから、作成した新しいクラスターへ[データを移行](/docs/offline-migration)します。または、[お問い合わせ](https://support.zilliz.com/hc/en-us)いただければ、クラスター間のデータ移行を弊社で対応します。お問い合わせの際は、ソースクラスターとターゲットクラスターを明記してください。

### プロジェクトの作成後にクラウドリージョンを変更できますか？\{#can-i-change-the-cloud-region-of-my-project-after-it-is-created}

いいえ。プロジェクトの作成後にプロジェクトのリージョンを変更することはできません。別のリージョンを使用するには、新しいプロジェクトを作成してください。詳細については、[プロジェクトの管理](/docs/manage-projects) を参照してください。



### ベクトルデータベースのクエリ CU をスケールダウンするにはどうすればよいですか？\{#how-can-i-scale-down-the-query-cus-of-my-vector-database}


はい。ベクトルデータベースのクエリ CU をスケールダウンするには、[Zilliz Cloud コンソール](https://cloud.zilliz.com/signup) の **Summary** セクションに移動し、**Query CU** の横にある **Scale** をクリックします。スケーリングページが開き、クエリ CU の数を増減できます。ベクトルデータベースをスケールダウンする前に、新しいクエリ CU 数がデータ量とワークロード容量に対応できることを確認してください。

詳細については、[クラスタースケーリングの計画](/docs/plan-cluster-scaling) を参照してください。



### Zilliz Cloud への接続時に接続タイムアウトエラーが発生した場合はどう対処すればよいですか？\{#how-can-i-deal-with-a-connection-timeout-error-when-i-attempt-to-connect-to-zilliz-cloud}

Zilliz Cloud クラスターへの接続を確立するには、いくつかの関連パラメーターを指定する必要があります。たとえば、PyMilvus SDK の connect メソッドは次のように使用できます。

```python
from pymilvus import Connections

conn = Connections.connect(
        alias=ALIAS,
        host=HOST,
        port=PORT,
        user=USER,
        password=PASSWORD,
        timeout=30,
        secure=True
)
```

接続タイムアウトエラーは、以下のシナリオで発生する可能性があります。

- ネットワーク状態の不良

    ネットワーク状態の不良に対処するには、connect 操作のタイムアウト時間を長くすることをお勧めします。上記のコードでは、`timeout` が `30` 秒に設定されています。これは、リクエストの送信後 30 秒以内に応答を受信しない場合、connect 操作がタイムアウトすることを意味します。

- 接続パラメーターの誤り

    Zilliz Cloud クラスターでは TLS が有効になっているため、クラスターに正常に接続するには、上記の例に示すように、接続パラメーターに `secure` を含めて `true` に設定してください。これを行わないと、接続に失敗し、タイムアウトエラーのプロンプトが表示される可能性があります。


- ホワイトリストに登録されていないローカル IP アドレス

    クラスターへの接続を試みる場合は、VPN/Proxy 接続をオフにし、パブリック IP アドレスを取得し（プライベート IP アドレスは使用できません）、その IP アドレスを接続するクラスターのホワイトリストに追加していることも確認してください。



### クラスターの作成後にクラスターに接続できないのはなぜですか？\{#why-cant-i-connect-to-the-cluster-after-the-cluster-is-created}

問題を特定するには、以下の手順に従ってください。

1. クラスターのステータスが RUNNING かどうかを確認します。クラスターの作成中、削除中、または IP ホワイトリストの更新中は、クラスターに接続できません。

1. 接続に使用する IP アドレスが IP ホワイトリストに含まれているか確認します。

1. クラスターエンドポイント URI のポートが正しいか確認します。必ず Zilliz Cloud Web コンソールからエンドポイント URI をコピーしてください。以下の表に、さまざまなクラウドプロバイダーにデプロイされたクラスターのポートを示します。

    | **クラウドプロバイダー** | **ポート** |
    | --- | --- |
    | AWS | 19530 - 19550 |
    | Google Cloud | 443 |
    | Azure | 19530 |

1. 次のコマンドを実行して、ポートの接続をテストします：`telnet in01-(uuid).(region).vectordb.zillizcloud.com port-number`。

上記のすべての手順を試しても問題が解決しない場合は、[リクエストを送信](https://support.zilliz.com/hc/en-us)してください。

### Node.js SDK で Zilliz Cloud に接続できない場合はどうすればよいですか？\{#what-can-i-do-if-i-cannot-connect-to-zilliz-cloud-with-nodejs-sdk}

Node.js SDK で Zilliz Cloud に接続できない場合は、以下を試してください。

1. 最新バージョンの [Node.js SDK](https://github.com/milvus-io/milvus-sdk-node) をインストールしていることを確認します。

1. クライアントを正しく初期化していることを確認します。

    ```javascript
    import { MilvusClient } from '@zilliz/milvus2-sdk-node';

    const client = new MilvusClient('https://your-db-address-with-port', true, 'your-db-user', 'your-db-pasword');
    ```

1. クラスターのエンドポイントとトークンが正しいことを確認します。クラスターエンドポイントには、プロトコル `https://` を含めてください。

1. クラスターエンドポイント URI のポートが正しいか確認します。必ず Zilliz Cloud Web コンソールからエンドポイント URI をコピーしてください。以下の表に、さまざまなクラウドプロバイダーにデプロイされたクラスターのポートを示します。

    | **クラウドプロバイダー** | **ポート** |
    | --- | --- |
    | AWS | 19530 - 19550 |
    | Google Cloud | 443 |
    | Azure | 19530 |

1. IP アドレスがクラスター設定のホワイトリストに登録されている必要があります。


### 非アクティブなクラスターはどうなりますか？\{#what-happens-to-my-inactive-clusters}

無料クラスターは、7 日間非アクティブな状態が続くと、通知のうえで自動的に一時停止されます。必要に応じていつでもクラスターを再開できます。ただし、Dedicated クラスターは長期間非アクティブであっても自動的に一時停止されません。コストを削減するには、Dedicated クラスターを手動で一時停止することをお勧めします。


### クラスターを一時停止すると料金が発生しますか？\{#will-i-be-charged-if-i-suspend-my-cluster}

クラスターが一時停止されている間は、コンピューティングではなくストレージに対してのみ料金が発生します。ストレージコストの詳細については、[料金](https://zilliz.com/pricing) を参照してください。


### 接続エンドポイントを取得するにはどうすればよいですか？\{#how-to-obtain-a-connection-endpoint}

Zilliz Cloud Web コンソールからエンドポイントを取得できます。使用するエンドポイントの種類の詳細については、[サービングクラスターへの接続](/docs/connect-to-serving-cluster) および [Lake-Search への接続](/docs/connect-for-lake-search) を参照してください。

### Zilliz Cloud を Attu に接続できますか？\{#can-i-connect-zilliz-cloud-to-attu}

はい。[Attu](https://github.com/zilliztech/attu) は、Milvus および Zilliz Cloud 向けのオープンソースのビジュアル管理ツールです。Docker コンテナまたはデスクトップアプリとして実行できます。接続するには、Attu のログインページで、Zilliz Cloud の **パブリックエンドポイント** と **API キー**（または username:password 形式のクラスター認証情報）を指定してください。
