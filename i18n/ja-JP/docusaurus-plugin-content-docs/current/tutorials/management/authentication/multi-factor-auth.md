---
title: "MFA | Cloud"
slug: /multi-factor-auth
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "認証は、Zilliz Cloud にサインインするときに本人確認を行います。このプロセスを強化するため、Zilliz Cloud は多要素認証（MFA）をサポートしています。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-multi-factor-auth
sidebar_label: "MFA"
sidebar_position: 4
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/multi-factor-auth/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# MFA

認証は、Zilliz Cloud にサインインするときに本人確認を行います。このプロセスを強化するため、Zilliz Cloud は多要素認証（MFA）をサポートしています。

MFA を有効にすると、ログイン時に 2 つの要素を入力する必要があります。

- アカウントのパスワード

- 認証アプリ（Google Authenticator、Microsoft Authenticator など）から取得する TOTP（時刻ベースのワンタイムパスワード）

<Admonition type="info" title="Notes">

Zilliz Cloud は、アカウントのセキュリティ強化のため MFA をアップグレードしました。**2025年11月25日**から、メールベースの MFA は非推奨になります。以前にメールベースの MFA を使用していたユーザーは、TOTP 認証アプリに切り替える必要があります。

</Admonition>

## 考慮事項\{#considerations}

- **SSO との互換性**: 組織で [SSO](./single-sign-on) が有効になっている場合、MFA は ID プロバイダー（IdP）によって管理されます。この場合は、IdP アカウントで MFA を構成するか、Organization Owner に問い合わせて支援を依頼してください。

- **ログイン方法の互換性**: Zilliz Cloud の組み込み MFA 機能は、メールアドレスとパスワードで登録したユーザーだけが利用できます。

    - アカウントが Google にリンクされている場合、MFA は Google によって管理されます。詳細については、[2 段階認証を有効にする](https://support.google.com/accounts/answer/185839?hl=en&ref_topic=7189195&sjid=2449417013251062800-AP) を参照してください。

    - アカウントが GitHub にリンクされている場合、MFA は GitHub によって管理されます。詳細については、[2 要素認証を構成する](https://docs.github.com/en/authentication/securing-your-account-with-two-factor-authentication-2fa/configuring-two-factor-authentication) を参照してください。

## MFA を有効にする\{#enable-mfa}

以下のデモでは、自分のアカウントで MFA を有効にする方法を示します。デモでは Microsoft Authenticator を例として使用していますが、TOTP 対応の認証アプリであればどれでも使用できます。

<Supademo id="cmi72ns5s4jwob7b4ul2t1zz5" title=""  />

<Procedures>

1. 右上隅のプロフィールをクリックします。

1. **Account Settings** をクリックします。

1. **Multi-Factor Authentication (MFA)** の横にあるスイッチをオンにします。

1. アカウントのパスワードを入力し、**Enable** をクリックします。

1. メールの受信トレイで認証コードを確認します。Zilliz Cloud の UI に認証コードを入力し、**Confirm** をクリックします。

1. 認証アプリを使用して QR コードをスキャンします。

1. 認証アプリで認証コードを確認します。Zilliz Cloud の UI に入力し、**>** をクリックして続行します。

1. 構成が成功した旨のメッセージが表示されます。

</Procedures>

## MFA を無効にする\{#disable-mfa}

<Admonition type="info" title="Notes">

組織で [MFA の強制](./multi-factor-auth#enforce-mfa-for-all-organization-users) が有効になっている場合、アカウントの MFA を無効にすることはできません。

</Admonition>

以下のデモでは、自分のアカウントで MFA を無効にする方法を示します。

<Supademo id="cmi7297fo4jq8b7b448ydxlhk" title=""  />

<Procedures>

1. 右上隅のプロフィールをクリックします。

1. **Account Settings** をクリックします。

1. **Multi-Factor Authentication (MFA)** の横にあるスイッチをオフにします。

1. **Disable** をクリックします。

1. メールの受信トレイで認証コードを確認します。Zilliz Cloud の UI に認証コードを入力し、**Disable** をクリックします。

1. 構成が成功した旨のメッセージが表示されます。

</Procedures>

## すべての組織ユーザーに MFA を強制する\{#enforce-mfa-for-all-organization-users}

<Admonition type="info" title="Notes">

この機能にアクセスするには、Organization Owner である必要があります。

この機能を使用するには、有効な支払い方法、**Enterprise** プロジェクト、および **Dedicated** クラスターが必要です。

</Admonition>

組織レベルの MFA 強制が有効になっている場合、次のようになります。

- 組織内のすべてのユーザーは、サインインするために [MFA を設定](./multi-factor-auth#enable-mfa) する必要があります。

- MFA をまだ有効にしていないユーザーは、次回ログイン時に MFA の設定を求められます。

- MFA の設定を完了しないユーザーは、組織にアクセスできません。

以下のデモでは、組織に MFA を強制する方法を示します。

<Supademo id="cmi71danb4is0b7b4eogo3s07" title=""  />

<Procedures>

1. **Organization Settings** に移動します。

1. **Enforce MFA** の横にあるスイッチをオンにします。

1. **Confirm** をクリックします。

1. 構成が成功した旨のメッセージが表示されます。

</Procedures>

## 組織の MFA 強制を無効にする\{#disable-mfa-enforcement-for-organization}

<Admonition type="info" title="Notes">

この機能にアクセスするには、Organization Owner である必要があります。

</Admonition>

組織レベルの MFA 強制が無効になっている場合、次のようになります。

- ユーザーは、組織にアクセスするために MFA を設定する必要がなくなります。

- MFA をすでに有効にしているユーザーは、既存の設定を維持し、自分のアカウントで [MFA を無効にする](./multi-factor-auth#disable-mfa) ことを選択できます。

以下のデモでは、組織の MFA 強制を無効にする方法を示します。

<Supademo id="cmi71q0gk4j6hb7b4xiywity3" title=""  />

<Procedures>

1. **Organization Settings** に移動します。

1. **Enforce MFA** の横にあるスイッチをオフにします。

1. **Confirm** をクリックします。

1. 構成が成功した旨のメッセージが表示されます。

</Procedures>

## トラブルシューティング\{#troubleshooting}

1. **認証アプリにアクセスできなくなった場合はどうすればよいですか？**

    認証アプリにアクセスできなくなったために MFA を完了できない、またはログインできない場合は、Organization Owner に連絡するか、[Zilliz Cloud サポートに問い合わせて](http://support.zilliz.com) 支援を依頼してください。

1. **アカウントで SSO を使用しています。MFA はどのように処理されますか？**

    組織で SSO が有効になっている場合、MFA は Zilliz Cloud ではなく ID プロバイダー（IdP）によって管理されます。IdP アカウントで MFA を構成するか、Organization Owner に連絡してください。

1. **MFA を無効にできないのはなぜですか？**

    組織で MFA の強制が有効になっている場合、自分のアカウントで MFA をオフにすることはできません。

1.  **MFA 強制後に一部のユーザーがロックアウトされました。どうすればよいですか？**

    ログイン時に MFA 設定を求められたら、それらのユーザーに設定を完了するよう依頼してください。それでも組織にアクセスできない場合は、[Zilliz Cloud サポートに問い合わせて](http://support.zilliz.com) 支援を依頼してください。
