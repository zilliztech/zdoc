---
title: "HTTPS Endpoint との連携 | BYOC"
slug: /integrate-with-https-endpoint
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "既存の監視システムまたはセキュリティシステムで Zilliz Cloud のログを分析するには、HTTPS Endpoint 連携を転送先として設定します。たとえば、調査のために監査ログをセキュリティシステムに送信したり、トラブルシューティングのためにアクセスログとスローログを監視システムに送信したりできます。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-integrate-with-https-endpoint
sidebar_label: "HTTPS Endpoint との連携"
sidebar_position: 79
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/integrate-with-https-endpoint/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# HTTPS Endpoint との連携

既存の監視システムまたはセキュリティシステムで Zilliz Cloud のログを分析するには、HTTPS Endpoint 連携を転送先として設定します。たとえば、調査のために監査ログをセキュリティシステムに送信したり、トラブルシューティングのためにアクセスログとスローログを監視システムに送信したりできます。

転送先では、ログデータを受け付ける HTTPS サービスを提供している必要があります。これは、プラットフォームが提供するログ取り込みエンドポイント、または開発者や運用チームが管理する API です。

![J95QwzgzJhRFK1bxuBkc9rLln7g](https://zdoc-images.s3.us-west-2.amazonaws.com/J95QwzgzJhRFK1bxuBkc9rLln7g.png)

このガイドでは、受信サービスへの接続と接続テストの手順について説明します。その後、収集するログの転送を有効にできます。

<Admonition type="info" title="Notes">

ログをオブジェクトストレージに転送するには、[Amazon S3](./integrate-with-aws-s3)、[Google Cloud Storage](./integrate-with-gcp)、または [Azure Blob Storage](./integrate-with-azure-blob-storage) を参照してください。

</Admonition>

## 事前準備\{#before-you-start}

連携を作成する前に、HTTPS の受信サービスを準備してください。そのログ取り込みの設定手順を参照するか、サービスを管理する管理者またはチームに問い合わせて、以下の接続要件を確認し、対応する値を取得してください。

- **ログ取り込み URL:** ログを受け付ける完全な HTTPS アドレスを取得してください。Zilliz のログを送信する環境からサービスに到達でき、それらのログリクエストを処理できることを確認してください。

- **認証方法:** サービスで認証ヘッダーが必要かどうかを確認してください。必要な場合は、ヘッダー名、プレフィックス、および受信側のトークンを取得してください。不要な場合は、**Authentication Header** を無効のままにできます。

- **サーバー証明書:** Zilliz Cloud がまだ信頼していない企業のプライベート CA によって発行された証明書の場合は、サービスの所有者または証明書管理者から CA 証明書を取得してください。Zilliz Cloud がすでに信頼しているサーバー証明書には、追加の CA 証明書は不要です。

- **クライアント証明書認証（mTLS）:** サービスでクライアントが証明書を提示する必要があるかどうかを確認してください。必要な場合は、サービスが信頼するクライアント証明書と、それに対応する秘密鍵を取得してください。不要な場合は、**mTLS** を無効のままにできます。

サービスの手順に認証要件または証明書要件が記載されていない場合は、連携フォームに入力する前に、サービスの所有者に確認を依頼してください。

また、プロジェクトへのアクセス権と、連携を作成する権限も必要です。ログの種類に対応する転送ガイドで、転送を有効にするために必要な権限を確認してください。

## HTTPS Endpoint 連携を作成する\{#create-an-https-endpoint-integration}

連携を作成するには、デモまたは以下の手順に従ってください。デモでは Bearer 認証を使用しています。サービスによっては異なる設定が必要になる場合があります。

<Supademo id="cmw92iib60e7wqmiqdykjyr0l" title=""  />

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) でプロジェクトを選択し、**Integrations** を開きます。**HTTPS Endpoint** で **+ Integration** をクリックします。

1. 名前と受信サービスの URL を入力します。

    | フィールド | 説明 |
    | --- | --- |
    | Integration Name | 転送先を識別しやすい名前を入力します。例：`security-log-receiver`。 |
    | HTTPS Endpoint URL | 受信サービスが提供するログ取り込み URL を完全な形で入力します。例：`https://logs.example.com/ingest`。プラットフォームのサインインページや Zilliz クラスターのエンドポイントではなく、取り込み用のインターフェースを使用してください。URL には、埋め込みの認証情報や `#section` などのフラグメントを含めないでください。 |

1. サービスで認証ヘッダーが必要な場合は、**Authentication Header** を有効にして、以下のフィールドに入力します。不要な場合は、無効のままにします。

    | フィールド | 説明 |
    | --- | --- |
    | Header Name | 受信側で必要な認証ヘッダー名を入力します。例：`Authorization`。 |
    | Prefix (Optional) | 受信側で必要なプレフィックスを入力します。例：`Bearer`。ヘッダー値にプレフィックスがない場合は空のままにします。 |
    | Token | 受信サービスによって発行または受け付けられるトークンを、プレフィックスなしで入力します。プレースホルダーの例：`<receiver-token>`。プレースホルダーは実際のトークンに置き換えてください。Zilliz Cloud の API キーは使用しないでください。 |

    たとえば、`Authorization: Bearer <receiver-token>` を送信するには、ヘッダー名に `Authorization`、プレフィックスに `Bearer`、および `Bearer` を含まない実際のトークンを入力します。続行する前に、ヘッダーのプレビューを確認してください。

1. サービスで証明書が必要な場合にのみ、証明書を設定します。

    - **追加の証明書要件がない場合**: サーバー証明書がすでに信頼されていて、受信側でクライアント証明書が不要な場合は、**CA Certificate** を空のままにし、**mTLS** を無効にします。

    - **追加のサーバー信頼が必要な場合**: たとえば、受信側がまだ信頼されていない企業のプライベート CA を使用している場合は、**CA Certificate** に入力します。

    - **クライアント証明書が必要な場合**: **mTLS** を有効にし、クライアント証明書とそれに対応する秘密鍵を指定します。

    | フィールド | 説明 |
    | --- | --- |
    | CA Certificate (Optional) | 受信側の所有者または証明書管理者から提供された CA 証明書を貼り付けて、受信サーバーを検証します。プレースホルダーの例：`<CA certificate content>`。 |
    | Client Certificate | mTLS を有効にした状態で、受信サービスが信頼するクライアント証明書を貼り付けます。受信側の所有者またはセキュリティチームを通じて取得してください。プレースホルダーの例：`<client certificate content>`。 |
    | Client Private Key | クライアント証明書に対応する秘密鍵を、同じ証明書プロビジョニングプロセスから貼り付けます。プレースホルダーの例：`<matching client private key>`。この値は機密情報として扱ってください。 |

    ファイル名ではなく、証明書または鍵の内容全体を貼り付けてください。サービスで CA 証明書と mTLS の両方が必要な場合があります。ヘッダー認証は mTLS と併用することもできます。

1. **Create** をクリックして連携を保存します。

</Procedures>

これで転送先が設定されました。次に接続をテストし、送信するログの転送を有効にします。

## 接続をテストする\{#test-the-connection}

<Procedures>

1. **HTTPS Endpoint** ページで連携名をクリックし、詳細を開きます。

1. **Connection Test** で **Send Test Event** をクリックします。

</Procedures>

テストが成功すると、コンソールに **The endpoint accepted the test event.** と表示されます。これは、受信側が保存された設定を使用してテストイベントを受け付けたことを確認するものです。テストが失敗した場合は、後述のトラブルシューティングの説明に従って、URL、認証、および証明書を確認してください。

テストが成功しても、ログ転送は開始されません。ログ転送を有効にするには、以下の手順に進んでください。

## ログ転送を有効にする\{#enable-log-forwarding}

送信するログの転送設定を開きます。HTTPS Endpoint 連携と、受信サービスで処理できる出力形式を選択し、対応するガイドを使用して転送を有効にします。

- [プラットフォーム監査ログ](./view-activities)：同じ組織内で使用権限のある連携を選択します。そのプロジェクトは、ログをそのプロジェクトのアクティビティに限定しません。

- [VectorDB 監査ログ](./audit-logs)、[アクセスログ](./configure-access-logs)、または [スローログ](./configure-slow-logs)：インスタンスのプロジェクトにある連携を使用します。

## FAQ\{#faq}

- **接続テストが失敗したり、テストリクエストが受信側に届かなかったりするのはなぜですか？**

    完全な取り込み URL、受信側の可用性、およびログを送信する環境からのネットワークアクセスを確認してください。ラップトップからのアクセスだけでは、Zilliz が受信側に到達できることを確認できません。

- **受信側が認証を拒否した場合、または証明書エラーを報告した場合は、何を確認すればよいですか？**

    受信側の要件に照らして、ヘッダー名、プレフィックス、およびトークンを確認してください。TLS エラーの場合は、サーバー証明書のホスト名、有効性、および信頼チェーンを確認してください。mTLS の場合は、受信側がクライアント証明書を信頼していること、およびその秘密鍵が一致していることを確認してください。

- **接続テストの成功後にログが届かないのはなぜですか？**

    テストが成功しても、転送は有効になりません。対象のログの種類と転送先で転送が有効になっていることを確認してください。イベントがそのログの種類を生成し、フィルター、サンプリングルール、またはスローログのしきい値の条件を満たしていることを確認してください。

- **リクエストが受信側に届いているのに、ログを検索または分析できないのはなぜですか？**

    受信側の所有者に、解析とダウンストリーム処理を確認するよう依頼してください。受信側が選択した形式をサポートしていること、およびログを目的のストレージまたはインデックスにルーティングしていることを確認してください。
