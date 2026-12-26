---
title: "2026年2月 リリースノート | Cloud"
slug: /release-notes-2602
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "(プレースホルダー) | Cloud"
type: origin
displayed_sidebar: releasesSidebar
token: cloud-release-notes-2602
sidebar_label: "2026年2月"
sidebar_position: 10
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/release-notes-2602/source.md"

---

import Grid from '@site/src/components/Grid';

#  2026年2月 リリースノート

<Grid columnSize="2" widthRatios="20,80">

    <div>

        **2026-02-09**

    </div>

    <div>

        ## SSO の適用\{#sso-enforcement}

        Organization Owner が全メンバーに SSO を必須化できる機能を追加しました。適用すると、SSO 以外のすべての認証方法が制限されます。この更新により、ID 管理を一元化し、企業のセキュリティポリシーへの準拠を確保できます。

        詳細は、[組織で SSO を適用する](/docs/enforce-sso-in-your-organization) を参照してください。

        ## クラスターのアクセス制御

        Zilliz Cloud はクラスターレベルのアクセス制御に対応するようになりました。これにより、プロジェクト内できめ細かな権限管理が可能になります。管理者は個々のクラスターとボリュームに異なるロールを割り当てることができ、プロジェクトを分割せずに厳密なリソース分離を実現できます。

        - **クラスターごとのロール割り当て:** 同じプロジェクト内の個々のクラスターとボリュームに独立したロール（ReadOnly / ReadWrite）を付与でき、環境やワークロードをまたぐきめ細かな職務分離が可能になります。

        - **厳格なアクセス制御:** 権限のないリソースへの API リクエストは拒否され、制限されたリソースはコンソールに表示されません。すべてのアクセスは、ユーザーに付与された権限の範囲に厳密に限定されます。

        - **シームレスな移行:** 既存のユーザーは「すべてのリソース」へのアクセス権を持った状態で自動的に移行され、現在のプロジェクトロールも維持されます。手動での対応は不要です。

        詳細は、[プラットフォームユーザーの管理](/docs/manage-platform-users) を参照してください。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="20,80">

    <div>

        **2026-02-04**

    </div>

    <div>

        ## 新リージョン：🇮🇪 AWS アイルランド\{#new-region-aws-ireland}

    </div>

</Grid>
