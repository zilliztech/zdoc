---
title: "MFA | Cloud"
slug: /multi-factor-auth
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "認証は、Zilliz Cloud へのサインイン時に本人確認を行うものです。このプロセスを強化するため、Zilliz Cloud は多要素認証（MFA）をサポートしています。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-multi-factor-auth
sidebar_label: "MFA"
sidebar_position: 97
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/multi-factor-auth/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# MFA

認証は、Zilliz Cloud へのサインイン時に本人確認を行うものです。このプロセスを強化するため、Zilliz Cloud は多要素認証（MFA）をサポートしています。

MFA が有効になっている場合は、ログイン時に次の 2 つの要素を提供する必要があります。

- アカウントのパスワード

- 認証アプリ（例：Google Authenticator、Microsoft Authenticator など）から取得した TOTP（time-based one-time password）

<Admonition type="info" title="Notes">

Zilliz Cloud は、アカウントのセキュリティを強化するために MFA をアップグレードしました。**November 25, 2025** 以降、メールベースの MFA は非推奨となります。以前にメールベースの MFA を使用していたユーザーは、TOTP 認証アプリに切り替える必要があります。

</Admonition>

## Considerations\{#considerations}

- **SSO との互換性**：組織で [SSO](./single-sign-on) が有効になっている場合、MFA は ID プロバイダー（IdP）によって管理されます。この場合は、IdP アカウントで MFA を設定するか、Organization Owner に問い合わせて支援を求めてください。

- **ログイン方法との互換性**：Zilliz Cloud の組み込み MFA 機能は、メールアドレスとパスワードで登録したユーザーのみが利用できます。

    - アカウントが Google にリンクされている場合、MFA は Google によって管理されます。詳細については、[2 段階認証プロセスを有効にする](https://support.google.com/accounts/answer/185839?hl=en&ref_topic=7189195&sjid=2449417013251062800-AP) を参照してください。

    - アカウントが GitHub にリンクされている場合、MFA は GitHub によって管理されます。詳細については、[2 要素認証を設定する](https://docs.github.com/en/authentication/securing-your-account-with-two-factor-authentication-2fa/configuring-two-factor-authentication) を参照してください。

## Enable MFA\{#enable-mfa}

次のデモでは、ご自身のアカウントで MFA を有効にする方法を示します。デモでは Microsoft Authenticator を例として使用していますが、TOTP 対応の認証アプリであればどれでも使用できます。

<Supademo id="cmi72ns5s4jwob7b4ul2t1zz5" title=""  />

<Procedures>

1. 右上隅のプロフィールをクリックします。

1. **Account Settings** をクリックします。

1. **Multi-Factor Authentication (MFA)** の横にあるスイッチをオンにします。

1. アカウントのパスワードを入力し、**Enable** をクリックします。

1. メールの受信トレイに届いた確認コードを確認します。Zilliz Cloud UI にコードを入力し、**Confirm** をクリックします。

1. 認証アプリを使用して QR コードをスキャンします。

1. 認証アプリに表示される確認コードを確認します。Zilliz Cloud UI にコードを入力し、**>** をクリックして続行します。

1. 構成が正常に完了したことを示すメッセージが表示されます。

</Procedures>

## Disable MFA\{#disable-mfa}

<Admonition type="info" title="Notes">

組織で [MFA の適用](./multi-factor-auth#enforce-mfa-for-all-organization-users) が有効になっている場合、アカウントの MFA を無効にすることはできません。

</Admonition>

次のデモでは、ご自身のアカウントで MFA を無効にする方法を示します。

<Supademo id="cmi7297fo4jq8b7b448ydxlhk" title=""  />

<Procedures>

1. 右上隅のプロフィールをクリックします。

1. **Account Settings** をクリックします。

1. **Multi-Factor Authentication (MFA)** の横にあるスイッチをオフにします。

1. **Disable** をクリックします。

1. メールの受信トレイに届いた確認コードを確認します。Zilliz Cloud UI にコードを入力し、**Disable** をクリックします。

1. 構成が正常に完了したことを示すメッセージが表示されます。

</Procedures>

## Enforce MFA for all organization users\{#enforce-mfa-for-all-organization-users}

<Admonition type="info" title="Notes">

この機能にアクセスするには、Organization Owner である必要があります。

この機能を使用するには、有効な支払い方法、**Enterprise** プロジェクト、および **Dedicated** クラスターが必要です。

</Admonition>

組織レベルの MFA 適用が有効になっている場合、次のようになります。

- 組織内のすべてのユーザーは、サインインするために [MFA を設定する](./multi-factor-auth#enable-mfa) 必要があります。

- MFA をまだ有効にしていないユーザーには、次回ログイン時に MFA の設定を求められます。

- MFA の設定を完了しないユーザーは、組織にアクセスできなくなります。

次のデモでは、組織に MFA を適用する方法を示します。

<Supademo id="cmi71danb4is0b7b4eogo3s07" title=""  />

<Procedures>

1. **Organization Settings** に移動します。

1. **Enforce MFA** の横にあるスイッチをオンにします。

1. **Confirm** をクリックします。

1. 構成が正常に完了したことを示すメッセージが表示されます。

</Procedures>

## Disable MFA enforcement for organization\{#disable-mfa-enforcement-for-organization}

<Admonition type="info" title="Notes">

この機能にアクセスするには、Organization Owner である必要があります。

</Admonition>

組織レベルの MFA 適用が無効になっている場合、次のようになります。

- ユーザーは、組織にアクセスするために MFA を設定する必要がなくなります。

- すでに MFA を有効にしているユーザーは既存の設定を維持し、自身のアカウントで [MFA を無効にする](./multi-factor-auth#disable-mfa) ことを選択できます。

次のデモでは、組織に対する MFA の適用を無効にする方法を示します。

<Supademo id="cmi71q0gk4j6hb7b4xiywity3" title=""  />

<Procedures>

1. **Organization Settings** に移動します。

1. **Enforce MFA** の横にあるスイッチをオフにします。

1. **Confirm** をクリックします。

1. 構成が正常に完了したことを示すメッセージが表示されます。

</Procedures>

## Troubleshooting\{#troubleshooting}

1. **認証アプリにアクセスできなくなった場合、どうすればよいですか？**

    認証アプリにアクセスできなくなったために MFA を完了できない場合、またはログインできない場合は、Organization Owner に連絡するか、[Zilliz Cloud サポート](http://support.zilliz.com) に問い合わせて支援を求めてください。

1. **アカウントで SSO を使用しています。MFA はどのように処理されますか？**

    組織で SSO が有効になっている場合、MFA は Zilliz Cloud ではなく、ID プロバイダー（IdP）によって管理されます。IdP アカウントで MFA を設定するか、Organization Owner に問い合わせてください。

1. **MFA を無効にできないのはなぜですか？**

    組織で MFA の適用が有効になっている場合、自身のアカウントで MFA をオフにすることはできません。

1. **Organization Owner ですが、MFA の適用後に一部のユーザーがロックアウトされました。どうすればよいですか？**

    ログイン時にプロンプトが表示されたら、それらのユーザーに MFA の設定を完了するよう依頼してください。それでも組織にアクセスできない場合は、[Zilliz Cloud サポート](http://support.zilliz.com) に問い合わせて支援を求めてください。
