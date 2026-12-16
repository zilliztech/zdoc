---
title: "HTTPS Endpoint との連携 | Cloud"
slug: /integrate-with-https-endpoint
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "既存の監視システムまたはセキュリティシステムで Zilliz Cloud のログを分析するには、HTTPS Endpoint 連携を転送先として構成します。たとえば、調査のために監査ログをセキュリティシステムに送信したり、トラブルシューティングのためにアクセスログとスローログを監視システムに送信したりできます。 | Cloud"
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

既存の監視システムまたはセキュリティシステムで Zilliz Cloud のログを分析するには、HTTPS Endpoint 連携を転送先として構成します。たとえば、調査のために監査ログをセキュリティシステムに送信したり、トラブルシューティングのためにアクセスログとスローログを監視システムに送信したりできます。

送信先では、ログデータを受け付ける HTTPS サービスを提供している必要があります。これは、プラットフォームが提供するログ取り込みエンドポイント、または開発チームや運用チームが管理する API です。

![J95QwzgzJhRFK1bxuBkc9rLln7g](https://zdoc-images.s3.us-west-2.amazonaws.com/J95QwzgzJhRFK1bxuBkc9rLln7g.png)

このガイドでは、受信サービスへの接続と接続のテスト手順について説明します。その後、収集するログの転送を有効にできます。

<Admonition type="info" title="Notes">

ログをオブジェクトストレージに転送するには、[Amazon S3](./integrate-with-aws-s3)、[Google Cloud Storage](./integrate-with-gcp)、または [Azure Blob Storage](./integrate-with-azure-blob-storage) を参照してください。

</Admonition>

## 事前準備\{#before-you-start}

連携を作成する前に、HTTPS 受信サービスを準備してください。サービスのログ取り込み設定手順を使用するか、サービスを管理する管理者またはチームに依頼して、次の接続要件を確認し、対応する値を収集してください:

- **ログ取り込み URL:** ログを受け付ける完全な HTTPS アドレスを取得すること。Zilliz のログを送信する環境からサービスに到達でき、それらのログリクエストを処理できることを確認すること。

- **認証方法:** サービスで認証ヘッダーが必要かどうかを確認すること。必要な場合は、ヘッダー名、プレフィックス、受信者トークンを取得すること。必要でない場合は、**Authentication Header** を無効のままにできます。

- **サーバー証明書:** Zilliz Cloud がまだ信頼していない企業内のプライベート CA が発行した証明書については、サービスの所有者または証明書管理者から CA 証明書を取得すること。Zilliz Cloud がすでに信頼しているサーバー証明書には、追加の CA 証明書は不要です。

- **クライアント証明書認証（mTLS）:** サービスでクライアントが証明書を提示する必要があるかどうかを確認すること。必要な場合は、サービスが信頼するクライアント証明書と、それに対応する秘密鍵を取得すること。必要でない場合は、**mTLS** を無効のままにできます。

サービスの手順で認証要件または証明書要件が指定されていない場合は、連携フォームに入力する前に、サービスの所有者に確認してください。

また、プロジェクトへのアクセス権と、連携を作成する権限が必要です。転送を有効にするために必要な権限については、ログタイプに対応する転送ガイドを確認してください。

## HTTPS Endpoint 連携を作成する\{#create-an-https-endpoint-integration}

デモまたは以下の手順に従って、連携を作成してください。デモでは Bearer 認証を使用しています。サービスによっては、異なる設定が必要になる場合があります。

<Supademo id="cmw92iib60e7wqmiqdykjyr0l" title=""  />

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) でプロジェクトを選択し、**Integrations** を開きます。**HTTPS Endpoint** の下で **+ Integration** をクリックします。

1. 受信サービスの名前と URL を入力します。

    | フィールド | 説明 |
    | --- | --- |
    | Integration Name | 送信先を特定しやすくする名前を入力します（例: `security-log-receiver`）。 |
    | HTTPS Endpoint URL | 受信サービスが提供する完全なログ取り込み URL を入力します（例: `https://logs.example.com/ingest`）。プラットフォームのサインインページや Zilliz クラスターのエンドポイントではなく、取り込みインターフェースを使用してください。URL には認証情報や、`#section` などのフラグメントを含めることはできません。 |

1. サービスで認証ヘッダーが必要な場合は、**Authentication Header** を有効にして、以下のフィールドに入力します。必要ない場合は無効のままにします。

    | フィールド | 説明 |
    | --- | --- |
    | Header Name | 受信者が必要とする認証ヘッダー名を入力します。例: `Authorization`。 |
    | Prefix (Optional) | 受信者が必要とするプレフィックスを入力します（例: `Bearer`）。ヘッダー値にプレフィックスがない場合は空のままにします。 |
    | Token | 受信サービスが発行または受け入れるトークンを、プレフィックスなしで入力します。プレースホルダーの例: `<receiver-token>`。プレースホルダーは実際のトークンに置き換えてください。Zilliz Cloud API キーは使用しないでください。 |

    たとえば、`Authorization: Bearer <receiver-token>` を送信するには、ヘッダー名に `Authorization`、プレフィックスに `Bearer`、実際のトークンを `Bearer` なしで入力します。続行する前にヘッダープレビューを確認してください。

1. 証明書は、サービスで必要な場合にのみ構成します。

    - **追加の証明書要件がない場合**: サーバー証明書がすでに信頼されており、受信者がクライアント証明書を必要としない場合は、**CA Certificate** を空のままにし、**mTLS** を無効にします。

    - **追加のサーバー信頼が必要な場合**: 受信者がまだ信頼されていない企業内のプライベート CA を使用している場合などに、**CA Certificate** を入力します。

    - **クライアント証明書が必要な場合**: **mTLS** を有効にし、クライアント証明書とそれに対応する秘密鍵を指定します。

    | フィールド | 説明 |
    | --- | --- |
    | CA Certificate (Optional) | 受信サーバーを検証するために、受信者の所有者または証明書管理者から提供された CA 証明書を貼り付けます。プレースホルダーの例: `<CA certificate content>`。 |
    | Client Certificate | mTLS が有効な場合、受信サービスが信頼するクライアント証明書を貼り付けます。受信者の所有者またはセキュリティチームから取得します。プレースホルダーの例: `<client certificate content>`。 |
    | Client Private Key | 同じ証明書発行プロセスで取得した、クライアント証明書に対応する秘密鍵を貼り付けます。プレースホルダーの例: `<matching client private key>`。この値は機密情報として扱ってください。 |

    証明書またはキーの内容全体を貼り付けます。ファイル名は指定しません。サービスで CA 証明書と mTLS の両方が必要な場合があります。ヘッダー認証は mTLS と併用することもできます。

1. **Create** をクリックして連携を保存します。

</Procedures>

これで送信先が構成されました。次に接続をテストし、送信するログの転送を有効にします。

## 接続をテストする\{#test-the-connection}

<Procedures>

1. **HTTPS Endpoint** ページで、連携名をクリックして詳細を開きます。

1. **Connection Test** の下で **Send Test Event** をクリックします。

</Procedures>

テストに成功すると、コンソールに **The endpoint accepted the test event.** と表示されます。これは、保存された設定を使用して受信者がテストイベントを受け入れたことを確認するものです。テストに失敗した場合は、以下のトラブルシューティングの説明に従って、URL、認証、証明書を確認してください。

テストに成功しても、ログ転送は開始されません。有効にするには、以下の操作を続行してください。

## ログ転送を有効にする\{#enable-log-forwarding}

送信するログの転送設定を開きます。HTTPS Endpoint 連携と、受信サービスが処理できる出力形式を選択してから、対応するガイドに従って転送を有効にします。

- [プラットフォーム監査ログ](./view-activities): 同じ組織内で使用する権限がある連携を選択します。そのプロジェクトは、ログをそのプロジェクトのアクティビティに限定しません。

- [VectorDB 監査ログ](./audit-logs)、[アクセスログ](./configure-access-logs)、または [スローログ](./configure-slow-logs): インスタンスのプロジェクト内の連携を使用します。

## FAQ\{#faq}

- **接続テストが失敗する、またはテストリクエストが受信者に届かないのはなぜですか？**

    ログを送信する環境から、取り込み URL 全体、受信者の可用性、ネットワークアクセスを確認してください。ノートパソコンからのアクセスだけでは、Zilliz が受信者に到達できることを確認できません。

- **受信者が認証を拒否した場合、または証明書エラーを報告した場合、何を確認すればよいですか？**

    受信者の要件に照らして、ヘッダー名、プレフィックス、トークンを確認してください。TLS エラーの場合は、サーバー証明書のホスト名、有効性、信頼チェーンを確認してください。mTLS の場合は、受信者がクライアント証明書を信頼していて、その秘密鍵が一致していることを確認してください。

- **接続テストに成功した後にログが届かないのはなぜですか？**

    テストの成功は転送を有効にしません。対象のログタイプと送信先で転送が有効になっていることを確認してください。イベントがそのログタイプを生成し、フィルター、サンプリングルール、スローログのしきい値を満たしていることを確認してください。

- **リクエストが受信者に届いているのに、ログを検索または分析できないのはなぜですか？**

    受信者の所有者に、解析とダウンストリーム処理を確認するよう依頼してください。受信者が選択した形式をサポートし、ログを目的のストレージまたはインデックスにルーティングしていることを確認してください。
