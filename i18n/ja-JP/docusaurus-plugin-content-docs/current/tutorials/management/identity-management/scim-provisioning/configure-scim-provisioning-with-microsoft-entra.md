---
title: "Microsoft Entra を使用した SCIM プロビジョニングの構成 | Cloud"
slug: /configure-scim-provisioning-with-microsoft-entra
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このガイドでは、Microsoft Entra から Zilliz Cloud への SCIM プロビジョニングを構成する方法について説明します。SCIM プロビジョニングを使用すると、Microsoft Entra は組織のユーザーを Zilliz Cloud 組織にプロビジョニングできます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-configure-scim-provisioning-with-microsoft-entra
sidebar_label: "Microsoft Entra を使用した SCIM プロビジョニングの構成"
sidebar_position: 69
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/configure-scim-provisioning-with-microsoft-entra/source.md"

---

import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# Microsoft Entra を使用した SCIM プロビジョニングの構成

このガイドでは、Microsoft Entra から Zilliz Cloud への SCIM プロビジョニングを構成する方法について説明します。SCIM プロビジョニングを使用すると、Microsoft Entra は組織のユーザーを Zilliz Cloud 組織にプロビジョニングできます。

組織ですでに Microsoft Entra を SSO に使用している場合は、ユーザーのサインインに既存の SSO アプリケーションを引き続き使用してください。SCIM プロビジョニングは、専用のエンタープライズアプリケーションで個別に構成します。SSO、SCIM、同期済みグループ、Access Control が連携する仕組みの概要については、[SCIM プロビジョニングの概要](./scim-provisioning-overview) を参照してください。

次の図は、Zilliz Cloud と Microsoft Entra の間のセットアップフローを示しています。

![BBAQwwUhEhlqlSbaHaMc03binef](https://zdoc-images.s3.us-west-2.amazonaws.com/BBAQwwUhEhlqlSbaHaMc03binef.png)

## 事前準備\{#before-you-start}

- Zilliz Cloud 組織の SSO を構成し、確認済みであること。

- SCIM プロビジョニングを構成する Zilliz Cloud 組織の **Organization Owner** であること。

- Microsoft Entra でエンタープライズアプリケーションとそのプロビジョニング構成を作成または管理できること。

## ステップ 1: Zilliz Cloud で SCIM ベース URL と API トークンを取得する\{#step-1-get-the-scim-base-url-and-api-token-in-zilliz-cloud}

Zilliz Cloud の SCIM プロビジョニング設定では、Microsoft Entra が Zilliz Cloud SCIM API を呼び出すために必要な接続の詳細情報が提供されます。

<Supademo id="cmryemjll4vptqmblonpseggo" title=""  />

<Procedures>

1. 左側のナビゲーションペインで **Settings** をクリックします。

1. **System for Cross-domain Identity Management (SCIM)** までスクロールし、**Enable** をクリックします。

1. **Enable SCIM** ダイアログで **Enable** をクリックします。

1. **SCIM Base URL** と **SCIM API Token** をコピーします。

</Procedures>

これらの値は、Microsoft Entra でプロビジョニングを構成するときに使用します。SCIM API Token はシークレットとして扱ってください。

## ステップ 2: Microsoft Entra で SCIM アプリを作成する\{#step-2-create-a-scim-app-in-microsoft-entra}

SCIM プロビジョニング用のギャラリー外エンタープライズアプリケーションを作成します。組織に専用の Zilliz Cloud SCIM エンタープライズアプリケーションがすでにある場合は、新たに作成せず、そのアプリケーションを選択してください。Microsoft の一般的なギャラリー外 SCIM ワークフローについては、[SCIM エンドポイントのプロビジョニングを開発および計画する](https://learn.microsoft.com/en-us/entra/identity/app-provisioning/use-scim-to-provision-users-and-groups) を参照してください。

<Supademo id="cms5susfa2kc0qmqq7cotjnk4" title=""  />

<Procedures>

1. Microsoft Entra 管理センターで、**Entra ID** > **Enterprise apps** に移動します。

1. **+ New application** をクリックし、続いて **+ Create your own application** をクリックします。

1. アプリケーションの名前を入力します。

1. **Integrate any other application you don't find in the gallery** を選択し、**Create** をクリックします。

</Procedures>

## ステップ 3: Microsoft Entra で SCIM プロビジョニングを構成する\{#step-3-configure-scim-provisioning-in-microsoft-entra}

Zilliz Cloud の SCIM 認証情報を使用して、エンタープライズアプリケーションを構成します。Microsoft は、ギャラリー外の SCIM プロビジョニング向けに **Tenant URL**、**Secret Token**、**Test Connection** を文書化しています。ワークフロー全体については、[ユーザーの自動プロビジョニングを構成する](https://learn.microsoft.com/en-us/entra/identity/app-provisioning/configure-automatic-user-provisioning-portal) を参照してください。

<Supademo id="cms5sxpdo2kf0qmqqll9p00kk" title=""  />

<Procedures>

1. エンタープライズアプリケーションで **Provisioning** を開き、**+ New configuration** をクリックします。

1. **Tenant URL** に、Zilliz Cloud の **SCIM Base URL** を入力します。

1. **Secret Token** に、Zilliz Cloud の **SCIM API Token** を入力します。

1. **Test Connection** をクリックします。

1. 接続テストが成功したら、**Create** をクリックします。

</Procedures>

SCIM API Token はベアラートークンとして使用されます。プロビジョニングを開始する前に、既定のマッピングとプロビジョニングスコープを確認してください。別の SCIM 統合との類推だけに基づいて属性を追加したり、再マッピングしたりしないでください。マッピングの概念については、[アプリケーション属性をカスタマイズする](https://learn.microsoft.com/en-us/entra/identity/app-provisioning/customize-application-attributes) を参照してください。

## ステップ 4: Microsoft Entra からユーザーとグループをプロビジョニングする\{#step-4-provision-users-and-groups-from-microsoft-entra}

プロビジョニングするユーザーまたはグループを割り当ててから、プロビジョニングを有効にします。次の手順ではグループを例として使用します。プロビジョニングのニーズに応じて、対象のグループまたは個々のユーザーを選択してください。Microsoft の割り当てワークフローとライセンス要件については、[ユーザーとグループをアプリケーションに割り当てる](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/assign-user-or-group-access-portal) を参照してください。

<Supademo id="cms5vvryb2nzjqmqqfkrz8sp1" title=""  />

<Procedures>

1. エンタープライズアプリケーションで **Users and groups** を開きます。

1. **Add user/group**, をクリックし、メンバーセレクターを開きます。

1. **Groups** タブを開き、対象のグループを選択して **Select** をクリックし、続いて **Assign** をクリックします。

1. **Provisioning** に戻り、**Provisioning Status** を **On** に設定します。

1. **Save** をクリックします。

</Procedures>

プロビジョニングを有効にした後、必要に応じて **Provisioning logs** を開き、操作を監視したり、失敗をトラブルシューティングしたりします。グループベースのアプリケーション割り当てには、Microsoft Entra ID P1 または P2 が必要です。プロビジョニングサイクル、スコープ、ログについては、[アプリケーション プロビジョニングのしくみを理解する](https://learn.microsoft.com/en-us/entra/identity/app-provisioning/how-provisioning-works) を参照してください。

## ステップ 5: Zilliz Cloud でプロビジョニングを確認する\{#step-5-verify-provisioning-in-zilliz-cloud}

Microsoft Entra がプロビジョニングジョブを実行した後、Zilliz Cloud で想定どおりのユーザーまたは同期済みグループを確認します。次の手順では、同期済みグループを例として使用します。

<Supademo id="cms5wi4fy2ozgqmqqcqcsf5w9" title=""  />

<Procedures>

1. Zilliz Cloud 組織で **Access Control** をクリックし、**Groups** タブを開きます。

1. 同期済みグループを選択し、その詳細を確認します。

</Procedures>

SCIM は ID データのみを同期します。Zilliz Cloud で組織ロールとプロジェクトロールを別途割り当てます。グループではなく個々のユーザーを割り当てた場合は、組織のメンバービューでそれらのユーザーを確認してください。記録済みの例は、プロビジョニングされたグループが Zilliz Cloud に表示されることを確認しています。ただし、その後のグループライフサイクル操作すべてを検証するものではありません。

## トラブルシューティング\{#troubleshooting}

| 問題 | 確認する項目 |
| --- | --- |
| 接続テストが失敗する | **Tenant URL** に完全な Zilliz **SCIM Base URL** が入力され、**Secret Token** に現在の **SCIM API Token** が入力されていることを確認してください。Zilliz Cloud から両方の値をコピーし直してください。 |
| 割り当てたユーザーまたは同期済みグループが Zilliz Cloud に表示されない | **Provisioning logs** で、割り当て、プロビジョニングスコープ、マッピング、ジョブステータス、およびユーザーまたはグループ操作の正確な結果を確認してください。 |
| プロビジョニングでマッピング、スコープ、またはステータスのエラーが報告される | 既定のマッピング、照合プロパティ、選択したスコープ、ジョブステータスを確認してください。構成を変更する前に、Microsoft のプロビジョニングおよび属性マッピングに関するドキュメントを参照してください。 |
| グループを割り当てることができない | テナントに Microsoft Entra ID P1 または P2 があることを確認してください。個々のユーザーの割り当ては、別途テストすることもできます。 |
| グループの割り当ては成功したが、同期済みグループが表示されない | **Provisioning logs** でグループおよびメンバーシップの操作を確認し、割り当てとプロビジョニングスコープを確かめて、**Provisioning Status** が **On** であることを検証してください。 |
