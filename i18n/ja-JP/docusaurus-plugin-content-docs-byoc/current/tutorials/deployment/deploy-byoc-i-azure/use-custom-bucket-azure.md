---
title: "カスタムバケットの使用 | BYOC"
slug: /use-custom-bucket-azure
beta: CONTACT SALES
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "BYOC プロジェクトでは、同じデータプレーン内のすべての Dedicated クラスターが、デプロイ時にプロビジョニングされた同じオブジェクトストレージバケットを共有します。データガバナンス、コンプライアンス、コスト配分のためにクラスターごとにストレージを分離する場合は、Zilliz Cloud Terraform Provider の `bucketinfo` 設定を通じて、作成時に事前作成済みの Azure ストレージコンテナーを各クラスターにバインドできます。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-use-custom-bucket-azure
sidebar_label: "カスタムバケットの使用"
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/use-custom-bucket-azure/source.md"

---

import Admonition from '@theme/Admonition';

# カスタムバケットの使用

BYOC プロジェクトでは、同じデータプレーン内のすべての Dedicated クラスターが、デプロイ時にプロビジョニングされた同じオブジェクトストレージバケットを共有します。データガバナンス、コンプライアンス、コスト配分のためにクラスターごとにストレージを分離する場合は、Zilliz Cloud Terraform Provider の `bucket_info` 設定を通じて、作成時に事前作成済みの Azure ストレージコンテナーを各クラスターにバインドできます。

<Admonition type="info" title="Notes">

- ストレージコンテナーはお客様が作成し、所有します。Zilliz Cloud がお客様に代わってバケットを作成することはなく、コンテナーはクラスターを作成する前に存在している必要があります。

- `bucket_info` は**クラスター作成時にのみ**設定され、後から変更することはできません。クラスターを作成する前に、クラスターごとに 1 バケットのレイアウトを計画してください。

</Admonition>

## 制約\{#constraints}

- `bucket_info` は BYOC プロジェクト内のクラスターにのみ適用されます。

- これは作成時にのみ設定できる項目です。クラスターの作成後に `bucket_info` を変更すると、`Cannot change bucket info after cluster is created` で失敗します。別のコンテナーを使用するには、データをバックアップし、クラスターを削除して、新しい `bucket_info` で再作成します。

- カスタムバケットは現在、[Zilliz Cloud Terraform Provider](/docs/byoc/terraform-provider) を通じて構成します。

## 事前準備\{#prerequisites}

- Azure 上の BYOC プロジェクトであること。詳細は、[Microsoft Azure への BYOC-I のデプロイ](/docs/byoc/deploy-byoc-i-azure) を参照してください。

- Terraform と Zilliz Cloud Terraform Provider がインストールされ、認証済みであること。プロバイダーは Zilliz Cloud API キーを介して認証し、API キーは `ZILLIZCLOUD_API_KEY` 環境変数で指定できます。詳細は、[Terraform Provider](/docs/byoc/terraform-provider) を参照してください。

- BYOC データプレーンと同じリージョンにあるストレージアカウントに、クラスターにバインドする 1つ以上のコンテナーがあること。

- BYOC データプレーンが使用する ID が、ストレージアカウントで **Storage Blob Data Contributor** ロールを持っていること。ストレージアカウントレベルで作成されたコンテナーはこの割り当てを継承するため、新しく作成されたコンテナーは、コンテナーごとの追加構成なしでデータプレーンから書き込み可能です。

## カスタムコンテナーを準備する\{#prepare-a-custom-container}

Azure では、オブジェクトストレージは**ストレージアカウント**内の**コンテナー**に格納されます。コンテナーは任意のツールを使用して作成できます。次の例では、Azure CLI を使用します。

```bash
az storage container create \
  --account-name <storage-account-name> \
  -n <container-name> \
  --auth-mode login
```

<Admonition type="info" title="bucket_name format on Azure">

コンテナーをクラスターにバインドするとき、`bucket_name` の値は `container/storageaccount` 形式に従う**必要があります**。たとえば、`milvus-custom-bucket/zillizprojbb227f2a4bb` です。コンテナー名だけ、または S3 スタイルのバケット名を指定すると、エラー `96058` で拒否されるか、さらに悪い場合は受け入れられたままクラスターデータが組み込みの共有バケットに通知なしで書き込まれます。

</Admonition>

## コンテナーにバインドされたクラスターを作成する\{#create-a-cluster-bound-to-the-container}

次の例では、データがカスタムコンテナーに永続化される Dedicated クラスターを作成します。

```plaintext
provider "zillizcloud" {}

resource "zillizcloud_cluster" "az_custom_bucket" {
  cluster_name = "az-custom-bucket-inst"
  project_id   = "proj-xxxxxxxxxxxxxxxx"
  region_id    = "az-westus3"
  plan         = "BusinessCritical"
  cu_type      = "Performance-optimized"
  cu_size      = 1
  replica      = 1

  bucket_info = {
    bucket_name = "milvus-custom-bucket/zillizprojbb227f2a4bb" # container/storageaccount
    prefix      = "milvus"                                      # no leading/trailing slashes
  }
}
```

上記のリソースでは、

- `bucket_info.bucket_name`：バインドするコンテナーを `container/storageaccount` 形式で指定します。例の値はご自身の値に置き換えてください。

- `bucket_info.prefix`：（任意）コンテナー内のクラスターデータのパスプレフィックスを指定します。先頭または末尾にスラッシュを付けないでください。省略すると、データはコンテナーのルートに書き込まれます。

- `project_id`、`region_id`、`plan`、`cu_type`、`cu_size`、および `replica` を、プロジェクトとワークロードに合わせて調整します。

構成を適用します。

```bash
terraform init
terraform plan
terraform apply
```

適用する前に、`terraform plan` の出力を確認し、`bucket_info` ブロックが期待どおりに表示されることを確認してください。クラスターの作成後は、確認セクションの説明に従ってバインディングを検証します。

## ユースケース全体でクラスターごとに 1つのコンテナーを使用する\{#one-container-per-cluster-across-use-cases}

一般的なパターンは、ユースケースごとに 1つのコンテナーを事前プロビジョニングし（たとえば、10 個のワークロードに 10 個のコンテナー）、各クラスターをそれぞれ専用のコンテナーにバインドすることです。`bucket_info` は作成後に変更できないため、各クラスターが適切なコンテナーで作成されるように、Terraform でマッピングを定義します。

```plaintext
locals {
  usecases = {
    "alpha" = { bucket_name = "milvus-alpha/zillizprojexample", prefix = "milvus" }
    "beta"  = { bucket_name = "milvus-beta/zillizprojexample",  prefix = "milvus" }
    # ... one entry per use case
  }
}

resource "zillizcloud_cluster" "per_usecase" {
  for_each     = local.usecases
  cluster_name = "cluster-${each.key}"
  project_id   = "proj-xxxxxxxxxxxxxxxx"
  region_id    = "az-westus3"
  plan         = "BusinessCritical"
  cu_type      = "Performance-optimized"
  cu_size      = 1
  replica      = 1

  bucket_info = each.value
}
```

<Admonition type="info" title="Notes">

- `terraform apply` を実行する前に、すべてのコンテナーを作成してください。クラスターは作成後に再バインドできません。

- 複数のクラスターを同じコンテナーにバインドしないでください。クラスターごとに 1つのコンテナーを使用することで、データの分離を維持できます。

</Admonition>

## 確認\{#verify}

1. Terraform ステートから構成を読み戻すか、クラスターを記述して、`bucket_info` に期待どおりの `container/storageaccount` 値とプレフィックスが保持されていることを確認します。

1. クラスターにデータを書き込み、Azure ポータルまたは Azure CLI でコンテナーを確認します。クラスターデータは `<prefix>/<clusterId>/` の下に表示されます。たとえば、`insert_log/`、`stats_log/`、`json_stats/` の各パスを含む `milvus/34ac681acb0d055/` です。

1. データが代わりに組み込みの共有バケットの下に表示される場合、`bucket_name` の形式が正しくありません。`container/storageaccount` 形式を再確認し、クラスターを再作成してください。

## FAQ\{#faqs}

**apply が `96058` で失敗したのはなぜですか？**

`bucket_name` の値が Azure の `container/storageaccount` 形式に従っていません。カスタムコンテナーを準備するセクションの形式に関する注意事項を参照してください。

**既存のクラスターのバケットを変更できますか？**

いいえ。`bucket_info` は作成後に変更できません。別のコンテナーを使用するには、データをバックアップし、`terraform destroy` でクラスターを破棄して、新しい `bucket_info` で再作成します。クラスターを破棄してもコンテナーやそのオブジェクトは削除されません。ストレージはご自身でクリーンアップしてください。

**Zilliz Cloud はコンテナーを作成しますか？**

いいえ。コンテナーはお客様が作成および管理し、方法は Azure ポータル、Azure CLI、Terraform など任意です。

## 関連項目\{#related}

- [クラスターを作成する](/docs/byoc/create-cluster)

- [Terraform Provider](/docs/byoc/terraform-provider)

- [Microsoft Azure への BYOC-I のデプロイ](/docs/byoc/deploy-byoc-i-azure)

- アップストリームガイド：[Configuring a Custom Bucket for BYOC クラスター](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/configure-custom-bucket-for-byoc-cluster)
