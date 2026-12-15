---
title: "プラットフォームユーザーの管理 | Cloud"
slug: /manage-platform-users
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このガイドでは、Zilliz Cloud の 2 種類のプラットフォームユーザーである組織メンバーとプロジェクトユーザーを紹介し、その管理方法を説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-manage-platform-users
sidebar_label: "プラットフォームユーザーの管理"
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/manage-platform-users/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# プラットフォームユーザーの管理

このガイドでは、Zilliz Cloud の 2 種類のプラットフォームユーザーである組織メンバーとプロジェクトユーザーを紹介し、その管理方法を説明します。

## 組織メンバー\{#organization-members}

組織メンバーは、Zilliz Cloud 組織に所属するユーザーです。コンソールにサインインでき、職責に応じて組織ロール、プロジェクトアクセス、その他の権限が割り当てられる場合があります。

<Admonition type="info" title="Note">

組織メンバーを管理するには、**Organization Owner** や同等のカスタム組織ロールなど、メンバーとロールの管理権限を含む組織ロールが必要です。

</Admonition>

### 組織メンバーを招待する\{#invite-organization-members}

<Admonition type="info" title="Notes">

各組織のメンバーは最大 100 人です。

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

    - 組織ロール：適切な組織ロールを選択します。次の表では、事前定義された組織ロールについて説明します。

        | ロール | 使用する場合 | 注意 |
        | --- | --- | --- |
        | Public | メンバーが、追加のアクセス権が付与される前に、基本のサインインアクセスだけを必要とする場合です。 | すべての組織メンバーに自動的に付与されます。単独で削除することはできません。 |
        | Organization Owner | メンバーが組織の設定、メンバー、ロール、プロジェクト、セキュリティ、請求を管理します。 | 信頼できる管理者にのみ付与してください。 |
        | Billing Admin | メンバーが請求とサブスクリプションを管理します。 | 広範な技術アクセスを必要としない財務部門や調達部門のユーザー向けです。 |

    - （任意）プロジェクトアクセス：プロジェクトと 1 つ以上のプロジェクトロールを選択して、プロジェクトアクセスを設定します。

1. **Invite** をクリックします。

</Procedures>

招待された受信者には招待メールが届き、組織に参加するには 48 時間以内に承諾する必要があります。または、Web コンソールから招待リンクをコピーして、招待者と共有することもできます。

### 招待を取り消すか再送する\{#revoke-or-resend-an-invitation}

ユーザーを組織に招待すると、Zilliz Cloud からユーザーに招待メールが送信されます。ユーザーが承諾する前に、招待を取り消すか再送できます。

次の画像は、招待を取り消すか再送する方法を示しています。

![APzwwVIWWhelahb5pOHcST7XnHd](https://zdoc-images.s3.us-west-2.amazonaws.com/APzwwVIWWhelahb5pOHcST7XnHd.png)

<Procedures>

1. **Access Control** をクリックします。

1. **Members** タブに切り替えます。

1. 保留中の招待を見つけ、**Actions** の **...** をクリックします。

1. **Resend Invitation** または **Revoke Invitation** をクリックします。

</Procedures>

### 組織メンバーのロールを編集する\{#edit-the-roles-of-organization-members}

ユーザーが組織に参加した後、そのユーザーの組織ロールとプロジェクトアクセスを更新できます。ユーザーには、複数の組織ロールと複数のプロジェクトロール割り当てを設定できます。最終的な権限は、すべての直接ロール割り当てとグループベースのロール割り当ての和集合です。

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

メンバー詳細パネルを使用して、メンバーのステータス、組織ロール、プロジェクトアクセス、参加時刻、最終ログイン時刻などの詳細を確認します。

これは、メンバーがプロジェクトにアクセスできる理由、または特定の操作を実行できない理由を確認する場合に役立ちます。

### 組織メンバーを削除する\{#remove-organization-members}

メンバーが組織に所属する必要がなくなったら、そのメンバーを削除します。組織メンバーを削除すると、組織のメンバーシップと、組織内での直接ロール割り当てが削除されます。


<Admonition type="danger" title="Notes">

メンバーを削除すると、その個人用 API キーが無効になり、そのキーを使用するアプリケーションは認証できなくなります。メンバーを削除する前に、影響を受けるアプリケーションを更新して別の有効な認証情報を使用するようにしてください。本番アプリケーションと自動化ワークロードには、[サービスアカウント](/docs/manage-service-accounts) とその API キーを使用してください。メンバーの削除は元に戻せません。

</Admonition>



次の画像は、組織ユーザーを削除する方法を示しています。

![B9ewwOBXBh7PFNbod0VcJX2dnXg](https://zdoc-images.s3.us-west-2.amazonaws.com/B9ewwOBXBh7PFNbod0VcJX2dnXg.png)

<Procedures>

1. **Access Control** をクリックします。

1. **Members** タブに切り替えます。

1. 対象のユーザーを見つけ、**Actions** の **...** をクリックします。

1. **Remove** をクリックします。

1. 削除を確認します。

</Procedures>

### 組織を離脱する\{#leave-an-organization}

メンバーは、アクセスが必要なくなったときに組織を離脱できます。各組織には少なくとも 1 人の Organization Owner を保持する必要があります。Organization Owner が自分だけの場合は、離脱する前に別の Organization Owner を割り当ててください。

<Admonition type="info" title="Note">

組織を離脱すると、別の管理者が再度招待しない限り、その組織とそのリソースにアクセスできなくなります。

</Admonition>

組織を離脱するには、次のいずれかの方法を使用します：

- 組織一覧ページで組織を離脱する場合：

    ![GQYgwcvcHhtLtBbjwqtcOQ0Kn3g](https://zdoc-images.s3.us-west-2.amazonaws.com/GQYgwcvcHhtLtBbjwqtcOQ0Kn3g.png)

    <Procedures>

    1. 組織を特定します。

    1. 組織カードの右下隅にある **...** をクリックします。

    1. **Leave** をクリックします。

    </Procedures>

- 組織に入り、**Organization Members** ページで離脱する場合：

    ![HvXvwczKahhrF5b1Qj5c6mdLnQh](https://zdoc-images.s3.us-west-2.amazonaws.com/HvXvwczKahhrF5b1Qj5c6mdLnQh.png)

    <Procedures>

    1. **Access Control** をクリックします。

    1. **Members** タブに切り替えます。

    1. 自分自身を見つけ、**Actions** の **...** をクリックします。

    1. **Leave** をクリックします。

    1. 操作を確認します。

    </Procedures>

## プロジェクトユーザー\{#project-users}

プロジェクトユーザーはプロジェクトメンバーとも呼ばれ、特定のプロジェクトにアクセスできるユーザーまたはグループです。プロジェクトユーザーを使用すると、広範な組織レベルの権限を付与せずに、プロジェクトのリソースへのアクセスを付与できます。

<Admonition type="info" title="Note">

プロジェクトアクセスは明示的です。プロジェクトロールの割り当ては、特定のプロジェクトを対象とする必要があります。Zilliz Cloud は、現在および将来のすべてのプロジェクトを対象とするプロジェクト横断のワイルドカード割り当てをサポートしていません。

</Admonition>

次の表では、プロジェクトユーザー管理に関連する概念について説明します。

| 概念 | 説明 |
| --- | --- |
| プロジェクトメンバー | 特定のプロジェクトへのアクセス権が付与されているユーザーまたはグループです。 |
| プロジェクトロール | メンバーがプロジェクト内で実行できる操作を制御するロールです。 |
| 直接割り当て | プロジェクト内でユーザーに直接割り当てられたロールです。 |
| グループ割り当て | グループに割り当てられたロールです。グループ内のユーザーは、そのロールの権限を継承します。 |
| 実効アクセス | 直接のプロジェクトロールとグループベースのプロジェクトロールの和集合です。 |

### プロジェクトメンバーを招待する\{#invite-project-members}

プロジェクトアクセスを付与するには、ユーザーまたはグループをプロジェクトメンバーとして招待し、1 つ以上のプロジェクトロールを割り当てます。

次の画像は、プロジェクトユーザーを招待する方法を示しています。

![WCxgw9gEqhFvxMb1vw5cEAIGnce](https://zdoc-images.s3.us-west-2.amazonaws.com/WCxgw9gEqhFvxMb1vw5cEAIGnce.png)

<Procedures>

1. Zilliz Cloud コンソールで、対象のプロジェクトを開きます。

1. **Access Control** に移動します。

1. **Members** タブに切り替えます。

1. **Invite Member** をクリックします。

1. 招待するユーザーのメールアドレスを入力するか、ユーザーを選択します。

1. 1 つ以上のプロジェクトロールを選択します。次の表では、プロジェクトロールについて説明します。

    | ロール | 最適な用途 | 一般的なアクセス権 |
    | --- | --- | --- |
    | Project Admin | プロジェクト所有者およびプラットフォーム管理者。 | メンバー、ロール、クラスターのライフサイクル、コンピューティング、データアクセスを含む、プロジェクトの完全な管理です。 |
    | Data Admin | データベース管理者およびプラットフォームエンジニア。 | プロビジョニング権限なしで、プロジェクトデータを完全に管理します。 |
    | Data Operator | データエンジニアおよびアプリケーション運用者。 | プロジェクトの完全な管理権限なしで、データの読み取りおよび書き込み操作を実行します。 |
    | Data Viewer | アナリスト、開発者、読み取り専用アプリケーション。 | 書き込みアクセスなしで、リソースの読み取り、クエリ、および検査を実行します。 |
    | Custom project role | 最小権限のプロジェクトアクセスを必要とするチーム。 | ロールで構成された権限セットによって異なります。 |

1. **Invite** をクリックします。

</Procedures>

<Admonition type="info" title="Note">

ユーザーをプロジェクトに招待し、そのユーザーがまだ組織メンバーでない場合、ユーザーは招待を承諾した後に組織のメンバーになります。

</Admonition>

### プロジェクトメンバーのロールを編集する\{#edit-the-roles-of-project-members}

メンバーの職責が変わったら、プロジェクトアクセスを編集します。たとえば、ユーザーを Data Viewer から Data Operator に変更できます。

次の画像は、プロジェクトユーザーのロールを編集する方法を示しています。

![BpgTwmFtVhskOXbg0mxcwrqPn4f](https://zdoc-images.s3.us-west-2.amazonaws.com/BpgTwmFtVhskOXbg0mxcwrqPn4f.png)

<Procedures>

1. **Access Control** に移動します。

1. **Members** タブに切り替えます。

1. 対象のメンバーを見つけ、**Actions** のペンアイコン（**Edit Role**）をクリックします。

1. 割り当てられたプロジェクトロールを更新します。

1. **Save** をクリックします。

</Procedures>

### プロジェクトメンバーを削除する\{#remove-project-members}

プロジェクトへのアクセスが不要になったら、プロジェクトユーザーまたはグループを削除します。プロジェクトアクセスを削除しても、ユーザーは組織から削除されません。

次の画像は、プロジェクトユーザーを削除する方法を示しています。

![Y05Lw38LohlzEBbDIKZcNLwUnfh](https://zdoc-images.s3.us-west-2.amazonaws.com/Y05Lw38LohlzEBbDIKZcNLwUnfh.png)

<Procedures>

1. **Access Control** をクリックします。

1. **Members** タブに切り替えます。

1. 対象のユーザーを見つけ、**Actions** の **...** をクリックします。

1. **Remove** をクリックします。

1. 削除を確認します。

</Procedures>

### プロジェクトを離脱する\{#leave-a-project}

ユーザーは、アクセスが必要なくなったときにプロジェクトを離脱できます。各プロジェクトには少なくとも 1 人の Project Admin を保持する必要があります。Project Admin が自分だけの場合は、離脱する前に別の Project Admin を割り当ててください。

<Admonition type="info" title="Note">

プロジェクトを離脱すると、別の管理者が再度招待しない限り、そのプロジェクトとそのリソースにアクセスできなくなります。

</Admonition>

次の画像は、プロジェクトを離脱する方法を示しています。

![HdwPw8fTxhaPCHbNzK0cHrhsnB8](https://zdoc-images.s3.us-west-2.amazonaws.com/HdwPw8fTxhaPCHbNzK0cHrhsnB8.png)

<Procedures>

1. **Access Control** をクリックします。

1. **Members** タブに切り替えます。

1. 自分自身を見つけ、**Actions** の **...** をクリックします。

1. **Leave** をクリックします。

1. 操作を確認します。

</Procedures>
