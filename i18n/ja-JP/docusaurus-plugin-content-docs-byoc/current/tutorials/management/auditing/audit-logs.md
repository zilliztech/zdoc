---
title: "VectorDB 監査ログ | BYOC"
slug: /audit-logs
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "VectorDB 監査ログを使用して、検索、クエリ、コレクション、インデックス、データの変更など、クラスター上の操作を調査します。これらのログをオブジェクトストレージに転送して保持するか、HTTPS エンドポイントに転送してログシステムで処理します。 | BYOC"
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

VectorDB 監査ログを使用して、検索、クエリ、コレクション、インデックス、データの変更など、クラスター上の操作を調査します。これらのログをオブジェクトストレージに転送して保持するか、HTTPS エンドポイントに転送してログシステムで処理します。

クラスターのバックアップ、リストア、移行などの管理アクティビティについては、[プラットフォーム監査ログ](./view-activities) を参照してください。

## 事前準備\{#before-you-start}

- Enterprise プラン以上の Dedicated クラスターを使用していること。

- 監査ログ設定を管理するために、**Organization Owner** または **Project Admin** としてサインインし、クラスターが実行中であることを確認すること。

- 監査ログとアクセスログのいずれかを選択すること。これらはクラスターで同時に有効化できません。スローログは別途設定します。

- **クラスターと同じプロジェクト**内に転送先の連携を作成すること。ログを使用する場所に応じて転送先を選択します。



    | 転送先 | 準備するもの |
    | --- | --- |
    | オブジェクトストレージ | ログを保持するためのバケットまたはコンテナーと、そのプロジェクト連携。セットアップ手順については、[Amazon S3](./integrate-with-aws-s3)、[Google Cloud Storage](./integrate-with-gcp)、[Azure Blob Storage](./integrate-with-azure-blob-storage) を参照してください。 |
    | HTTPS エンドポイント | HTTPS 経由でログを受け付けるサービス、およびその URL と認証設定を指定した連携。サービスを準備して連携をテストするには、[Integrate with an HTTPS Endpoint](/docs/byoc/integrate-with-https-endpoint) の手順に従ってください。 |


<Admonition type="info" title="Notes">

既存の BYOC 監査ログの設定では、ログはデータプレーンに構成されているオブジェクトストレージに書き込まれます。監査ログを有効化または設定するには、[サポート](https://support.zilliz.com/hc/en-us) にお問い合わせください。

</Admonition>

## 監査ログの転送を有効にする\{#enable-audit-log-forwarding}



**パフォーマンスとコスト：** 監査ログはクエリと書き込みのパフォーマンスに影響を与える可能性があり、監査ログの CU コストが発生します。有効化する前に、[Audit Logs Cost](/docs/byoc/audit-log-cost) を確認してください。


<Supademo id="cmwa2w2pm068rqmfqew7gz7kh" title=""  />

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) でプロジェクトを開き、ターゲットクラスターを選択します。

1. **Logs** タブを開きます。**Audit Logs** カードで **Configure** をクリックします。

1. **Audit Logs Settings** で、**Send To** から転送先を選択し、出力を設定します。

    | 設定 | 選択する内容 |
    | --- | --- |
    | Send To | このプロジェクトで準備した連携を選択します。オブジェクトストレージの場合は、バケットまたはコンテナーを識別します。HTTPS の場合は、受信サービスを識別します。 |
    | Format | 下流のパーサーまたはログシステムでサポートされている形式を、**JSON**、**ECS**、**OTel**（OpenTelemetry）の中から選択します。 |
    | 転送ディレクトリ<br/>（オブジェクトストレージのみ） | バケットまたはコンテナー内でログを保存する場所を選択します。パスのプレビューを確認して、このクラスターの監査ログをどこで確認できるかを把握します。HTTPS 転送ではディレクトリを使用しません。 |

1. 設定内容を確認し、**Start Forwarding** をクリックします。

1. 監査ログのステータスが **Active** になるまで待ち、ログが転送先に到達することを確認します。

</Procedures>

## ログの到達を確認する\{#verify-that-logs-arrive}

<Procedures>

1. 監査ログが有効になったら、既存のコレクションに対するクエリなど、クラスターでサポートされている操作を実行します。操作の時刻を記録します。

1. 設定した転送先で、その時刻前後にこのクラスターからの新しいログレコードがあることを確認します。

    | 転送先 | 確認場所 |
    | --- | --- |
    | オブジェクトストレージ | バケットまたはコンテナーを開き、設定に表示されているディレクトリを特定します。新しいログオブジェクトを調べ、操作に対応するレコードを探します。 |
    | HTTPS エンドポイント | 受信サービスの取り込みレコードまたは保存されたログで、該当する操作を確認します。連携テストの成功は、実際のクラスターログの配信確認に代わるものではありません。 |

</Procedures>

サポートされている操作とフィールド定義については、[VectorDB Audit Logs Reference](./audit-logs-ref) を参照してください。

## よくある質問\{#faq}

- **監査ログ設定を開けないのはなぜですか？**

    クラスターが実行中であること、および必要なロールとプランがあることを確認してください。一時停止中のクラスターでは、**Logs** タブに **Auditing Unavailable** と表示されます。

- **ログが到達しない場合は何を確認すればよいですか？**

    監査ログのステータスと、コンソールに表示されるエラーを確認してください。ログが有効になった後にサポート対象の操作を実行したことを確認してください。オブジェクトストレージの場合は、設定したディレクトリと書き込み権限を確認してください。HTTPS の場合は、受信サービスの可用性、認証、取り込みエラーを確認してください。問題が解決しない場合は、[サポート](https://support.zilliz.com/hc/en-us) に、クラスター ID、操作時刻、エラーメッセージを添えてお問い合わせください。
