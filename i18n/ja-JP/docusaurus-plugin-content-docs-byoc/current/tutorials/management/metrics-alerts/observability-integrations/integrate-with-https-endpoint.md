---
title: "HTTPS エンドポイントとの統合 | BYOC"
slug: /integrate-with-https-endpoint
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "既存の監視システムまたはセキュリティシステムで Zilliz Cloud のログを分析するには、転送先として HTTPS エンドポイント統合を構成します。たとえば、調査のために監査ログをセキュリティシステムに送信したり、トラブルシューティングのためにアクセスログとスローログを監視システムに送信したりできます。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-integrate-with-https-endpoint
sidebar_label: "HTTPS エンドポイントとの統合"
sidebar_position: 79
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/integrate-with-https-endpoint/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# HTTPS エンドポイントとの統合

既存の監視システムまたはセキュリティシステムで Zilliz Cloud のログを分析するには、転送先として HTTPS エンドポイント統合を構成します。たとえば、調査のために監査ログをセキュリティシステムに送信したり、トラブルシューティングのためにアクセスログとスローログを監視システムに送信したりできます。

転送先には、ログデータを受け付ける HTTPS サービスが必要です。このサービスは、ご利用のプラットフォームが提供するログ取り込みエンドポイント、または開発者や運用チームが維持する API のいずれかです。

![J95QwzgzJhRFK1bxuBkc9rLln7g](https://zdoc-images.s3.us-west-2.amazonaws.com/J95QwzgzJhRFK1bxuBkc9rLln7g.png)

このガイドでは、受信サービスの接続と接続テストの手順を説明します。その後、収集するログの転送を有効にできます。

<Admonition type="info" title="Notes">

ログをオブジェクトストレージに転送するには、[Amazon S3](./integrate-with-aws-s3)、[Google Cloud Storage](./integrate-with-gcp)、または [Azure Blob Storage](./integrate-with-azure-blob-storage) を参照してください。

</Admonition>

## 事前準備\{#before-you-start}

統合を作成する前に、HTTPS 受信サービスを準備します。サービスのログ取り込み設定手順を確認するか、サービスを維持する管理者またはチームに問い合わせ、以下の接続要件を確認して対応する値を収集してください。

- **ログ取り込み URL:** ログを受け付ける完全な HTTPS アドレスを取得すること。Zilliz のログを送信する環境からサービスに到達でき、それらのログリクエストを処理できることを確認すること。

- **認証方法:** サービスで認証ヘッダーが必要かどうかを確認すること。必要な場合は、ヘッダー名、接頭辞（存在する場合）、および受信側トークンを取得すること。不要な場合は、**Authentication Header** を無効のままにできること。

- **サーバー証明書:** Zilliz Cloud がまだ信頼していない企業のプライベート CA が発行した証明書の場合は、サービス所有者または証明書管理者から CA 証明書を取得すること。Zilliz Cloud がすでに信頼しているサーバー証明書には、追加の CA 証明書は不要であること。

- **クライアント証明書認証（mTLS）:** サービスでクライアントが証明書を提示する必要があるかどうかを確認すること。必要な場合は、サービスが信頼するクライアント証明書と、それに対応する秘密キーを取得すること。不要な場合は、**mTLS** を無効のままにできること。

サービスの手順で認証要件または証明書要件が指定されていない場合は、統合フォームに入力する前に、サービスの所有者に確認してください。

また、プロジェクトへのアクセス権と統合を作成する権限が必要です。転送を有効にするために必要な権限については、ログタイプに対応する転送ガイドを確認してください。

## HTTPS エンドポイント統合を作成する\{#create-an-https-endpoint-integration}

デモまたは以下の手順に従って統合を作成します。デモでは Bearer 認証を使用していますが、ご利用のサービスでは異なる設定が必要になる場合があります。

<Supademo id="cmw92iib60e7wqmiqdykjyr0l" title=""  />

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) でプロジェクトを選択して **Integrations** を開きます。**HTTPS Endpoint** の下で **+ Integration** をクリックします。

1. 名前と受信サービスの URL を入力します。

    | フィールド | 説明 |
    | --- | --- |
    | Integration Name | 送信先を識別しやすくする名前（`security-log-receiver` など）を入力します。 |
    | HTTPS Endpoint URL | 受信サービスから提供された完全なログ取り込み URL（`https://logs.example.com/ingest` など）を入力します。プラットフォームのサインインページや Zilliz クラスターのエンドポイントではなく、取り込みインターフェースを使用してください。URL には、埋め込み認証情報や `#section` のようなフラグメントを含めないでください。 |

1. ご利用のサービスで認証ヘッダーが必要な場合は、**Authentication Header** を有効にして、以下のフィールドに入力します。必要ない場合は、無効のままにします。

    | フィールド | 説明 |
    | --- | --- |
    | Header Name | 受信側で必要な認証ヘッダー名を入力します。例：`Authorization`。 |
    | Prefix (Optional) | 受信側で必要な接頭辞（`Bearer` など）を入力します。ヘッダー値に接頭辞がない場合は空のままにします。 |
    | Token | 受信サービスが発行または受け付けるトークンを、接頭辞を付けずに入力します。プレースホルダーの例：`<receiver-token>`。プレースホルダーは実際のトークンに置き換えてください。Zilliz Cloud の API キーは使用しないでください。 |

    たとえば、`Authorization: Bearer <receiver-token>` を送信するには、ヘッダー名に `Authorization`、接頭辞に `Bearer`、実際のトークンを `Bearer` なしで入力します。続行する前に、ヘッダーのプレビューを確認してください。

1. 証明書は、ご利用のサービスで必要な場合にのみ構成します。

    - **追加の証明書要件なし**: サーバー証明書がすでに信頼されていて、受信側でクライアント証明書が不要な場合は、**CA Certificate** を空のままにし、**mTLS** を無効にします。

    - **追加のサーバー信頼が必要**: 受信側がまだ信頼されていない企業のプライベート CA を使用している場合などは、**CA Certificate** に入力します。

    - **クライアント証明書が必要**: **mTLS** を有効にし、クライアント証明書とそれに対応する秘密キーを提供します。

    | フィールド | 説明 |
    | --- | --- |
    | CA Certificate (Optional) | 受信サーバーを検証するため、受信側の所有者または証明書管理者から提供された CA 証明書を貼り付けます。プレースホルダーの例：`<CA certificate content>`。 |
    | Client Certificate | mTLS が有効な場合は、受信サービスが信頼するクライアント証明書を貼り付けます。受信側の所有者またはセキュリティチームから取得します。プレースホルダーの例：`<client certificate content>`。 |
    | Client Private Key | クライアント証明書に対応する秘密キーを、同じ証明書のプロビジョニングプロセスから貼り付けます。プレースホルダーの例：`<matching client private key>`。この値は機密情報として保管してください。 |

    ファイル名ではなく、証明書またはキーの完全な内容を貼り付けます。サービスで CA 証明書と mTLS の両方が必要な場合があります。ヘッダー認証は mTLS と併用することもできます。

1. **Create** をクリックして統合を保存します。

</Procedures>

これで送信先が構成されました。次に接続をテストし、その後、送信するログの転送を有効にします。

## 接続をテストする\{#test-the-connection}

<Procedures>

1. **HTTPS Endpoint** ページで、統合名をクリックして詳細を開きます。

1. **Connection Test** の下で、**Send Test Event** をクリックします。

</Procedures>

テストが成功すると、コンソールに **The endpoint accepted the test event.** と表示されます。これは、保存された設定を使用して受信側がテストイベントを受け付けたことを確認するものです。テストが失敗した場合は、以下で説明するトラブルシューティングに従って、URL、認証、および証明書を確認してください。

テストが成功しても、ログ転送は開始されません。有効にするには、以下の手順に進んでください。

## ログ転送を有効にする\{#enable-log-forwarding}

送信するログの転送設定を開きます。HTTPS エンドポイント統合と、受信サービスが処理できる出力形式を選択し、対応するガイドに従って転送を有効にします。

- [プラットフォーム監査ログ](./view-activities): 同じ組織内で使用権限を持つ統合を選択します。その統合のプロジェクトによって、ログがそのプロジェクトのアクティビティのみに限定されることはありません。

- [VectorDB 監査ログ](./audit-logs)、[アクセスログ](./configure-access-logs)、または [スローログ](./configure-slow-logs): インスタンスのプロジェクト内にある統合を使用します。

## FAQ\{#faq}

- **接続テストが失敗する、またはテストリクエストが受信側に届かないのはなぜですか？**

    完全な取り込み URL、受信側の可用性、およびログを送信する環境からのネットワークアクセスを確認してください。ノート PC からのアクセスだけでは、Zilliz が受信側に到達できることを確認できません。

- **受信側が認証を拒否する、または証明書エラーを報告する場合は、何を確認すればよいですか？**

    受信側の要件に照らして、ヘッダー名、接頭辞、およびトークンを確認してください。TLS エラーの場合は、サーバー証明書のホスト名、有効性、および信頼チェーンを確認してください。mTLS の場合は、受信側がクライアント証明書を信頼していることと、その秘密キーが一致していることを確認してください。

- **接続テストが成功した後にログが届かないのはなぜですか？**

    テストが成功しても、転送は有効になりません。対象のログタイプと送信先に対して転送が有効になっていることを確認してください。イベントがそのログタイプを生成し、フィルター、サンプリングルール、またはスローログのしきい値などの条件を満たしていることを確認してください。

- **リクエストは受信側に届いているのに、ログを検索または分析できないのはなぜですか？**

    受信側の所有者に、解析とダウンストリーム処理を確認するよう依頼してください。受信側が選択した形式をサポートし、ログを目的のストレージまたはインデックスにルーティングしていることを確認してください。
