---
title: "FAQ: クラスター | Cloud"
slug: /faq-cluster
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このトピックでは、Zilliz Cloud クラスターの使用中に発生する可能性がある問題と、その解決方法を一覧で説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-faq-cluster
sidebar_label: "FAQ: クラスター"
sidebar_position: 4
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/faq-cluster/source.md"

---

# FAQ: クラスター

このトピックでは、Zilliz Cloud クラスターの使用中に発生する可能性がある問題と、その解決方法を一覧で説明します。

## 目次\{#contents}


- [無料クラスターの容量はどれくらいですか？](#what-is-the-capacity-of-a-free-cluster)
- [エラー "quota exceeded\[reason=disk quota exceeded, please allocate more resources" が発生した場合はどうすればよいですか？](#what-can-i-do-if-i-receive-the-error-quota-exceededreasondisk-quota-exceeded-please-allocate-more-resources)
- [Dedicated クラスターの作成後にクラスタータイプを変更できますか？](#can-i-change-the-cluster-type-after-my-dedicated-cluster-is-created)
- [プロジェクトの作成後にクラウドリージョンを変更できますか？](#can-i-change-the-cloud-region-of-my-project-after-it-is-created)
- [ベクトルデータベースのクエリ CU をスケールダウンするにはどうすればよいですか？](#how-can-i-scale-down-the-query-cus-of-my-vector-database)
- [Zilliz Cloud への接続時に接続タイムアウトエラーが発生した場合はどうすればよいですか？](#how-can-i-deal-with-a-connection-timeout-error-when-i-attempt-to-connect-to-zilliz-cloud)
- [クラスターの作成後にクラスターに接続できないのはなぜですか？](#why-cant-i-connect-to-the-cluster-after-the-cluster-is-created)
- [Node.js SDK を使用して Zilliz Cloud に接続できない場合はどうすればよいですか？](#what-can-i-do-if-i-cannot-connect-to-zilliz-cloud-with-nodejs-sdk)
- [非アクティブなクラスターはどうなりますか？](#what-happens-to-my-inactive-clusters)
- [クラスターを一時停止すると料金が発生しますか？](#will-i-be-charged-if-i-suspend-my-cluster)
- [接続エンドポイントを取得するにはどうすればよいですか？](#how-to-obtain-a-connection-endpoint)
- [Zilliz Cloud を Attu に接続できますか？](#can-i-connect-zilliz-cloud-to-attu)



## よくある質問\{#faqs}


### 無料クラスターの容量はどれくらいですか？\{#what-is-the-capacity-of-a-free-cluster}

一般的に、無料クラスターは 100 万個の 768 次元ベクトルを処理できます。ただし、実際の容量はスキーマによって異なります。

データが無料クラスターの最大容量を超える場合は、[アップグレード](/docs/select-zilliz-cloud-service-plans) して Serverless または Dedicated のデプロイオプションで新しいクラスターを作成し、そこへ[データを移行](/docs/offline-migration)してください。クラスターの容量の詳細については、[適切な CU の選択](/docs/cu-types-explained) を参照してください。


### エラー "quota exceeded\[reason=disk quota exceeded, please allocate more resources" が発生した場合はどうすればよいですか？\{#what-can-i-do-if-i-receive-the-error-quota-exceededreasondisk-quota-exceeded-please-allocate-more-resources}


データの挿入またはアップサート時に、データがベクトルデータベースの CU 容量を超えるため、このエラーが発生します。無料クラスターは 100 万個の 768 次元ベクトルを処理できます。Dedicated クラスターの容量は、[クラスタータイプと CU サイズ](/docs/cu-types-explained)によって異なります。



この問題を解決するには、次の手順に従ってください。


- 無料クラスターを使用している場合は、[アップグレード](/docs/manage-cluster) して Serverless または Dedicated のデプロイオプションを選択してください。

- Dedicated クラスターを使用している場合は、CU サイズを増やして[クラスターをスケールアップ](/docs/auto-scaling)してください。

### Dedicated クラスターの作成後にクラスタータイプを変更できますか？\{#can-i-change-the-cluster-type-after-my-dedicated-cluster-is-created}

はい。クラスタータイプを変更するには、次の手順に従う必要があります。

1. 目的のクラスタータイプで新しいベクトルデータベースを作成します。[計算ツール](https://zilliz.com/pricing#calculator) を使用して、この新しいベクトルデータベースのクエリ CU を決定します。

1. 現在のベクトルデータベースから、作成したばかりの新しいクラスターに[データを移行](/docs/offline-migration)します。または、[お問い合わせ](https://support.zilliz.com/hc/en-us)いただき、クラスター間のデータ移行を当社に任せることもできます。お問い合わせの際は、ソースクラスターとターゲットクラスターを指定してください。

### プロジェクトの作成後にクラウドリージョンを変更できますか？\{#can-i-change-the-cloud-region-of-my-project-after-it-is-created}

いいえ。プロジェクトのリージョンは、プロジェクトの作成後は変更できません。別のリージョンを使用するには、新しいプロジェクトを作成してください。詳細は、[プロジェクトの管理](/docs/manage-projects) を参照してください。



### ベクトルデータベースのクエリ CU をスケールダウンするにはどうすればよいですか？\{#how-can-i-scale-down-the-query-cus-of-my-vector-database}


はい。ベクトルデータベースのクエリ CU をスケールダウンするには、[Zilliz Cloud コンソール](https://cloud.zilliz.com/signup) の **Summary** セクションに移動し、**Query CU** の横にある **Scale** をクリックします。するとスケーリングページが開き、クエリ CU 数を増減できます。ベクトルデータベースをスケールダウンする前に、新しいクエリ CU 数でデータ量とワークロード容量を処理できることを確認してください。

詳細については、[クラスタースケーリングの計画](/docs/plan-cluster-scaling) を参照してください。



### Zilliz Cloud への接続時に接続タイムアウトエラーが発生した場合はどうすればよいですか？\{#how-can-i-deal-with-a-connection-timeout-error-when-i-attempt-to-connect-to-zilliz-cloud}

Zilliz Cloud クラスターへの接続を確立するには、関連するいくつかのパラメーターを指定する必要があります。たとえば、PyMilvus SDK の connect メソッドは次のように使用できます。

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

接続タイムアウトエラーは、次のシナリオで発生する可能性があります。

- ネットワーク状態が不良

    ネットワーク状態が不良の場合は、connect 操作のタイムアウト時間を長くすることをお勧めします。上記のコードでは、`timeout` は `30` 秒に設定されています。これは、リクエストの送信後 30 秒以内に応答を受信しない場合、connect 操作がタイムアウトすることを意味します。

- 接続パラメーターが正しくない

    Zilliz Cloud クラスターでは TLS が有効になっているため、クラスターに正常に接続するには、上記の例に示すように、接続パラメーターに `secure` を含めて `true` に設定してください。これを行わないと、接続に失敗し、タイムアウトエラーが表示される可能性があります。


- ローカル IP アドレスがホワイトリストに登録されていない

    クラスターへの接続を試みる場合は、VPN/Proxy 接続をオフにし、パブリック IP アドレスを取得し（プライベート IP アドレスは使用できません）、その IP アドレスを接続先クラスターのホワイトリストに追加していることも確認する必要があります。



### クラスターの作成後にクラスターに接続できないのはなぜですか？\{#why-cant-i-connect-to-the-cluster-after-the-cluster-is-created}

次の手順で問題を特定できます。

1. クラスターのステータスが RUNNING であることを確認します。クラスターの作成中、削除中、または IP ホワイトリストの更新中は、クラスターに接続できません。

1. 接続に使用する IP アドレスが IP ホワイトリストに含まれていることを確認します。

1. クラスターエンドポイント URI のポートが正しいことを確認します。Zilliz Cloud Web コンソールからエンドポイント URI をコピーしてください。次の表に、さまざまなクラウドプロバイダーにデプロイされたクラスターのポートを示します。

    | **クラウドプロバイダー** | **ポート** |
    | --- | --- |
    | AWS | 19530 - 19550 |
    | Google Cloud | 443 |
    | Azure | 19530 |

1. `telnet in01-(uuid).(region).vectordb.zillizcloud.com port-number` を実行して、ポートの接続をテストします。

上記のすべての手順を実行しても問題が解決しない場合は、[リクエストを送信](https://support.zilliz.com/hc/en-us)してください。

### Node.js SDK を使用して Zilliz Cloud に接続できない場合はどうすればよいですか？\{#what-can-i-do-if-i-cannot-connect-to-zilliz-cloud-with-nodejs-sdk}

Node.js SDK を使用して Zilliz Cloud に接続できない場合は、次のことを試してください。

1. 最新バージョンの [Node.js SDK](https://github.com/milvus-io/milvus-sdk-node) がインストールされていることを確認します。

1. クライアントが正しく初期化されていることを確認します。

    ```javascript
    import { MilvusClient } from '@zilliz/milvus2-sdk-node';

    const client = new MilvusClient('https://your-db-address-with-port', true, 'your-db-user', 'your-db-pasword');
    ```

1. クラスターのエンドポイントとトークンが正しいことを確認します。クラスターエンドポイントには `https://` プロトコルを含めてください。

1. クラスターエンドポイント URI のポートが正しいことを確認します。Zilliz Cloud Web コンソールからエンドポイント URI をコピーしてください。次の表に、さまざまなクラウドプロバイダーにデプロイされたクラスターのポートを示します。

    | **クラウドプロバイダー** | **ポート** |
    | --- | --- |
    | AWS | 19530 - 19550 |
    | Google Cloud | 443 |
    | Azure | 19530 |

1. IP アドレスがクラスター設定のホワイトリストに登録されている必要があります。


### 非アクティブなクラスターはどうなりますか？\{#what-happens-to-my-inactive-clusters}

無料クラスターは、7 日間使用されない状態が続くと、通知のうえ自動的に一時停止されます。必要に応じていつでも再開できます。ただし、Dedicated クラスターは、長期間使用されなくても自動的には一時停止されません。コストを節約するため、Dedicated クラスターを手動で一時停止することをお勧めします。


### クラスターを一時停止すると料金が発生しますか？\{#will-i-be-charged-if-i-suspend-my-cluster}

クラスターが一時停止されている場合、課金されるのはストレージのみで、コンピューティングは課金されません。ストレージコストの詳細は、[料金](https://zilliz.com/pricing) を参照してください。


### 接続エンドポイントを取得するにはどうすればよいですか？\{#how-to-obtain-a-connection-endpoint}

Zilliz Cloud Web コンソールからエンドポイントを取得できます。使用するエンドポイントの種類の詳細については、[Serving クラスターへの接続](/docs/connect-to-serving-cluster) および [Lake-Search 向けの接続](/docs/connect-for-lake-search) を参照してください。

### Zilliz Cloud を Attu に接続できますか？\{#can-i-connect-zilliz-cloud-to-attu}

はい。[Attu](https://github.com/zilliztech/attu) は、Milvus および Zilliz Cloud 向けのオープンソースのビジュアル管理ツールです。Docker コンテナまたはデスクトップアプリとして実行できます。接続するには、Attu のログインページで Zilliz Cloud の **public endpoint** と **API key**（または username:password 形式のクラスター認証情報）を指定します。
