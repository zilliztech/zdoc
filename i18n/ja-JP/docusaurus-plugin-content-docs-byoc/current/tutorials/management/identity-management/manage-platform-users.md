---
title: "プラットフォームユーザーの管理 | BYOC"
slug: /manage-platform-users
sidebar_label: "プラットフォームユーザーの管理"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このガイドでは、Zilliz Cloud の 2 種類のプラットフォームユーザー（組織メンバーとプロジェクトユーザー）を紹介し、その管理方法について説明します。 | BYOC"
type: origin
token: XvTLwH1TEiEHdJksnyIcMCixnic
sidebar_position: 2
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


import Procedures from '@site/src/components/Procedures';

# プラットフォームユーザーの管理

このガイドでは、Zilliz Cloud の 2 種類のプラットフォームユーザー（組織メンバーとプロジェクトユーザー）を紹介し、その管理方法について説明します。

## 組織メンバー\{#organization-members}

組織メンバーは、Zilliz Cloud 組織に所属するユーザーです。組織メンバーはコンソールにサインインでき、職責に応じて組織ロール、プロジェクトへのアクセス権、その他の権限が割り当てられる場合があります。

<Admonition type="info" title="Note">

組織メンバーを管理するには、**Organization Owner** または同等のカスタム組織ロールなど、メンバーとロールの管理権限を含む組織ロールが必要です。

</Admonition>

### 組織メンバーを招待する\{#invite-organization-members}

<Admonition type="info" title="Notes">

各組織のメンバーは最大 100 名です。

</Admonition>

次の画像は、組織メンバーを招待する方法を示しています。

![PD1vwZlSihQVSZbGiVpcGr9Vnic](https://zdoc-images.s3.us-west-2.amazonaws.com/PD1vwZlSihQVSZbGiVpcGr9Vnic.png)

<Procedures>

1. Zilliz Cloud コンソールで、対象の組織に移動します。

1. **Access Control** に移動します。

1. **Members** タブに切り替えます。

1. **Invite Member** をクリックします。

1. 次の情報を入力します：

    - メールアドレス：1 つ以上のメールアドレスを入力できます。

    - 組織ロール：適切な組織ロールを選択します。次の表は、定義済みの組織ロールを説明しています。

        | ロール | 使用する状況 | 注記 |
        | --- | --- | --- |
        | Public | メンバーが、追加のアクセス権を付与される前に、基本的なサインインアクセスだけを必要とする場合。 | すべての組織メンバーに自動的に付与されます。単独では削除できません。 |
        | Organization Owner | メンバーが組織の設定、メンバー、ロール、プロジェクト、セキュリティ、課金を管理する場合。 | 信頼できる管理者にのみ付与してください。 |
        | Billing Admin | メンバーが課金とサブスクリプションを管理する場合。 | 広範な技術アクセスを必要としない財務および調達部門のユーザー向けです。 |

    - （任意）プロジェクトアクセス：プロジェクトと 1 つ以上のプロジェクトロールを選択して、プロジェクトアクセスを設定します。

1. **Invite** をクリックします。

</Procedures>

招待されたユーザーには招待メールが届き、組織に参加するには 48 時間以内にその招待を承諾する必要があります。または、Web コンソールから招待リンクをコピーして、招待先のユーザーに共有できます。

### 招待を取り消すまたは再送する\{#revoke-or-resend-an-invitation}

ユーザーを組織に招待すると、Zilliz Cloud からそのユーザーに招待メールが送信されます。ユーザーが承諾する前に、招待を取り消すか再送できます。

次の画像は、招待を取り消すまたは再送する方法を示しています。

![APzwwVIWWhelahb5pOHcST7XnHd](https://zdoc-images.s3.us-west-2.amazonaws.com/APzwwVIWWhelahb5pOHcST7XnHd.png)

<Procedures>

1. **Access Control** をクリックします。

1. **Members** タブに切り替えます。

1. 保留中の招待を見つけ、**Actions** の **...** をクリックします。

1. **Resend Invitation** または **Revoke Invitation** をクリックします。

</Procedures>

### 組織メンバーのロールを編集する\{#edit-the-roles-of-organization-members}

ユーザーが組織に参加した後、そのユーザーの組織ロールとプロジェクトアクセスを更新できます。ユーザーには複数の組織ロールと複数のプロジェクトロールの割り当てを設定できます。最終的な権限は、直接のロール割り当てとグループベースのロール割り当てすべての和集合です。

次の画像は、組織ユーザーのロールを編集する方法を示しています。

![GWNRwg2P8hVKvLb3ZiZcvAcFn0c](https://zdoc-images.s3.us-west-2.amazonaws.com/GWNRwg2P8hVKvLb3ZiZcvAcFn0c.png)

<Procedures>

1. **Access Control** をクリックします。

1. **Members** タブに切り替えます。

1. 対象のメンバーを見つけ、**Actions** のペンアイコン（**Edit Role**）をクリックします。

1. 組織ロールとプロジェクトアクセスを更新します。

1. Save をクリックします。

</Procedures>

### 組織メンバーの詳細を表示する\{#view-organization-member-details}

メンバーの詳細パネルを使用して、メンバーのステータス、組織ロール、プロジェクトアクセス、参加日時、最終ログイン日時、その他の詳細を確認します。

これは、メンバーがプロジェクトにアクセスできる理由や、特定の操作を実行できない理由を確認する場合に役立ちます。

### 組織メンバーを削除する\{#remove-organization-members}

メンバーが組織に所属する必要がなくなったら、そのメンバーを削除します。組織メンバーを削除すると、組織メンバーシップと組織内の直接のロール割り当てが削除されます。

<Admonition type="danger" title="Notes">

メンバーを削除すると、そのメンバーの個人用 API キーが無効になり、そのキーを使用するアプリケーションは認証できなくなります。メンバーを削除する前に、影響を受けるアプリケーションが別の有効な認証情報を使用するように更新してください。本番アプリケーションと自動化ワークロードでは、[サービスアカウント](./manage-service-accounts) とその API キーを使用してください。メンバーの削除は元に戻せません。

</Admonition>

次の画像は、組織ユーザーを削除する方法を示しています。

![B9ewwOBXBh7PFNbod0VcJX2dnXg](https://zdoc-images.s3.us-west-2.amazonaws.com/B9ewwOBXBh7PFNbod0VcJX2dnXg.png)

<Procedures>

1. **Access Control** をクリックします。

1. **Members** タブに切り替えます。

1. 対象のユーザーを見つけ、**Actions** の **...** をクリックします。

1. **Remove** をクリックします。

1. 削除を確定します。

</Procedures>

### 組織から脱退する\{#leave-an-organization}

メンバーは、アクセスが必要なくなったら組織から脱退できます。各組織には少なくとも 1 名の Organization Owner を残す必要があります。自分だけが Organization Owner の場合は、脱退する前に別の Organization Owner を割り当ててください。

<Admonition type="info" title="Note">

組織から脱退すると、別の管理者から再度招待されない限り、その組織とそのリソースにアクセスできなくなります。

</Admonition>

組織から脱退するには、次のいずれかの方法を使用します：

- 組織一覧ページで組織から脱退する：

    ![GQYgwcvcHhtLtBbjwqtcOQ0Kn3g](https://zdoc-images.s3.us-west-2.amazonaws.com/GQYgwcvcHhtLtBbjwqtcOQ0Kn3g.png)

    <Procedures>

    1. 組織を特定します。

    1. 組織カードの右下隅にある **...** をクリックします。

    1. **Leave** をクリックします。

    </Procedures>

- 組織に入り、**Organization Members** ページで脱退する：

    ![HvXvwczKahhrF5b1Qj5c6mdLnQh](https://zdoc-images.s3.us-west-2.amazonaws.com/HvXvwczKahhrF5b1Qj5c6mdLnQh.png)

    <Procedures>

    1. **Access Control** をクリックします。

    1. **Members** タブに切り替えます。

    1. 自分自身を見つけ、**Actions** の **...** をクリックします。

    1. **Leave** をクリックします。

    1. 操作を確定します。

    </Procedures>

## プロジェクトユーザー\{#project-users}

プロジェクトユーザーは、プロジェクトメンバーとも呼ばれ、特定のプロジェクトへのアクセス権を持つユーザーまたはグループです。プロジェクトユーザーを使用すると、組織レベルの広範な権限を付与せずに、プロジェクトリソースへのアクセス権を付与できます。

<Admonition type="info" title="Note">

プロジェクトへのアクセスは明示的です。プロジェクトロールの割り当てでは、特定のプロジェクトを対象にする必要があります。Zilliz Cloud は、現在および将来のすべてのプロジェクトを対象とするクロスプロジェクトのワイルドカード割り当てをサポートしていません。

</Admonition>

次の表は、プロジェクトユーザーの管理に関連する概念を説明しています。

| 概念 | 説明 |
| --- | --- |
| プロジェクトメンバー | 特定のプロジェクトへのアクセス権が付与されたユーザーまたはグループ。 |
| プロジェクトロール | メンバーがプロジェクト内で実行できる操作を制御するロール。 |
| 直接割り当て | プロジェクト内でユーザーに直接割り当てられたロール。 |
| グループ割り当て | グループに割り当てられたロール。グループ内のユーザーは、そのロールの権限を継承します。 |
| 有効なアクセス権 | 直接プロジェクトロールとグループベースのプロジェクトロールの和集合。 |

### プロジェクトメンバーを招待する\{#invite-project-members}

プロジェクトへのアクセス権を付与するには、ユーザーまたはグループをプロジェクトメンバーとして招待し、1 つ以上のプロジェクトロールを割り当てます。

次の画像は、プロジェクトユーザーを招待する方法を示しています。

![WCxgw9gEqhFvxMb1vw5cEAIGnce](https://zdoc-images.s3.us-west-2.amazonaws.com/WCxgw9gEqhFvxMb1vw5cEAIGnce.png)

<Procedures>

1. Zilliz Cloud コンソールで、対象のプロジェクトを開きます。

1. **Access Control** に移動します。

1. **Members** タブに切り替えます。

1. **Invite Member** をクリックします。

1. 招待するユーザーのメールアドレスを入力するか、ユーザーを選択します。

1. 1 つ以上のプロジェクトロールを選択します。次の表は、プロジェクトロールを説明しています。

    | ロール | 最適な用途 | 一般的なアクセス権 |
    | --- | --- | --- |
    | Project Admin | プロジェクトの所有者およびプラットフォーム管理者 | メンバー、ロール、クラスターのライフサイクル、コンピューティング、データアクセスを含む、プロジェクトの完全な管理 |
    | Data Admin | データベース管理者およびプラットフォームエンジニア | プロビジョニング権限を除く、プロジェクトデータの完全な管理 |
    | Data Operator | データエンジニアおよびアプリケーションオペレーター | プロジェクトの完全な管理権限を除く、データの読み取りおよび書き込み操作 |
    | Data Viewer | アナリスト、開発者、読み取り専用アプリケーション | 書き込みアクセス権を除く、リソースの読み取り、クエリ、検査 |
    | Custom project role | 最小権限のプロジェクトアクセスを必要とするチーム | ロールで構成された権限セットによって異なります。 |

1. **Invite** をクリックします。

</Procedures>

<Admonition type="info" title="Note">

ユーザーをプロジェクトに招待し、そのユーザーがまだ組織メンバーでない場合、招待を承諾した後にそのユーザーは組織のメンバーになります。

</Admonition>

### プロジェクトメンバーのロールを編集する\{#edit-the-roles-of-project-members}

メンバーの職責が変わったら、プロジェクトへのアクセスを編集します。たとえば、ユーザーを Data Viewer から Data Operator に変更できます。

次の画像は、プロジェクトユーザーのロールを編集する方法を示しています。

![BpgTwmFtVhskOXbg0mxcwrqPn4f](https://zdoc-images.s3.us-west-2.amazonaws.com/BpgTwmFtVhskOXbg0mxcwrqPn4f.png)

<Procedures>

1. **Access Control** に移動します。

1. **Members** タブに切り替えます。

1. 対象のメンバーを見つけ、**Actions** のペンアイコン（**Edit Role**）をクリックします。

1. 割り当て済みのプロジェクトロールを更新します。

1. **Save** をクリックします。

</Procedures>

### プロジェクトメンバーを削除する\{#remove-project-members}

プロジェクトへのアクセスが不要になったユーザーまたはグループを削除します。プロジェクトへのアクセスを削除しても、ユーザーは組織から削除されません。

次の画像は、プロジェクトユーザーを削除する方法を示しています。

![Y05Lw38LohlzEBbDIKZcNLwUnfh](https://zdoc-images.s3.us-west-2.amazonaws.com/Y05Lw38LohlzEBbDIKZcNLwUnfh.png)

<Procedures>

1. **Access Control** をクリックします。

1. **Members** タブに切り替えます。

1. 対象のユーザーを見つけ、**Actions** の **...** をクリックします。

1. **Remove** をクリックします。

1. 削除を確定します。

</Procedures>

### プロジェクトから脱退する\{#leave-a-project}

ユーザーは、アクセスが必要なくなったらプロジェクトから脱退できます。各プロジェクトには少なくとも 1 名の Project Admin を残す必要があります。自分だけが Project Admin の場合は、脱退する前に別の Project Admin を割り当ててください。

<Admonition type="info" title="Note">

プロジェクトから脱退すると、別の管理者から再度招待されない限り、そのプロジェクトとそのリソースにアクセスできなくなります。

</Admonition>

次の画像は、プロジェクトから脱退する方法を示しています。

![HdwPw8fTxhaPCHbNzK0cHrhsnB8](https://zdoc-images.s3.us-west-2.amazonaws.com/HdwPw8fTxhaPCHbNzK0cHrhsnB8.png)

<Procedures>

1. **Access Control** をクリックします。

1. **Members** タブに切り替えます。

1. 自分自身を見つけ、**Actions** の **...** をクリックします。

1. **Leave** をクリックします。

1. 操作を確定します。

</Procedures>
