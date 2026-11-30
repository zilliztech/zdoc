---
title: "2026年11月 リリースノート | Cloud"
slug: /release-notes-2611
sidebar_label: "2026年11月"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "（プレースホルダー） | Cloud"
type: origin
token: GktvwIJTdi6nOVkjyVGcPoHuneh
sidebar_position: 2
displayed_sidebar: releasesSidebar

---

import Admonition from '@theme/Admonition';


import Grid from '@site/src/components/Grid';

# 2026年11月 リリースノート

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **2026-11-30**

    </div>

    <div>

        ## Lake-Search の一般提供\{#lake-search-ga}

        Lake-Search は、Enterprise プラン以上のプロジェクトを対象に、サポートされている Zilliz 管理の Cloud リージョンで一般提供になりました。ベクトル Lakebase の一部として最初にプレビューされた Lake-Search では、オンデマンドコンピュートを使用してオブジェクトストレージ内のデータを直接検索できます。

        - **外部コレクション:** インデックスを構築し、Parquet、Lance、Iceberg データセットをその場で検索できます。外部コレクションを更新すると、ソースデータの変更が反映されます。詳細は、[外部コレクションを作成する](/docs/create-external-collection) を参照してください。

        - **Lake-Search クラスター:** ベクトル検索とクエリを使用してデータセットを探索できます。クラスターはリクエストが到着すると自動的に起動し、設定可能なアイドル期間が経過するとゼロにスケールバックします。詳細は、[Lake-search クラスター guide](/docs/on-demand-cluster) を参照してください。

        使い始めるには、[外部データレイク検索のクイックスタート](/docs/quick-start-to-external-data-lake-search) と [Quickstart to On-Demand Search](/docs/quick-start-to-on-demand-search) を参照してください。

        サポート対象のリージョンについては、[クラウドプロバイダーとリージョン](/docs/cloud-providers-and-regions) を参照してください。

    </div>

</Grid>
