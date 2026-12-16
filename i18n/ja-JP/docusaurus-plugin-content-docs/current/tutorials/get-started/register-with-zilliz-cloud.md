---
title: "アカウントの作成 | Cloud"
slug: /register-with-zilliz-cloud
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "マネージドベクトル検索を利用した構築を開始するには、Zilliz Cloud アカウントを作成します。仕事用メールアドレス、Google アカウント、または GitHub アカウントでサインアップできます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-register-with-zilliz-cloud
sidebar_label: "アカウントの作成"
sidebar_position: 3
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/register-with-zilliz-cloud/source.md"

---

import Admonition from '@theme/Admonition';

# アカウントの作成

マネージドベクトル検索を利用した構築を開始するには、Zilliz Cloud アカウントを作成します。仕事用メールアドレス、Google アカウント、または GitHub アカウントでサインアップできます。

アカウントの作成に支払い情報は必要ありません。サインアップ後は、支払い方法を追加する前に、無料リソースを使用して Zilliz Cloud を試すことができます。

## 事前準備\{#before-you-start}

[Zilliz Cloud](https://cloud.zilliz.com/signup) にアクセスし、**Sign up** をクリックします。

初めてサインアップするとき、Zilliz Cloud から、オンボーディングエクスペリエンスをカスタマイズするための追加情報を求められる場合があります。

## サインアップ方法を選択する\{#choose-a-sign-up-method}

次のいずれかの方法で登録およびログインできます。

- 仕事用メールアドレスとパスワード

- Google アカウント

- GitHub アカウント

後でログインするときも、同じ方法を使用してください。登録後にログイン方法を更新できます。詳細は、[アカウントの管理](/docs/email-accounts#switch-login-method) を参照してください。

### 仕事用メールアドレスとパスワードでサインアップする\{#sign-up-with-a-work-email-and-password}

1. **Work Email** フィールドに仕事用メールアドレスを入力します。

1. パスワードを入力します。

1. **I agree to the [Terms of Service](https://zilliz.com/terms-and-conditions) and [Privacy Policy](https://zilliz.com/privacy-policy)** を選択します。

1. **Continue** をクリックします。Zilliz Cloud からメールアドレスに確認コードが送信されます。

1. 確認コードを入力し、**Verify** をクリックします。

確認コードが届かない場合は、**Resend Code** をクリックします。

<Admonition type="info" title="Note">

パスワードは 8 文字以上で、小文字、大文字、数字、特殊文字のうち少なくとも 3 種類を含める必要があります。

</Admonition>

### Google でサインアップする\{#sign-up-with-google}

1. Google のロゴボタンをクリックします。

1. **I agree to the [Terms of Service](https://zilliz.com/terms-and-conditions) and [Privacy Policy](https://zilliz.com/privacy-policy)** を選択し、**Submit** をクリックします。

1. [Google アカウント](https://accounts.google.com/) でサインインします。

1. 認証に成功すると、Zilliz Cloud にリダイレクトされます。

<Admonition type="info" title="Note">

Google 管理の MFA が原因でサインアップに失敗した場合は、[Google 管理の MFA を一時的に無効化](https://support.google.com/accounts/answer/1064203?hl=en&ref_topic=7189195&sjid=2449417013251062800-AP) して、もう一度お試しください。

</Admonition>

### GitHub でサインアップする\{#sign-up-with-github}

GitHub でサインアップする前に、GitHub アカウントに公開メールアドレスがあることを確認してください。

GitHub で公開メールアドレスを設定するには、次の手順を実行します。

1. GitHub でプロフィールメニューを開き、**Settings** をクリックします。

1. 左側のナビゲーションで **Emails** をクリックします。

1. **Keep my email addresses private** のチェックを外します。

1. 左側のナビゲーションで **Public Profile** をクリックします。

1. **Public email** ドロップダウンから公開メールアドレスを選択します。

1. **Update profile** をクリックします。

次に、GitHub でサインアップします。

1. GitHub のロゴボタンをクリックします。

1. **I agree to the [Terms of Service](https://zilliz.com/terms-and-conditions) and [Privacy Policy](https://zilliz.com/privacy-policy)** を選択し、**Submit** をクリックします。

1. [GitHub アカウント](https://github.com/login) でサインインします。

1. 認証に成功すると、Zilliz Cloud にリダイレクトされます。

<Admonition type="info" title="Note">

GitHub 管理の MFA が原因でサインアップに失敗した場合は、[GitHub 管理の MFA を一時的に無効化](https://docs.github.com/en/authentication/securing-your-account-with-two-factor-authentication-2fa/disabling-two-factor-authentication-for-your-personal-account) して、もう一度お試しください。

</Admonition>

### Zilliz Cloud アカウントにログインする\{#log-in-to-your-zilliz-cloud-account}

Zilliz Cloud アカウントにログインするときは、常に登録時に選択したのと同じ方法を使用してください。


<Admonition type="info" title="Notes">

セキュリティ上の理由から、Zilliz Cloud コンソールのセッションは 6 時間操作がないと期限切れになります。セッションが期限切れになった場合は、再度サインインしてコンソールの使用を続けてください。

詳細は、[コンソールセッション](/docs/email-accounts) を参照してください。

</Admonition>

## 無料リソースで開始する\{#start-with-free-resources}

アカウントを作成した後は、無料リソースを使用して Zilliz Cloud を試すことができます。このセクションは短い案内として維持してください。請求の詳細については、請求またはトライアルに関するドキュメントにリンクしてください。

| リソース | 提供内容 |
| --- | --- |
| 無料クラスター | 基本的なベクトルデータベースのユースケース向けに、5 GB のストレージ、月あたり 250 万 vCU、最大 5 つのコレクションを利用できます。 |
| 無料トライアルクレジット | 仕事用メールアドレスでサインアップすると、組織に &#36;100 の無料トライアルクレジットが付与されます。個人用メールアドレスでサインアップした場合、組織はこれらのクレジットの対象外となります。クレジットは 30 日後に失効し、Serverless および Dedicated クラスターの評価に使用できます。 |
| 追加クレジット | 支払い方法（[クレジットカード](/docs/subscribe-by-adding-credit-card) や [マーケットプレイスサブスクリプション](/docs/marketplace-subscription) など）を追加すると、さらに &#36;100 のクレジットを獲得できます。支払い方法を追加すると、クレジットの有効期限も 1 年に延長されます。 |

<Admonition type="info" title="Note">

無料トライアルが有効な支払い方法なしで終了すると、組織は凍結され、Serverless または Dedicated クラスターは[ごみ箱](/docs/use-recycle-bin)に移動されます。凍結後 30 日以内に支払い方法を追加しない場合、これらのクラスターは完全に削除されます。組織は保持されます。追加のクレジットが必要な場合は、[営業担当者にお問い合わせください](https://zilliz.com/contact-sales)。

</Admonition>



## よくある質問\{#faq}

### 登録に失敗したのはなぜですか？\{#why-did-my-registration-fail}

同じメールアドレスで既にアカウントを登録している可能性があります。直接ログインしてみてください。

問題が解決しない場合は、[サポートチケットを作成](http://support.zilliz.com)してください。


## 次のステップ\{#next-steps}

- 最初のベクトル検索を実行する：[5 分間のクイックスタート](/docs/quick-start)

- クラスターを作成する：[クラスターの作成](/docs/create-cluster)

- デプロイメントオプションを比較する：[プランの比較](/docs/select-zilliz-cloud-service-plans)

- 請求を管理する：[支払いと請求](/docs/faq-payment-and-billing)
