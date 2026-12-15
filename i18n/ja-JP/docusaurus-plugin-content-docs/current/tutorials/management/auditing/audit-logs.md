---
title: "VectorDB 監査ログ | Cloud"
slug: /audit-logs
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "VectorDB 監査ログを使用して、検索、クエリ、コレクション、インデックス、データへの変更など、クラスター上の操作を調査します。これらのログを、保持のためにオブジェクトストレージへ、またはログシステムでの処理のために HTTPS エンドポイントへ転送します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-audit-logs
sidebar_label: "VectorDB 監査ログ"
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/audit-logs/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# VectorDB 監査ログ

VectorDB 監査ログを使用して、検索、クエリ、コレクション、インデックス、データへの変更など、クラスター上の操作を調査します。これらのログを、保持のためにオブジェクトストレージへ、またはログシステムでの処理のために HTTPS エンドポイントへ転送します。

クラスターのバックアップ、復元、移行などの管理アクティビティについては、[プラットフォーム監査ログ](./view-activities) を参照してください。

## 事前準備\{#before-you-start}

- Dedicated クラスターを Enterprise プラン以上で使用していること。

- **Organization Owner** または **Project Admin** としてサインインし、クラスターの監査ログ設定を管理できるよう、クラスターが実行中であることを確認していること。

- 監査ログとアクセスログのいずれかを選択していること。クラスターで両方を同時に有効にすることはできません。スローログは別途構成します。

- クラスターと同じプロジェクトに送信先の統合を作成していること。ログを使用する場所に応じて送信先を選択していること。


    | 送信先 | 準備するもの |
    | --- | --- |
    | オブジェクトストレージ | ログを保持するためのバケットまたはコンテナーと、そのプロジェクト統合。[Amazon S3](./integrate-with-aws-s3)、[Google Cloud Storage](./integrate-with-gcp)、または [Azure Blob Storage](./integrate-with-azure-blob-storage) の設定手順に従ってください。 |
    | HTTPS エンドポイント | HTTPS でログを受け入れるサービス、およびその URL と認証設定を含む統合。サービスを準備して統合をテストするには、[Integrate with an HTTPS Endpoint](/docs/integrate-with-https-endpoint) に従ってください。 |



<Admonition type="info" title="Notes">

既存の BYOC 監査ログ設定では、ログはデータプレーン用に構成されたオブジェクトストレージに書き込まれます。監査ログを有効化または構成するには、[サポート](https://support.zilliz.com/hc/en-us) にお問い合わせください。

</Admonition>

## 監査ログの転送を有効にする\{#enable-audit-log-forwarding}


**パフォーマンスとコスト**: 監査ログはクエリと書き込みのパフォーマンスに影響し、監査ログの CU コストが発生する場合があります。有効にする前に、[監査ログのコスト](/docs/audit-log-cost) を確認してください。



<Supademo id="cmwa2w2pm068rqmfqew7gz7kh" title=""  />

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) でプロジェクトを開き、対象のクラスターを選択します。

1. **Logs** タブを開きます。**Audit Logs** カードで **Configure** をクリックします。

1. **Audit Logs Settings** で **Send To** から送信先を選択し、出力を構成します。

    | 設定 | 選択する内容 |
    | --- | --- |
    | Send To | このプロジェクトで準備した統合を選択します。オブジェクトストレージの場合、これはバケットまたはコンテナーを識別します。HTTPS の場合、受信サービスを識別します。 |
    | Format | 利用可能なオプションである **JSON**、**ECS**、または **OTel**（OpenTelemetry）から、ダウンストリームのパーサーまたはログシステムでサポートされている形式を選択します。 |
    | Forward directory<br/>（オブジェクトストレージのみ） | バケットまたはコンテナー内でログを保存する場所を選択します。パスのプレビューを確認して、このクラスターの監査ログをどこで確認できるかを把握します。HTTPS 転送ではディレクトリは使用されません。 |

1. 構成を確認し、**Start Forwarding** をクリックします。

1. 監査ログのステータスが **Active** になるまで待機し、ログが送信先に到達することを確認します。

</Procedures>

## ログが到達することを確認する\{#verify-that-logs-arrive}

<Procedures>

1. 監査ログが有効になったら、既存のコレクションに対するクエリなど、クラスター上でサポートされている操作を実行します。操作の時刻を記録します。

1. その時刻前後に、このクラスターから新しいログレコードが届いていることを、構成済みの送信先で確認します。

    | 送信先 | 確認する場所 |
    | --- | --- |
    | オブジェクトストレージ | バケットまたはコンテナーを開き、構成に表示されているディレクトリを特定します。新しいログオブジェクトを確認し、対象の操作に対応するレコードを見つけます。 |
    | HTTPS エンドポイント | 受信サービスの取り込みレコードまたは保存済みログで、対象の操作を確認します。統合テストが成功しても、実際のクラスターログの配信確認の代わりにはなりません。 |

</Procedures>

サポートされている操作とフィールド定義については、[VectorDB Audit Logs Reference](./audit-logs-ref) を参照してください。

## FAQ\{#faq}

- **監査ログ設定を開けないのはなぜですか？**

    クラスターが実行中であり、必要なロールとプランがあることを確認してください。一時停止中のクラスターでは、Logs タブに **Auditing Unavailable** と表示されます。

- **ログが到達しない場合は何を確認すべきですか？**

    監査ログのステータスと、コンソールに表示されるエラーを確認してください。ログが有効になった後にサポートされている操作が行われたことを確認してください。オブジェクトストレージの場合は、構成済みのディレクトリと書き込み権限を確認してください。HTTPS の場合は、受信サービスの可用性、認証、取り込みエラーを確認してください。問題が解決しない場合は、クラスター ID、操作の時刻、エラーメッセージを添えて [サポート](https://support.zilliz.com/hc/en-us) にお問い合わせください。
