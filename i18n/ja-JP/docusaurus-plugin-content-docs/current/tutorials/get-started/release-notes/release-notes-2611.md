---
title: "2026年11月 リリースノート | Cloud"
slug: /release-notes-2611
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "（プレースホルダー） | Cloud"
type: origin
displayed_sidebar: releasesSidebar
token: cloud-release-notes-2611
sidebar_label: "2026年11月"
sidebar_position: 3
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/release-notes-2611/source.md"

---

import Grid from '@site/src/components/Grid';

# 2026年11月 リリースノート

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **2026-11-30**

    </div>

    <div>

        ## Lake-Search GA

        Lake-Search は、Enterprise プラン以上のプロジェクトを対象に、Zilliz マネージドクラウドのサポート対象リージョンで一般提供されるようになりました。Lake-Search では、Lake-Search クラスターを使用してオブジェクトストレージ内のデータを直接検索できます。

        - **外部コレクション:** インデックスを構築し、Parquet、Lance、Iceberg データセットをその場で検索できます。外部コレクションを更新すると、ソースデータの変更が反映されます。詳細は、[外部コレクションを作成する](/docs/create-external-collection) を参照してください。

        - **Lake-Search クラスター:** ベクトル検索とクエリを使用してデータセットを探索できます。クラスターはリクエストが到着すると自動的に起動し、設定可能なアイドル期間の経過後にゼロにスケールします。詳細は、[Lake-Search クラスターガイド](/docs/create-lake-search-cluster) を参照してください。

        開始するには、[外部データレイク検索のクイックスタート](/docs/quick-start-to-external-data-lake-search) および [Lake-Search のクイックスタート（マネージドコレクション）](/docs/quick-start-to-lake-search) を参照してください。

        サポート対象のリージョンについては、[クラウドプロバイダーとリージョン](/docs/cloud-providers-and-regions) を参照してください。

    </div>

</Grid>
