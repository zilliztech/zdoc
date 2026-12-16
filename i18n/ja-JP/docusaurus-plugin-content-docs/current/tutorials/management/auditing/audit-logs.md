---
title: "VectorDB 監査ログ | Cloud"
slug: /audit-logs
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "VectorDB 監査ログを使用して、検索、クエリ、コレクション、インデックス、データの変更など、クラスターに対する操作を調査します。これらのログを保持用にオブジェクトストレージへ、またはログシステムで処理するために HTTPS エンドポイントへ転送します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-audit-logs
sidebar_label: "VectorDB 監査ログ"
sidebar_position: 14
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/audit-logs/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# VectorDB 監査ログ

VectorDB 監査ログを使用して、検索、クエリ、コレクション、インデックス、データの変更など、クラスターに対する操作を調査します。これらのログは、保持のためにオブジェクトストレージへ、またはログシステムでの処理のために HTTPS エンドポイントへ転送します。

クラスターのバックアップ、復元、移行などの管理アクティビティについては、[プラットフォーム監査ログ](./view-activities) を参照してください。

## 事前準備\{#before-you-start}

- Enterprise プラン以上の Dedicated クラスターを使用すること。

- **Organization Owner** または **Project Admin** としてサインインし、クラスターの監査ログ設定を管理できるよう、クラスターが実行中であることを確認すること。

- 監査ログとアクセスログはクラスターで同時に有効化できないため、どちらを使用するかを選択すること。スローログは別途設定します。

- ログを使用する場所に応じて送信先を選択し、**クラスターと同じプロジェクト**に送信先統合を作成すること。


    | 送信先 | 準備するもの |
    | --- | --- |
    | オブジェクトストレージ | ログを保持するバケットまたはコンテナー、およびそのプロジェクト統合。[Amazon S3](./integrate-with-aws-s3)、[Google Cloud Storage](./integrate-with-gcp)、または [Azure Blob Storage](./integrate-with-azure-blob-storage) のセットアップ手順に従ってください。 |
    | HTTPS エンドポイント | HTTPS 経由でログを受け付けるサービスと、その URL および認証設定を含む統合。サービスを準備し、統合をテストするには、[HTTPS エンドポイントとの統合](/docs/integrate-with-https-endpoint) の手順に従ってください。 |



<Admonition type="info" title="Notes">

既存の BYOC 監査ログ設定では、ログはデータプレーン用に構成されたオブジェクトストレージに書き込まれます。監査ログを有効化または構成するには、[サポート](https://support.zilliz.com/hc/en-us) にお問い合わせください。

</Admonition>

## 監査ログの転送を有効にする\{#enable-audit-log-forwarding}


**パフォーマンスとコスト：** 監査ログはクエリと書き込みのパフォーマンスに影響する可能性があり、監査ログの CU コストが発生します。有効化する前に、[監査ログのコスト](/docs/audit-log-cost) を確認してください。



<Supademo id="cmwa2w2pm068rqmfqew7gz7kh" title=""  />

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) でプロジェクトを開き、対象のクラスターを選択します。

1. **Logs** タブを開きます。**Audit Logs** カードで **Configure** をクリックします。

1. **Audit Logs Settings** で、**Send To** から送信先を選択し、出力を構成します。

    | 設定 | 選択する内容 |
    | --- | --- |
    | Send To | このプロジェクトで準備した統合を選択します。オブジェクトストレージではバケットまたはコンテナーを、HTTPS では受信サービスを指定します。 |
    | Format | 使用可能なオプション **JSON**、**ECS**、**OTel**（OpenTelemetry）の中から、ダウンストリームのパーサーまたはログシステムでサポートされている形式を選択します。 |
    | 転送ディレクトリ<br/>（オブジェクトストレージのみ） | バケットまたはコンテナー内でログを保存する場所を選択します。パスプレビューを確認し、このクラスターの監査ログをどこで確認できるかを把握します。HTTPS 転送ではディレクトリは使用しません。 |

1. 構成を確認し、**Start Forwarding** をクリックします。

1. 監査ログのステータスが **Active** になるまで待ち、ログが送信先に到達することを確認します。

</Procedures>

## ログが到着することを確認する\{#verify-that-logs-arrive}

<Procedures>

1. 監査ログがアクティブになった後、既存のコレクションに対するクエリなど、クラスターでサポートされている操作を実行します。操作の時刻を記録します。

1. その時刻前後に、構成済みの送信先でこのクラスターからの新しいログレコードを確認します。

    | 送信先 | 確認する場所 |
    | --- | --- |
    | オブジェクトストレージ | バケットまたはコンテナーを開き、構成に表示されたディレクトリを特定します。新しいログオブジェクトを検査し、操作に対応するレコードを見つけます。 |
    | HTTPS エンドポイント | 操作について、受信サービスの取り込みレコードまたは保存済みログを確認します。統合テストの成功は、実際のクラスターログの配信確認の代わりにはなりません。 |

</Procedures>

サポートされている操作とフィールド定義については、[VectorDB Audit Logs Reference](./audit-logs-ref) を参照してください。

## FAQ\{#faq}

- **監査ログ設定を開けないのはなぜですか？**

    クラスターが実行中であり、必要なロールとプランがあることを確認してください。一時停止中のクラスターでは、Logs タブに **Auditing Unavailable** が表示されます。

- **ログが到着しない場合は何を確認すればよいですか？**

    監査ログのステータスと、コンソールに表示されるエラーを確認してください。ログがアクティブになった後にサポート対象の操作が行われたことを確認します。オブジェクトストレージの場合は、構成済みのディレクトリと書き込み権限を確認してください。HTTPS の場合は、受信側の可用性、認証、取り込みエラーを確認してください。問題が解決しない場合は、クラスター ID、操作の時刻、エラーメッセージを添えて [サポート](https://support.zilliz.com/hc/en-us) にお問い合わせください。
