---
title: "Dedicated クラスターのコスト | Cloud"
slug: /dedicated-cluster-cost
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud の Dedicated クラスターは従量課金制を採用しており、主にクラスターが消費するコンピューティングリソースに対して課金されます。これにより、リソースを事前に過剰プロビジョニングする必要がなく、実際に使用した分だけを支払うことになります。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-dedicated-cluster-cost
sidebar_label: "Dedicated クラスター"
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/dedicated-cluster-cost/source.md"

---

import Admonition from '@theme/Admonition';

# Dedicated クラスターのコスト

Zilliz Cloud の Dedicated クラスターは従量課金制を採用しており、主にクラスターが消費するコンピューティングリソースに対して課金されます。これにより、リソースを事前に過剰プロビジョニングする必要がなく、実際に使用した分だけを支払うことになります。

Dedicated クラスターの総コストは、次の要素の合計です：

- [ベクトルデータベースのコスト](./dedicated-cluster-cost#vector-database-cost)

- [ストレージコスト](./dedicated-cluster-cost#storage-cost)

上記の 2 つの主要な請求項目に加えて、次のオプションの追加料金が発生する場合があります：

- [データ転送コスト](./data-transfer-cost)

- [監査ログコスト](./audit-log-cost)

## ベクトルデータベースのコスト\{#vector-database-cost}

ベクトルデータベースのコストには、Dedicated クラスターのコンピューティングリソースの使用に対する料金が含まれます。

### コストの計算\{#cost-calculation}

```plaintext
Vector Database Cost = Query CU Unit Price x Total Number of Query CU x Cluster Runtime
```

- **Query CU の単価**：クラスターのリージョン、タイプ、プロジェクトプランによって決まります。詳細な料金については、[Zilliz Cloud の料金](http://zilliz.com/pricing) を参照してください。

- **Query CU の合計数**：レプリカを考慮した、クラスター内の Query CU の合計数です。

    ```plaintext
    Total Number of Query CU = Number of Query CU × Replica Count
    ```

    たとえば、2つの Query CU と 2つのレプリカを持つクラスターでは、合計 4 CU になります。

- **クラスターの実行時間**：クラスターが課金対象のステータスにある合計時間（時間単位）です：

    - 課金対象のステータスは、Running、Modifying、Migrating などです。

    - 課金対象外のステータスは、Creating、Suspending、Resuming、Suspended などです。課金対象外のステータスでは、CU の課金は停止しますが、ストレージの料金は引き続き発生します。

    <Admonition type="info" title="Note">

    [スケーリング](./auto-scaling) ジョブの実行中、Zilliz Cloud は以前の構成に基づいてクラスターへの課金を継続します。新しい構成は、スケーリングジョブが正常に完了した後にのみ請求に使用されます。これはスケールアップとスケールダウンの両方の操作に適用されます。ジョブの実行中も、クラスターは引き続き以前の利用可能な構成でサービスを提供します。

    </Admonition>

### 例\{#example}

クラスター構成が次のとおりであるとします：

- **プロジェクトプラン：** Enterprise

- **クラスターのデプロイオプション**：Dedicated

- **クラウドプロバイダーとリージョン：** AWS us-east-1（バージニア）

- **クラスタータイプ：** Performance-optimized

- **Query CU 数：** 8 CU

- **レプリカ数：** 2

- **クラスター** **実行時間：** 720 時間（1 か月）。

プラン、クラウドプロバイダーとリージョン、およびクラスタータイプの情報に基づき、[料金ページ](https://zilliz.com/pricing) で CU 単価を確認できます。料金は **&#36;0.248/hour**.

![CU 単価の確認](https://zdoc-images.s3.us-west-2.amazonaws.com/find-cu-unit-price.png "find-cu-unit-price")

Query CU の数とレプリカ数に基づくと、Query CU の合計数は `8 CU x 2 Replica = 16 CU` です。

この例の Dedicated クラスターのベクトルデータベースの総コストは、`$0.248 x 16 x 720 = $2856.96` です。

## ストレージコスト\{#storage-cost}

ストレージコストは CU コストとは別に請求され、次の要素によって異なります：

- クラスターのクラウドプロバイダーとリージョン、タイプ、プラン

- ストレージ使用量

詳細については、[ストレージ](./storage-cost) を参照してください。

## よくある質問\{#faqs}

**Dedicated クラスターを一時停止すると料金は発生しますか？**

Dedicated クラスターが一時停止されると、ベクトルデータベースのコストは発生しなくなりますが、クラスターを削除するまでストレージの料金は引き続き発生します。

**クラスターの作成中または一時停止中に料金は請求されますか？**

Creating、Suspending、Resuming、Suspended の各ステータスでは、ベクトルデータベースのコストは請求されません。ただし、ストレージの料金は引き続き発生します。

**Dedicated クラスターをスケーリングする場合、スケーリング中は古い構成と新しい構成のどちらに基づいて課金されますか？**

[スケーリング](./auto-scaling) 中は、以前の構成に基づいて課金されます。新しい構成は、スケーリングジョブが正常に完了した後にのみ請求に使用されます。
