---
title: "メールアカウント | BYOC"
slug: /email-accounts
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud でアカウントを登録すると、アカウント情報の管理、ログイン方法の切り替え、Google アカウントまたは GitHub アカウントとの連携解除を行うことができます。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-email-accounts
sidebar_label: "メールアカウント"
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/email-accounts/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# メールアカウント

Zilliz Cloud でアカウントを登録すると、アカウント情報の管理、ログイン方法の切り替え、Google アカウントまたは GitHub アカウントとの連携解除を行えます。

## コンソールセッション\{#console-session}

Zilliz Cloud コンソールにサインインすると、コンソールを使い続ける限りログインセッションはアクティブなまま維持されます。6 時間アクティビティがない場合、セッションは期限切れとなり、再度サインインする必要があります。

この非アクティブタイムアウトは、Zilliz Cloud コンソールのセッションに適用されます。API キー、クラスターの認証情報、および既存の Zilliz Cloud クラスターへの接続には影響しません。

## プロフィール情報を変更する\{#modify-your-profile-information}

![modify_account_info](https://zdoc-images.s3.us-west-2.amazonaws.com/modifyaccountinfo.png "modify_account_info")

<Procedures>

1. **Profile** に移動し、**Account Settings** をクリックします。

1. 次のアカウント情報を編集できます。

    - 名前

    - 会社

    - 国

</Procedures>

## アカウントのメールアドレスを更新する\{#update-account-email-address}

![update_email_address](https://zdoc-images.s3.us-west-2.amazonaws.com/updateemailaddress.png "update_email_address")

<Procedures>

1. 右上隅のプロフィールをクリックします。

1. **Account Settings** をクリックします。

1. **Email** エリアの **Update** をクリックします。

1. アカウントのパスワードを入力します。

1. 新しいメールアドレスを入力します。

1. メールの受信トレイで確認コードを確認し、Zilliz Cloud Web コンソールに入力します。

</Procedures>

<Admonition type="info" title="Notes">

メールアドレスを更新しても、請求書やアラートの受信先は変更されません。必要に応じて、これらの情報を手動で更新してください。

</Admonition>

## アカウントのパスワードを変更する\{#change-account-password}

![change_password](https://zdoc-images.s3.us-west-2.amazonaws.com/changepassword.png "change_password")

<Procedures>

1. **Account Settings** を開きます。

1. **Password** セクションで **Reset** をクリックします。

1. **Reset Password** ダイアログボックスで、現在のパスワードと新しいパスワードを入力し、新しいパスワードを確認します。

    パスワードは 8 文字以上で、次の文字タイプのうち少なくとも 3 種類を含む必要があります。

    - 小文字（a–z）

    - 大文字（A–Z）

    - 数字（0–9）

    - 特殊文字（例：!@#&#36;%^&&ast;）

1. **Reset** をクリックして、新しいパスワードを保存します。

</Procedures>

## MFA を有効化および無効化する\{#enable-and-disable-mfa}

詳細については、[MFA](./multi-factor-auth) を参照してください。

## ログイン方法を切り替える\{#switch-login-method}

初回登録時と同じログイン方法を維持することが求められますが、ログイン方法を切り替える必要がある場合、Zilliz Cloud では柔軟に対応できます。

<Admonition type="info" title="Notes">

組織のユーザーの場合、ID プロバイダー（IdP）である Okta との間でシングルサインオン（SSO）を設定できます。これにより、組織のユーザーは、個別の Zilliz Cloud アカウントを作成せずに、ビジネスメールを使用して Okta で認証した後、シームレスに Zilliz Cloud にアクセスできます。詳細については、[Okta でのシングルサインオン](./single-sign-on-with-okta) を参照してください。

</Admonition>

### パスワードログインからサードパーティログインに切り替える\{#switch-from-password-login-to-third-party-login}

パスワードログインからサードパーティ（Google または GitHub）ログインに切り替えるには、Zilliz Cloud アカウントをサードパーティサービスにリンクする場合と同じ手順に従います。その前に、[MFA が無効になっていること](./multi-factor-auth#disable-mfa)を確認してください。

### サードパーティログインからパスワードログインに切り替える\{#switch-from-third-party-login-to-password-login}

Zilliz Cloud アカウントをサードパーティアカウントにリンクした後に、メールアドレスとパスワードを使用したログインに戻すには、[Zilliz Cloud アカウントとサードパーティサービスの連携を解除](./email-accounts#unlink-from-third-party-authentication)するだけです。

### サードパーティログイン間で切り替える\{#switch-between-third-party-logins}

Zilliz Cloud アカウントをサードパーティアカウントにすでにリンクしていて、別のサードパーティログインに切り替える場合は、次の手順に従います。

<Procedures>

1. [現在のサードパーティアカウントとの連携を解除](./email-accounts#unlink-from-third-party-authentication)します。

1. Zilliz Cloud アカウントを、新たに使用するサードパーティアカウントにリンクします。

</Procedures>

## サードパーティ認証からの連携解除\{#unlink-from-third-party-authentication}

### Google アカウントとの連携を解除する\{#unlink-from-your-google-account}

![unlink_from_google](https://zdoc-images.s3.us-west-2.amazonaws.com/unlinkfromgoogle.png "unlink_from_google")

<Procedures>

1. **Profile** に移動し、**Account Settings** をクリックします。

1. **Unlink from Google** をクリックします。

1. **Unlink** をクリックします。

    - パスワードをすでに設定している場合、Google アカウントの連携は直接解除され、元のメールアドレスとパスワードでログインできます。

    - パスワードをまだ設定していない場合は、メールで送信されたリンクから新しいパスワードを設定します。パスワードを設定すると、ログイン方法が業務用メールアドレスと新しいパスワードに変更されます。

</Procedures>

### GitHub アカウントとの連携を解除する\{#unlink-from-your-github-account}

![unlink_from_github](https://zdoc-images.s3.us-west-2.amazonaws.com/unlinkfromgithub.png "unlink_from_github")

<Procedures>

1. **Profile** に移動し、**Account Settings** をクリックします。

1. **Unlink from GitHub** をクリックします。

1. **Unlink** をクリックします。

    - パスワードをすでに設定している場合、GitHub アカウントの連携は直接解除され、元のメールアドレスとパスワードでログインできます。

    - パスワードをまだ設定していない場合は、メールで送信されたリンクから新しいパスワードを設定します。パスワードを設定すると、ログイン方法が業務用メールアドレスと新しいパスワードに変更されます。

</Procedures>

## アカウントを閉鎖する\{#close-your-account}

<Admonition type="warning" title="Warning">

アカウントを閉鎖すると、そのアカウントを使用して Zilliz Cloud にログインできなくなります。気が変わってアカウントを再度開く必要がある場合は、[Zilliz Cloud Support Portal](https://support.zilliz.com/hc/en-us) でサポートチケットを作成してください。30 日後、このアカウント内のすべてのデータはクリーンアップされます。

</Admonition>

### 事前準備\{#before-you-start}

続行する前に、次の条件を満たしていることを確認してください。

- クラスターを含むプロジェクトで唯一のプロジェクト管理者である場合は、[プロジェクトのクラスターを削除](./manage-cluster)すること。

- 唯一の組織オーナーである場合は、組織を削除すること。

### 手順\{#procedures}

![delete-account-en](https://zdoc-images.s3.us-west-2.amazonaws.com/delete-account-en.png "delete-account-en")

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) にログインします。

1. 右上隅のプロフィールアイコンをクリックします。**Account Settings** をクリックします。

1. **Account** **Settings** ウィンドウで、**Close Account** ボタンをクリックします。

1. Zilliz Cloud を離れる理由を入力し、フィードバックを送信します。

1. テキストボックスにアカウントのメールアドレスを再度入力します。**Send Verification Code** をクリックし、メールの受信トレイで受け取ったコードを入力します。以下の情報を読み、チェックボックスをオンにします。**Next** をクリックして続行します。

1. アカウントが正常に削除されると、メール通知が届きます。

</Procedures>
